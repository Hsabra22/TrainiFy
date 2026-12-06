-- TrainiFy business logic.
-- Every state transition (orders, payments, assignments, program lifecycle)
-- goes through these SECURITY DEFINER functions, which check the caller.
-- Direct writes to those tables are revoked in the security migration.
-- No function hard-deletes rows: removals are soft (removed_at / status).

-- ===========================================================================
-- 1. Authorization helpers
-- ===========================================================================
create or replace function public.current_app_role()
returns text language sql stable security definer set search_path = '' as $$
  select p.role from public.profiles p where p.user_id = auth.uid() and p.is_active
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.user_id = auth.uid() and p.role = 'admin' and p.is_active)
$$;

create or replace function public.is_approved_trainer(p_user uuid default null)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p join public.trainers t on t.profile_id = p.user_id
    where p.user_id = coalesce(p_user, auth.uid()) and p.role = 'trainer' and p.is_active and t.approval_status = 'approved'
  )
$$;

create or replace function public.is_coach_of(p_customer uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.coaching_relationships cr
    where cr.trainer_id = auth.uid() and cr.customer_id = p_customer and cr.status = 'active'
  )
$$;

create or replace function public.has_open_order_with(p_customer uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.orders o
    where o.trainer_id = auth.uid() and o.customer_id = p_customer
      and o.assignment_status in ('pending', 'accepted') and o.status not in ('cancelled')
  )
$$;

create or replace function public.can_view_customer(p_customer uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_customer = auth.uid() or public.is_admin() or public.is_coach_of(p_customer) or public.has_open_order_with(p_customer)
$$;

-- full program content (weeks/days/workouts/meals)
create or replace function public.can_view_program(p_program uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.programs pr
    where pr.id = p_program and (
      public.is_admin()
      or (pr.customer_id = auth.uid() and pr.status in ('published', 'completed', 'archived'))
      or pr.trainer_id = auth.uid()
      or public.is_coach_of(pr.customer_id)
    )
  )
$$;

create or replace function public.can_edit_program(p_program uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.programs pr
    where pr.id = p_program and pr.status in ('draft', 'pending_review', 'published')
      and (public.is_admin() or (public.is_approved_trainer() and (pr.trainer_id = auth.uid() or public.is_coach_of(pr.customer_id))))
  )
$$;

create or replace function public.can_message(p_recipient uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_recipient <> auth.uid()
    and exists (select 1 from public.profiles r where r.user_id = p_recipient and r.is_active)
    and (
      public.is_admin()
      or public.is_coach_of(p_recipient)
      or public.has_open_order_with(p_recipient)
      or exists (select 1 from public.coaching_relationships cr where cr.customer_id = auth.uid() and cr.trainer_id = p_recipient and cr.status = 'active')
      or exists (select 1 from public.orders o where o.customer_id = auth.uid() and o.trainer_id = p_recipient and o.assignment_status in ('pending', 'accepted') and o.status <> 'cancelled')
    )
$$;

-- used by the server to validate app JWTs against the live account state
create or replace function public.session_info(p_user uuid)
returns table (role text, is_active boolean, token_version integer, full_name text, email text)
language sql stable security definer set search_path = '' as $$
  select p.role, p.is_active, p.token_version, p.full_name, p.email from public.profiles p where p.user_id = p_user
$$;

-- ===========================================================================
-- 2. Accounts
-- ===========================================================================
create or replace function public.revoke_my_sessions()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  update public.profiles set token_version = token_version + 1 where user_id = auth.uid();
end;
$$;

create or replace function public.admin_set_profile_active(p_user uuid, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can do this' using errcode = '42501';
  end if;
  if p_user = auth.uid() then
    raise exception 'You cannot deactivate your own account';
  end if;
  update public.profiles set is_active = p_active, token_version = token_version + 1 where user_id = p_user;
end;
$$;

-- Every new auth user gets a customer profile. The role is never taken from metadata.
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, email, full_name, username, phone, role)
  values (
    new.id, new.email,
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'phone'), ''),
    'customer'
  )
  on conflict (user_id) do nothing;
  return new;
exception when unique_violation then
  -- username already taken: create the profile without it
  insert into public.profiles (user_id, email, full_name, phone, role)
  values (
    new.id, new.email,
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'phone'), ''),
    'customer'
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Closes the account: anonymises personal data and deactivates the profile.
-- Financial and program history is kept (anonymised). The server additionally
-- removes the auth login when a service-role key is configured.
create or replace function public.close_my_account()
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  select role into v_role from public.profiles where user_id = v_uid;
  if v_role = 'admin' then
    raise exception 'Admin accounts cannot be closed from the app' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.orders
    where customer_id = v_uid and status in ('pending_payment', 'awaiting_trainer', 'active')
      and payment_status in ('submitted', 'paid')
  ) then
    raise exception 'You have an active paid order. Contact support to close it before deleting your account.';
  end if;

  update public.coaching_relationships set status = 'ended', ended_at = now()
    where (customer_id = v_uid or trainer_id = v_uid) and status = 'active';
  update public.orders set status = 'cancelled'
    where customer_id = v_uid and status in ('pending_payment', 'awaiting_trainer');
  update public.customer_profiles
    set age = null, weight_kg = null, height_cm = null, gender = null, equipment = null,
        training_preferences = null, dietary_restrictions = null, health_conditions = null
    where profile_id = v_uid;
  update public.trainers set approval_status = 'rejected' where profile_id = v_uid;
  update public.profiles
    set full_name = 'Deleted user', username = null, email = null, phone = null,
        avatar_path = null, is_active = false, token_version = token_version + 1
    where user_id = v_uid;
end;
$$;

-- ===========================================================================
-- 3. Admin: trainers
-- ===========================================================================
create or replace function public.set_trainer_specialties(p_trainer uuid, p_specialty_ids bigint[])
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not (public.is_admin() or (p_trainer = auth.uid() and public.current_app_role() = 'trainer')) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  update public.trainers
    set specialty_ids = coalesce((
      select array_agg(s.id order by s.id) from public.specialties s
      where s.id = any(coalesce(p_specialty_ids, '{}'))
    ), '{}')
    where profile_id = p_trainer;
end;
$$;

-- Turns an existing account (created server-side for the admin) into an approved trainer.
create or replace function public.admin_make_trainer(
  p_user uuid, p_bio text, p_headline text, p_years_experience integer, p_specialty_ids bigint[]
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can create trainers' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where user_id = p_user) then
    raise exception 'Account not found';
  end if;
  if exists (select 1 from public.profiles where user_id = p_user and role = 'admin') then
    raise exception 'An admin account cannot become a trainer';
  end if;
  update public.profiles set role = 'trainer', token_version = token_version + 1 where user_id = p_user;
  insert into public.trainers (profile_id, bio, headline, years_experience, approval_status)
  values (p_user, p_bio, p_headline, p_years_experience, 'approved')
  on conflict (profile_id) do update
    set bio = excluded.bio, headline = excluded.headline,
        years_experience = excluded.years_experience, approval_status = 'approved';
  perform public.set_trainer_specialties(p_user, p_specialty_ids);
end;
$$;

create or replace function public.admin_set_trainer_approval(p_trainer uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can approve trainers' using errcode = '42501';
  end if;
  if p_status not in ('pending', 'approved', 'rejected') then
    raise exception 'Invalid status';
  end if;
  update public.trainers set approval_status = p_status where profile_id = p_trainer;
  if not found then
    raise exception 'Trainer not found';
  end if;
end;
$$;

-- ===========================================================================
-- 4. Orders and cash payments
-- ===========================================================================
create or replace function public._log_order_event(p_order uuid, p_event text, p_note text)
returns void language sql security definer set search_path = '' as $$
  insert into public.order_events (order_id, actor_id, event, note)
  values (p_order, auth.uid(), p_event, nullif(btrim(p_note), ''));
$$;

create or replace function public.create_order(
  p_package_id uuid, p_trainer_id uuid default null, p_note text default null, p_renewal_of uuid default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_pkg public.service_packages%rowtype;
  v_trainer uuid;
  v_order uuid;
begin
  if public.current_app_role() is distinct from 'customer' then
    raise exception 'Only customers can place coaching orders' using errcode = '42501';
  end if;
  if not exists (select 1 from public.customer_profiles where profile_id = v_uid) then
    raise exception 'Complete your fitness profile before ordering';
  end if;
  select * into v_pkg from public.service_packages where id = p_package_id and is_active;
  if not found then
    raise exception 'This service is not available';
  end if;
  v_trainer := coalesce(v_pkg.trainer_id, p_trainer_id);
  if v_trainer is null then
    raise exception 'Choose a trainer for this service';
  end if;
  if v_pkg.trainer_id is not null and p_trainer_id is not null and p_trainer_id <> v_pkg.trainer_id then
    raise exception 'This package belongs to another trainer';
  end if;
  if not public.is_approved_trainer(v_trainer) then
    raise exception 'This trainer is not accepting clients right now';
  end if;
  if exists (select 1 from public.orders where customer_id = v_uid and status in ('pending_payment', 'awaiting_trainer')) then
    raise exception 'You already have an open order. Complete or cancel it first.';
  end if;
  if p_renewal_of is not null and not exists (select 1 from public.orders where id = p_renewal_of and customer_id = v_uid) then
    raise exception 'Invalid renewal reference';
  end if;

  insert into public.orders (
    customer_id, trainer_id, package_id, service_name, service_kind, price, currency,
    duration_weeks, assignment_status, customer_note, renewal_of
  ) values (
    v_uid, v_trainer, v_pkg.id, v_pkg.name, v_pkg.kind, v_pkg.price, v_pkg.currency,
    v_pkg.duration_weeks, 'pending', nullif(btrim(p_note), ''), p_renewal_of
  ) returning id into v_order;

  perform public._log_order_event(v_order, case when p_renewal_of is null then 'order_created' else 'renewal_created' end, p_note);
  return v_order;
end;
$$;

create or replace function public.submit_order_payment(p_order uuid, p_reference text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.orders%rowtype;
begin
  select * into v from public.orders where id = p_order for update;
  if not found or v.customer_id <> auth.uid() then
    raise exception 'Order not found' using errcode = '42501';
  end if;
  if v.status = 'cancelled' or v.payment_status not in ('pending', 'rejected') then
    raise exception 'Payment can not be submitted for this order';
  end if;
  update public.orders
    set payment_status = 'submitted', payment_reference = nullif(btrim(p_reference), ''), payment_submitted_at = now()
    where id = p_order;
  perform public._log_order_event(p_order, 'payment_submitted', p_reference);
end;
$$;

create or replace function public._activate_order(p_order uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.orders%rowtype;
  v_rel uuid;
begin
  select * into v from public.orders where id = p_order;

  update public.coaching_relationships set status = 'ended', ended_at = now()
    where customer_id = v.customer_id and status = 'active' and trainer_id <> v.trainer_id;

  select id into v_rel from public.coaching_relationships
    where customer_id = v.customer_id and trainer_id = v.trainer_id and status = 'active';
  if v_rel is null then
    insert into public.coaching_relationships (customer_id, trainer_id, order_id) values (v.customer_id, v.trainer_id, v.id);
  else
    update public.coaching_relationships set order_id = v.id where id = v_rel;
  end if;

  update public.orders
    set status = 'active',
        period_start = coalesce(period_start, current_date),
        period_end = coalesce(period_end, coalesce(period_start, current_date) + duration_weeks * 7 - 1)
    where id = p_order;

  -- the coach takes ownership of the customer's current program(s)
  update public.programs set trainer_id = v.trainer_id
    where customer_id = v.customer_id and status in ('published', 'pending_review', 'draft')
      and (trainer_id is null or trainer_id <> v.trainer_id);

  -- older active orders are complete once a new one starts
  update public.orders set status = 'completed'
    where customer_id = v.customer_id and status = 'active' and id <> p_order;
end;
$$;

create or replace function public.verify_order_payment(p_order uuid, p_approved boolean, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.orders%rowtype;
begin
  select * into v from public.orders where id = p_order for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if not (public.is_admin() or (v.trainer_id = auth.uid() and public.is_approved_trainer())) then
    raise exception 'Only an admin or the assigned trainer can verify payments' using errcode = '42501';
  end if;
  if v.status = 'cancelled' or v.payment_status not in ('pending', 'submitted') then
    raise exception 'This payment can not be verified in its current state';
  end if;

  if p_approved then
    update public.orders
      set payment_status = 'paid', paid_at = now(), payment_verified_by = auth.uid(),
          status = case when assignment_status = 'accepted' then status else 'awaiting_trainer' end
      where id = p_order;
    perform public._log_order_event(p_order, 'payment_verified', p_note);
    if v.assignment_status = 'accepted' then
      perform public._activate_order(p_order);
    end if;
  else
    update public.orders set payment_status = 'rejected', payment_verified_by = auth.uid() where id = p_order;
    perform public._log_order_event(p_order, 'payment_rejected', p_note);
  end if;
end;
$$;

create or replace function public.respond_to_order(p_order uuid, p_accept boolean, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.orders%rowtype;
begin
  select * into v from public.orders where id = p_order for update;
  if not found or v.trainer_id is distinct from auth.uid() then
    raise exception 'Order not found' using errcode = '42501';
  end if;
  if not public.is_approved_trainer() then
    raise exception 'Your trainer account is not approved yet' using errcode = '42501';
  end if;
  if v.assignment_status <> 'pending' or v.status in ('cancelled', 'completed') then
    raise exception 'This request has already been handled';
  end if;

  if p_accept then
    if v.payment_status <> 'paid' then
      raise exception 'Verify the cash payment before accepting this client';
    end if;
    update public.orders set assignment_status = 'accepted' where id = p_order;
    perform public._log_order_event(p_order, 'assignment_accepted', p_note);
    perform public._activate_order(p_order);
  else
    update public.orders set assignment_status = 'rejected' where id = p_order;
    perform public._log_order_event(p_order, 'assignment_rejected', p_note);
  end if;
end;
$$;

create or replace function public.admin_assign_trainer(p_order uuid, p_trainer uuid, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.orders%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Only admins can reassign orders' using errcode = '42501';
  end if;
  select * into v from public.orders where id = p_order for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if v.status in ('cancelled', 'completed') then
    raise exception 'This order is closed';
  end if;
  if v.assignment_status = 'accepted' and v.trainer_id = p_trainer then
    raise exception 'This trainer is already assigned';
  end if;
  if not public.is_approved_trainer(p_trainer) then
    raise exception 'Trainer is not approved';
  end if;
  update public.orders
    set trainer_id = p_trainer, assignment_status = 'pending',
        status = case when payment_status = 'paid' then 'awaiting_trainer' else 'pending_payment' end
    where id = p_order;
  perform public._log_order_event(p_order, 'trainer_reassigned', p_note);
end;
$$;

create or replace function public.cancel_order(p_order uuid, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.orders%rowtype;
begin
  select * into v from public.orders where id = p_order for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if public.is_admin() then
    if v.status in ('cancelled', 'completed') then
      raise exception 'This order is already closed';
    end if;
    if v.payment_status = 'paid' then
      raise exception 'Paid orders must be refunded instead of cancelled';
    end if;
  elsif v.customer_id = auth.uid() then
    if v.status <> 'pending_payment' or v.payment_status = 'paid' then
      raise exception 'This order can no longer be cancelled. Contact support.';
    end if;
  else
    raise exception 'Order not found' using errcode = '42501';
  end if;
  update public.orders set status = 'cancelled' where id = p_order;
  perform public._log_order_event(p_order, 'order_cancelled', p_note);
end;
$$;

create or replace function public.refund_order(p_order uuid, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.orders%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Only admins can refund orders' using errcode = '42501';
  end if;
  if coalesce(btrim(p_note), '') = '' then
    raise exception 'A refund reason is required';
  end if;
  select * into v from public.orders where id = p_order for update;
  if not found or v.payment_status <> 'paid' then
    raise exception 'Only paid orders can be refunded';
  end if;
  update public.orders set payment_status = 'refunded', status = 'cancelled' where id = p_order;
  update public.coaching_relationships set status = 'ended', ended_at = now() where order_id = p_order and status = 'active';
  perform public._log_order_event(p_order, 'payment_refunded', p_note);
end;
$$;

create or replace function public.complete_order(p_order uuid, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.orders%rowtype;
begin
  select * into v from public.orders where id = p_order for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if not (public.is_admin() or v.trainer_id = auth.uid()) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if v.status <> 'active' then
    raise exception 'Only active orders can be completed';
  end if;
  update public.orders set status = 'completed' where id = p_order;
  perform public._log_order_event(p_order, 'order_completed', p_note);
end;
$$;

create or replace function public.end_coaching(p_relationship uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.coaching_relationships%rowtype;
begin
  select * into v from public.coaching_relationships where id = p_relationship for update;
  if not found or not (public.is_admin() or v.trainer_id = auth.uid() or v.customer_id = auth.uid()) then
    raise exception 'Not found' using errcode = '42501';
  end if;
  update public.coaching_relationships set status = 'ended', ended_at = now() where id = p_relationship;
end;
$$;

-- ===========================================================================
-- 5. Programs
-- ===========================================================================

-- Serialises one day (live items only, without ids) so it can be copied.
create or replace function public._day_payload(p_day uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'title', d.title, 'day_type', d.day_type, 'workout_focus', d.workout_focus,
    'target_calories', d.target_calories, 'notes', d.notes, 'activities', d.activities,
    'workouts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', w.name, 'workout_type', w.workout_type,
        'start_time', to_char(w.start_time, 'HH24:MI'), 'end_time', to_char(w.end_time, 'HH24:MI'),
        'notes', w.notes,
        'exercises', coalesce((
          select jsonb_agg(jsonb_build_object(
            'name', e.name, 'sets', e.sets, 'reps', e.reps, 'duration', e.duration,
            'rest_seconds', e.rest_seconds, 'instructions', e.instructions
          ) order by e.position)
          from public.workout_exercises e where e.workout_id = w.id and e.removed_at is null
        ), '[]'::jsonb)
      ) order by w.position)
      from public.day_workouts w where w.day_id = d.id and w.removed_at is null
    ), '[]'::jsonb),
    'meals', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', m.name, 'meal_time', to_char(m.meal_time, 'HH24:MI'), 'items', m.items,
        'calories', m.calories, 'protein_g', m.protein_g, 'carbs_g', m.carbs_g, 'fats_g', m.fats_g, 'notes', m.notes
      ) order by m.position)
      from public.day_meals m where m.day_id = d.id and m.removed_at is null
    ), '[]'::jsonb)
  )
  from public.program_days d where d.id = p_day
$$;

-- Writes a day's content. Items with an existing id are updated in place (keeping
-- completion history), items without one are inserted, and items no longer present
-- are soft-removed.
create or replace function public._write_day(p_day uuid, p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_program uuid;
  v_keep uuid[];
  v_keep_ex uuid[];
  w jsonb;
  e jsonb;
  m jsonb;
  v_wid uuid;
  v_eid uuid;
  v_mid uuid;
  i int;
  j int;
begin
  select program_id into v_program from public.program_days where id = p_day;
  if v_program is null then
    raise exception 'Day not found';
  end if;

  update public.program_days set
    title = nullif(btrim(p ->> 'title'), ''),
    day_type = coalesce(nullif(p ->> 'day_type', ''), 'rest'),
    workout_focus = nullif(btrim(p ->> 'workout_focus'), ''),
    target_calories = nullif(p ->> 'target_calories', '')::numeric::integer,
    notes = nullif(btrim(p ->> 'notes'), ''),
    activities = coalesce(p -> 'activities', '[]'::jsonb)
  where id = p_day;

  -- workouts ---------------------------------------------------------------
  select coalesce(array_agg((x ->> 'id')::uuid), '{}') into v_keep
    from jsonb_array_elements(coalesce(p -> 'workouts', '[]'::jsonb)) x
    where coalesce(x ->> 'id', '') <> '';
  update public.day_workouts set removed_at = now()
    where day_id = p_day and removed_at is null and not (id = any(v_keep));

  i := 0;
  for w in select value from jsonb_array_elements(coalesce(p -> 'workouts', '[]'::jsonb))
  loop
    v_wid := null;
    if coalesce(w ->> 'id', '') <> '' then
      update public.day_workouts set
        position = i,
        name = coalesce(nullif(btrim(w ->> 'name'), ''), 'Workout'),
        workout_type = coalesce(nullif(w ->> 'workout_type', ''), 'strength'),
        start_time = public.try_parse_time(w ->> 'start_time'),
        end_time = public.try_parse_time(w ->> 'end_time'),
        notes = nullif(btrim(w ->> 'notes'), '')
      where id = (w ->> 'id')::uuid and day_id = p_day and removed_at is null
      returning id into v_wid;
    end if;
    if v_wid is null then
      insert into public.day_workouts (program_id, day_id, position, name, workout_type, start_time, end_time, notes)
      values (
        v_program, p_day, i,
        coalesce(nullif(btrim(w ->> 'name'), ''), 'Workout'),
        coalesce(nullif(w ->> 'workout_type', ''), 'strength'),
        public.try_parse_time(w ->> 'start_time'),
        public.try_parse_time(w ->> 'end_time'),
        nullif(btrim(w ->> 'notes'), '')
      ) returning id into v_wid;
    end if;
    i := i + 1;

    select coalesce(array_agg((x ->> 'id')::uuid), '{}') into v_keep_ex
      from jsonb_array_elements(coalesce(w -> 'exercises', '[]'::jsonb)) x
      where coalesce(x ->> 'id', '') <> '';
    update public.workout_exercises set removed_at = now()
      where workout_id = v_wid and removed_at is null and not (id = any(v_keep_ex));

    j := 0;
    for e in select value from jsonb_array_elements(coalesce(w -> 'exercises', '[]'::jsonb))
    loop
      v_eid := null;
      if coalesce(e ->> 'id', '') <> '' then
        update public.workout_exercises set
          position = j,
          name = coalesce(nullif(btrim(e ->> 'name'), ''), 'Exercise'),
          sets = nullif(e ->> 'sets', '')::numeric::integer,
          reps = nullif(btrim(e ->> 'reps'), ''),
          duration = nullif(btrim(e ->> 'duration'), ''),
          rest_seconds = nullif(e ->> 'rest_seconds', '')::numeric::integer,
          instructions = nullif(btrim(e ->> 'instructions'), '')
        where id = (e ->> 'id')::uuid and workout_id = v_wid and removed_at is null
        returning id into v_eid;
      end if;
      if v_eid is null then
        insert into public.workout_exercises (program_id, workout_id, position, name, sets, reps, duration, rest_seconds, instructions)
        values (
          v_program, v_wid, j,
          coalesce(nullif(btrim(e ->> 'name'), ''), 'Exercise'),
          nullif(e ->> 'sets', '')::numeric::integer,
          nullif(btrim(e ->> 'reps'), ''),
          nullif(btrim(e ->> 'duration'), ''),
          nullif(e ->> 'rest_seconds', '')::numeric::integer,
          nullif(btrim(e ->> 'instructions'), '')
        );
      end if;
      j := j + 1;
    end loop;
  end loop;

  -- meals ------------------------------------------------------------------
  select coalesce(array_agg((x ->> 'id')::uuid), '{}') into v_keep
    from jsonb_array_elements(coalesce(p -> 'meals', '[]'::jsonb)) x
    where coalesce(x ->> 'id', '') <> '';
  update public.day_meals set removed_at = now()
    where day_id = p_day and removed_at is null and not (id = any(v_keep));

  i := 0;
  for m in select value from jsonb_array_elements(coalesce(p -> 'meals', '[]'::jsonb))
  loop
    v_mid := null;
    if coalesce(m ->> 'id', '') <> '' then
      update public.day_meals set
        position = i,
        name = coalesce(nullif(btrim(m ->> 'name'), ''), 'Meal'),
        meal_time = public.try_parse_time(m ->> 'meal_time'),
        items = coalesce(m -> 'items', '[]'::jsonb),
        calories = nullif(m ->> 'calories', '')::numeric::integer,
        protein_g = nullif(m ->> 'protein_g', '')::numeric::integer,
        carbs_g = nullif(m ->> 'carbs_g', '')::numeric::integer,
        fats_g = nullif(m ->> 'fats_g', '')::numeric::integer,
        notes = nullif(btrim(m ->> 'notes'), '')
      where id = (m ->> 'id')::uuid and day_id = p_day and removed_at is null
      returning id into v_mid;
    end if;
    if v_mid is null then
      insert into public.day_meals (program_id, day_id, position, name, meal_time, items, calories, protein_g, carbs_g, fats_g, notes)
      values (
        v_program, p_day, i,
        coalesce(nullif(btrim(m ->> 'name'), ''), 'Meal'),
        public.try_parse_time(m ->> 'meal_time'),
        coalesce(m -> 'items', '[]'::jsonb),
        nullif(m ->> 'calories', '')::numeric::integer,
        nullif(m ->> 'protein_g', '')::numeric::integer,
        nullif(m ->> 'carbs_g', '')::numeric::integer,
        nullif(m ->> 'fats_g', '')::numeric::integer,
        nullif(btrim(m ->> 'notes'), '')
      );
    end if;
    i := i + 1;
  end loop;
end;
$$;

-- week/day skeleton of a program (all rest days)
create or replace function public._create_skeleton(p_program uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.programs%rowtype;
  v_week uuid;
  w int;
  d int;
begin
  select * into v from public.programs where id = p_program;
  for w in 1..v.weeks_count loop
    insert into public.program_weeks (program_id, week_number, title)
    values (p_program, w, 'Week ' || w) returning id into v_week;
    for d in 1..7 loop
      insert into public.program_days (program_id, week_id, day_number, date, title, day_type)
      values (p_program, v_week, d, v.start_date + (w - 1) * 7 + (d - 1), 'Rest day', 'rest');
    end loop;
  end loop;
end;
$$;

create or replace function public._publish_program(p_program uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_customer uuid;
begin
  select customer_id into v_customer from public.programs where id = p_program;
  update public.programs
    set status = case when end_date < current_date then 'completed' else 'archived' end
    where customer_id = v_customer and status = 'published' and id <> p_program;
  update public.programs
    set status = 'published', published_at = now(), review_reason = null, updated_by = auth.uid()
    where id = p_program;
end;
$$;

create or replace function public._assert_can_edit(p_program uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.can_edit_program(p_program) then
    raise exception 'You can not edit this program' using errcode = '42501';
  end if;
end;
$$;

-- trainer/admin: new empty program
create or replace function public.create_program(
  p_customer uuid, p_title text, p_start_date date, p_weeks integer default 4, p_order uuid default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_program uuid;
  v_trainer uuid;
begin
  if not (public.is_admin() or (public.is_approved_trainer() and public.is_coach_of(p_customer))) then
    raise exception 'You can only create programs for your own clients' using errcode = '42501';
  end if;
  if p_weeks not between 1 and 12 then
    raise exception 'A program must have between 1 and 12 weeks';
  end if;
  if public.current_app_role() = 'trainer' then
    v_trainer := auth.uid();
  else
    select trainer_id into v_trainer from public.coaching_relationships where customer_id = p_customer and status = 'active';
  end if;

  insert into public.programs (
    customer_id, trainer_id, order_id, source, title, status, version,
    start_date, end_date, weeks_count, created_by, updated_by
  ) values (
    p_customer, v_trainer, p_order, 'trainer', btrim(p_title), 'draft',
    coalesce((select max(version) from public.programs where customer_id = p_customer), 0) + 1,
    p_start_date, p_start_date + p_weeks * 7 - 1, p_weeks, auth.uid(), auth.uid()
  ) returning id into v_program;

  perform public._create_skeleton(v_program);
  return v_program;
end;
$$;

-- Imports a full program payload (validated by the server first) - used for AI programs.
-- payload: { title, summary, start_date, weeks: [{ week_number, title, notes, days: [{ day_number, ...day }] }] }
create or replace function public.import_program(p_customer uuid, p_payload jsonb, p_source text default 'ai')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_is_self boolean := (p_customer = auth.uid());
  v_program uuid;
  v_status text;
  v_reason text;
  v_trainer uuid;
  v_start date := coalesce(nullif(p_payload ->> 'start_date', '')::date, current_date);
  v_weeks int := greatest(1, least(12, coalesce(jsonb_array_length(p_payload -> 'weeks'), 4)));
  wk jsonb;
  dy jsonb;
  v_day uuid;
  v_flags boolean;
begin
  if p_source not in ('ai', 'trainer') then
    raise exception 'Invalid source';
  end if;
  if v_is_self then
    if public.current_app_role() is distinct from 'customer' or p_source <> 'ai' then
      raise exception 'Not allowed' using errcode = '42501';
    end if;
  elsif not (public.is_admin() or (public.is_approved_trainer() and public.is_coach_of(p_customer))) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  select trainer_id into v_trainer from public.coaching_relationships where customer_id = p_customer and status = 'active';
  select has_health_flags into v_flags from public.customer_profiles where profile_id = p_customer;

  if not v_is_self then
    v_status := 'draft';
  elsif coalesce(v_flags, false) then
    v_status := 'pending_review';
    v_reason := 'You reported health considerations, so a qualified trainer must review this AI program before you follow it.';
  elsif v_trainer is not null then
    v_status := 'pending_review';
    v_reason := 'Your trainer will review this AI program before it goes live.';
  else
    v_status := 'published';
  end if;

  insert into public.programs (
    customer_id, trainer_id, source, title, summary, status, version, start_date, end_date,
    weeks_count, review_reason, created_by, updated_by
  ) values (
    p_customer, v_trainer, p_source,
    left(coalesce(nullif(btrim(p_payload ->> 'title'), ''), 'Monthly Program'), 160),
    nullif(btrim(p_payload ->> 'summary'), ''),
    'draft',
    coalesce((select max(version) from public.programs where customer_id = p_customer), 0) + 1,
    v_start, v_start + v_weeks * 7 - 1, v_weeks, v_reason, v_uid, v_uid
  ) returning id into v_program;

  perform public._create_skeleton(v_program);

  for wk in select value from jsonb_array_elements(coalesce(p_payload -> 'weeks', '[]'::jsonb))
  loop
    update public.program_weeks
      set title = coalesce(nullif(btrim(wk ->> 'title'), ''), title), notes = nullif(btrim(wk ->> 'notes'), '')
      where program_id = v_program and week_number = (wk ->> 'week_number')::int;
    for dy in select value from jsonb_array_elements(coalesce(wk -> 'days', '[]'::jsonb))
    loop
      v_day := null;
      select d.id into v_day
        from public.program_days d join public.program_weeks w on w.id = d.week_id
        where d.program_id = v_program and w.week_number = (wk ->> 'week_number')::int
          and d.day_number = (dy ->> 'day_number')::int;
      if v_day is not null then
        perform public._write_day(v_day, dy);
      end if;
    end loop;
  end loop;

  if v_status = 'published' then
    perform public._publish_program(v_program);
  else
    update public.programs set status = v_status where id = v_program;
  end if;
  return v_program;
end;
$$;

create or replace function public.save_program_day(p_day uuid, p_payload jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_program uuid;
begin
  select program_id into v_program from public.program_days where id = p_day;
  if v_program is null then
    raise exception 'Day not found';
  end if;
  perform public._assert_can_edit(v_program);
  perform public._write_day(p_day, p_payload);
  update public.programs set updated_by = auth.uid() where id = v_program;
end;
$$;

create or replace function public.update_program_details(p_program uuid, p_title text, p_summary text, p_start_date date)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._assert_can_edit(p_program);
  update public.programs
    set title = btrim(p_title), summary = nullif(btrim(p_summary), ''), start_date = p_start_date,
        end_date = p_start_date + weeks_count * 7 - 1, updated_by = auth.uid()
    where id = p_program;
  update public.program_days d
    set date = p_start_date + (w.week_number - 1) * 7 + (d.day_number - 1)
    from public.program_weeks w
    where w.id = d.week_id and d.program_id = p_program;
end;
$$;

create or replace function public.update_program_week(p_program uuid, p_week integer, p_title text, p_notes text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._assert_can_edit(p_program);
  update public.program_weeks set title = nullif(btrim(p_title), ''), notes = nullif(btrim(p_notes), '')
    where program_id = p_program and week_number = p_week;
end;
$$;

-- "Same as last week": independent deep copy of one week into another.
create or replace function public.copy_program_week(p_program uuid, p_from_week integer, p_to_week integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  src record;
  v_target uuid;
begin
  perform public._assert_can_edit(p_program);
  if p_from_week = p_to_week then
    raise exception 'Choose a different week to copy into';
  end if;
  if not exists (select 1 from public.program_weeks where program_id = p_program and week_number = p_from_week)
     or not exists (select 1 from public.program_weeks where program_id = p_program and week_number = p_to_week) then
    raise exception 'Week not found';
  end if;
  for src in
    select d.id, d.day_number from public.program_days d join public.program_weeks w on w.id = d.week_id
    where d.program_id = p_program and w.week_number = p_from_week
  loop
    v_target := null;
    select d.id into v_target from public.program_days d join public.program_weeks w on w.id = d.week_id
      where d.program_id = p_program and w.week_number = p_to_week and d.day_number = src.day_number;
    if v_target is not null then
      -- the payload carries no ids: the target day's items are replaced by fresh, independent rows
      perform public._write_day(v_target, public._day_payload(src.id));
    end if;
  end loop;
  update public.program_weeks t set notes = s.notes
    from public.program_weeks s
    where t.program_id = p_program and t.week_number = p_to_week and s.program_id = p_program and s.week_number = p_from_week;
  update public.programs set updated_by = auth.uid() where id = p_program;
end;
$$;

create or replace function public.set_program_status(p_program uuid, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.programs%rowtype;
begin
  select * into v from public.programs where id = p_program for update;
  if not found then
    raise exception 'Program not found';
  end if;
  if not (public.is_admin() or (public.is_approved_trainer() and (v.trainer_id = auth.uid() or public.is_coach_of(v.customer_id)))) then
    raise exception 'You can not change this program' using errcode = '42501';
  end if;
  if p_status = 'published' then
    if v.status not in ('draft', 'pending_review') then
      raise exception 'Only drafts or programs awaiting review can be published';
    end if;
    perform public._publish_program(p_program);
  elsif p_status = 'pending_review' then
    if v.status <> 'draft' then
      raise exception 'Only drafts can be sent for review';
    end if;
    update public.programs set status = 'pending_review', review_reason = nullif(btrim(p_note), '') where id = p_program;
  elsif p_status = 'completed' then
    if v.status <> 'published' then
      raise exception 'Only the active program can be completed';
    end if;
    update public.programs set status = 'completed' where id = p_program;
  elsif p_status = 'archived' then
    if v.status = 'archived' then
      return;
    end if;
    update public.programs set status = 'archived' where id = p_program;
  else
    raise exception 'Invalid status';
  end if;
end;
$$;

-- Monthly renewal: always a new program version, history is kept.
-- p_mode: 'same' (copy + publish), 'duplicate' (copy as draft), 'blank' (empty draft)
create or replace function public.renew_program(p_program uuid, p_mode text, p_start_date date default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v public.programs%rowtype;
  v_new uuid;
  v_start date;
  src record;
  v_target uuid;
begin
  select * into v from public.programs where id = p_program;
  if not found then
    raise exception 'Program not found';
  end if;
  if not (public.is_admin() or (public.is_approved_trainer() and (v.trainer_id = auth.uid() or public.is_coach_of(v.customer_id)))) then
    raise exception 'You can not renew this program' using errcode = '42501';
  end if;
  if p_mode not in ('same', 'duplicate', 'blank') then
    raise exception 'Invalid renewal mode';
  end if;
  v_start := coalesce(p_start_date, greatest(v.end_date + 1, current_date));

  insert into public.programs (
    customer_id, trainer_id, order_id, previous_program_id, source, title, summary, status, version,
    start_date, end_date, weeks_count, created_by, updated_by
  ) values (
    v.customer_id, coalesce(v.trainer_id, case when public.current_app_role() = 'trainer' then auth.uid() end),
    v.order_id, v.id, 'trainer', v.title, v.summary, 'draft',
    coalesce((select max(version) from public.programs where customer_id = v.customer_id), 0) + 1,
    v_start, v_start + v.weeks_count * 7 - 1, v.weeks_count, auth.uid(), auth.uid()
  ) returning id into v_new;

  perform public._create_skeleton(v_new);

  if p_mode in ('same', 'duplicate') then
    for src in
      select d.id, d.day_number, w.week_number
      from public.program_days d join public.program_weeks w on w.id = d.week_id
      where d.program_id = v.id
    loop
      v_target := null;
      select d.id into v_target from public.program_days d join public.program_weeks w on w.id = d.week_id
        where d.program_id = v_new and w.week_number = src.week_number and d.day_number = src.day_number;
      if v_target is not null then
        perform public._write_day(v_target, public._day_payload(src.id));
      end if;
    end loop;
    update public.program_weeks t set title = s.title, notes = s.notes
      from public.program_weeks s
      where t.program_id = v_new and s.program_id = v.id and s.week_number = t.week_number;
  end if;

  if p_mode = 'same' then
    perform public._publish_program(v_new);
  end if;
  return v_new;
end;
$$;

-- ===========================================================================
-- 6. Progress, check-ins, messages
-- ===========================================================================

-- completion rows derive program/day/customer from the workout or meal
create or replace function public.completion_logs_fill()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_day uuid;
  v_date date;
begin
  if new.kind = 'workout' then
    select w.day_id, w.program_id into v_day, new.program_id from public.day_workouts w
      where w.id = new.workout_id and w.removed_at is null;
  else
    select m.day_id, m.program_id into v_day, new.program_id from public.day_meals m
      where m.id = new.meal_id and m.removed_at is null;
  end if;
  if v_day is null then
    raise exception 'Item not found';
  end if;
  new.day_id := v_day;
  select pr.customer_id into new.customer_id from public.programs pr where pr.id = new.program_id;
  select d.date into v_date from public.program_days d where d.id = v_day;
  if v_date > current_date + 1 then
    raise exception 'You can not complete future days yet';
  end if;
  new.completed_at := now();
  return new;
end;
$$;

create trigger completion_logs_fill
  before insert on public.completion_logs
  for each row execute function public.completion_logs_fill();

create or replace function public.give_check_in_feedback(p_check_in uuid, p_feedback text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_customer uuid;
begin
  select customer_id into v_customer from public.check_ins where id = p_check_in;
  if v_customer is null or not (public.is_admin() or public.is_coach_of(v_customer)) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  update public.check_ins
    set trainer_feedback = nullif(btrim(p_feedback), ''), feedback_by = auth.uid(), feedback_at = now()
    where id = p_check_in;
end;
$$;

create or replace function public.mark_conversation_read(p_other uuid)
returns void language sql security definer set search_path = '' as $$
  update public.messages set read_at = now()
  where recipient_id = auth.uid() and sender_id = p_other and read_at is null;
$$;

-- ===========================================================================
-- 7. AI usage limits (called by the server with the user's own session)
-- ===========================================================================
create or replace function public.consume_ai_quota(p_kind text, p_limit integer, p_window_minutes integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_count int;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if p_kind not in ('generate_program', 'analyze_program') then
    raise exception 'Invalid kind';
  end if;
  select count(*) into v_count from public.ai_usage
    where user_id = auth.uid() and kind = p_kind and created_at > now() - make_interval(mins => p_window_minutes);
  if v_count >= p_limit then
    return false;
  end if;
  insert into public.ai_usage (user_id, kind) values (auth.uid(), p_kind);
  return true;
end;
$$;

-- Row Level Security, privileges and storage policies.
-- Principle: deny by default, grant the minimum, route state changes through functions.

-- ===========================================================================
-- 1. Reset privileges
-- ===========================================================================
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all functions in schema public to service_role;

-- Neutralise the old permissive policies (kept as deny-all rather than dropped)
alter policy "Allow Inserting" on public.profiles to service_role with check (false);
alter policy "Allow Selecting" on public.profiles to service_role using (false);
alter policy "Full Access" on public.trainers to service_role using (false) with check (false);
alter policy "Allow Inserting" on public.legacy_requests to service_role with check (false);
alter policy "Allow Read" on public.legacy_requests to service_role using (false);
alter policy "Allow Updating" on public.legacy_requests to service_role using (false) with check (false);

-- Legacy tables: kept for reference only, no client access
alter table public.legacy_user_details enable row level security;
alter table public.legacy_programs enable row level security;
alter table public.legacy_requests enable row level security;
alter table public.legacy_notes enable row level security;

alter table public.profiles enable row level security;
alter table public.customer_profiles enable row level security;
alter table public.trainers enable row level security;
alter table public.specialties enable row level security;
alter table public.trainer_specialties enable row level security;
alter table public.service_packages enable row level security;
alter table public.orders enable row level security;
alter table public.order_events enable row level security;
alter table public.coaching_relationships enable row level security;
alter table public.programs enable row level security;
alter table public.program_weeks enable row level security;
alter table public.program_days enable row level security;
alter table public.day_workouts enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.day_meals enable row level security;
alter table public.completion_logs enable row level security;
alter table public.check_ins enable row level security;
alter table public.messages enable row level security;
alter table public.ai_feedback enable row level security;
alter table public.ai_usage enable row level security;

-- ===========================================================================
-- 2. Table privileges (column level where it matters)
-- ===========================================================================
-- public marketplace for signed-out visitors: no emails or phone numbers
grant select (user_id, full_name, username, avatar_path, role) on public.profiles to anon;
grant select (profile_id, bio, headline, certifications, years_experience, approval_status, specialty_ids, created_at)
  on public.trainers to anon;
grant select on public.specialties, public.service_packages to anon;

-- signed-in users
grant select on public.profiles to authenticated;
grant update (full_name, username, phone, avatar_path) on public.profiles to authenticated;

grant select, insert on public.customer_profiles to authenticated;
grant update (
  goal, experience_level, age, weight_kg, height_cm, gender, available_days, session_minutes,
  preferred_training_time, training_location, equipment, training_preferences, dietary_preference,
  dietary_restrictions, meals_per_day, health_conditions
) on public.customer_profiles to authenticated;

grant select on public.trainers to authenticated;
grant update (bio, headline, certifications, years_experience) on public.trainers to authenticated;

grant select, insert, update on public.specialties to authenticated;
grant select, insert on public.service_packages to authenticated;
grant update (name, description, price, currency, duration_weeks, is_active, kind) on public.service_packages to authenticated;

grant select on public.orders, public.order_events, public.coaching_relationships to authenticated;
grant select on public.programs, public.program_weeks, public.program_days,
  public.day_workouts, public.workout_exercises, public.day_meals to authenticated;

grant select, insert, delete on public.completion_logs to authenticated;
grant select, insert on public.check_ins to authenticated;
grant select, insert on public.messages to authenticated;
grant select, insert on public.ai_feedback to authenticated;
grant select on public.ai_usage to authenticated;

-- ===========================================================================
-- 3. Function privileges (internal _helpers stay private)
-- ===========================================================================
grant execute on function
  public.current_app_role(),
  public.is_admin(),
  public.is_approved_trainer(uuid),
  public.is_coach_of(uuid),
  public.has_open_order_with(uuid),
  public.can_view_customer(uuid),
  public.can_view_program(uuid),
  public.can_edit_program(uuid),
  public.can_message(uuid),
  public.revoke_my_sessions(),
  public.close_my_account(),
  public.admin_set_profile_active(uuid, boolean),
  public.set_trainer_specialties(uuid, bigint[]),
  public.admin_make_trainer(uuid, text, text, integer, bigint[]),
  public.admin_set_trainer_approval(uuid, text),
  public.create_order(uuid, uuid, text, uuid),
  public.submit_order_payment(uuid, text),
  public.verify_order_payment(uuid, boolean, text),
  public.respond_to_order(uuid, boolean, text),
  public.admin_assign_trainer(uuid, uuid, text),
  public.cancel_order(uuid, text),
  public.refund_order(uuid, text),
  public.complete_order(uuid, text),
  public.end_coaching(uuid),
  public.create_program(uuid, text, date, integer, uuid),
  public.import_program(uuid, jsonb, text),
  public.save_program_day(uuid, jsonb),
  public.update_program_details(uuid, text, text, date),
  public.update_program_week(uuid, integer, text, text),
  public.copy_program_week(uuid, integer, integer),
  public.set_program_status(uuid, text, text),
  public.renew_program(uuid, text, date),
  public.give_check_in_feedback(uuid, text),
  public.mark_conversation_read(uuid),
  public.consume_ai_quota(text, integer, integer)
to authenticated;

-- the server validates app JWTs against live account state with the anon key
grant execute on function public.session_info(uuid) to anon, authenticated;
grant execute on function public.handle_new_auth_user() to supabase_auth_admin;

-- ===========================================================================
-- 4. Policies
-- ===========================================================================

-- profiles -------------------------------------------------------------------
create policy profiles_public_trainers on public.profiles
  for select to anon
  using (role = 'trainer' and exists (
    select 1 from public.trainers t where t.profile_id = profiles.user_id and t.approval_status = 'approved'
  ));

create policy profiles_select on public.profiles
  for select to authenticated
  using (
    user_id = auth.uid()
    or role = 'trainer'
    or public.is_admin()
    or public.can_view_customer(user_id)
    or exists (select 1 from public.messages m where m.sender_id = profiles.user_id and m.recipient_id = auth.uid())
  );

create policy profiles_update on public.profiles
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- customer_profiles ----------------------------------------------------------
create policy customer_profiles_select on public.customer_profiles
  for select to authenticated using (public.can_view_customer(profile_id));

create policy customer_profiles_insert on public.customer_profiles
  for insert to authenticated
  with check (profile_id = auth.uid() and public.current_app_role() = 'customer');

create policy customer_profiles_update on public.customer_profiles
  for update to authenticated
  using (profile_id = auth.uid() or public.is_admin())
  with check (profile_id = auth.uid() or public.is_admin());

-- trainers -------------------------------------------------------------------
create policy trainers_public on public.trainers
  for select to anon using (approval_status = 'approved');

create policy trainers_select on public.trainers
  for select to authenticated
  using (
    approval_status = 'approved' or profile_id = auth.uid() or public.is_admin()
    or exists (select 1 from public.orders o where o.trainer_id = trainers.profile_id and o.customer_id = auth.uid())
  );

create policy trainers_update on public.trainers
  for update to authenticated
  using (profile_id = auth.uid() or public.is_admin())
  with check (profile_id = auth.uid() or public.is_admin());

-- specialties ----------------------------------------------------------------
create policy specialties_read on public.specialties for select to anon, authenticated using (true);
create policy specialties_admin_insert on public.specialties for insert to authenticated with check (public.is_admin());
create policy specialties_admin_update on public.specialties for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- service packages -----------------------------------------------------------
create policy packages_public on public.service_packages for select to anon using (is_active);

create policy packages_select on public.service_packages
  for select to authenticated
  using (is_active or public.is_admin() or trainer_id = auth.uid());

create policy packages_insert on public.service_packages
  for insert to authenticated
  with check (public.is_admin() or (trainer_id = auth.uid() and public.is_approved_trainer()));

create policy packages_update on public.service_packages
  for update to authenticated
  using (public.is_admin() or (trainer_id = auth.uid() and public.is_approved_trainer()))
  with check (public.is_admin() or (trainer_id = auth.uid() and public.is_approved_trainer()));

-- orders and history (read only; writes go through functions) ---------------
create policy orders_select on public.orders
  for select to authenticated
  using (customer_id = auth.uid() or trainer_id = auth.uid() or public.is_admin());

create policy order_events_select on public.order_events
  for select to authenticated
  using (exists (
    select 1 from public.orders o where o.id = order_events.order_id
      and (o.customer_id = auth.uid() or o.trainer_id = auth.uid() or public.is_admin())
  ));

create policy coaching_select on public.coaching_relationships
  for select to authenticated
  using (customer_id = auth.uid() or trainer_id = auth.uid() or public.is_admin());

-- programs (read only; writes go through functions) --------------------------
create policy programs_select on public.programs
  for select to authenticated
  using (
    public.is_admin()
    or (customer_id = auth.uid() and status <> 'draft')
    or trainer_id = auth.uid()
    or public.is_coach_of(customer_id)
  );

create policy program_weeks_select on public.program_weeks
  for select to authenticated using (public.can_view_program(program_id));
create policy program_days_select on public.program_days
  for select to authenticated using (public.can_view_program(program_id));
create policy day_workouts_select on public.day_workouts
  for select to authenticated using (removed_at is null and public.can_view_program(program_id));
create policy workout_exercises_select on public.workout_exercises
  for select to authenticated using (removed_at is null and public.can_view_program(program_id));
create policy day_meals_select on public.day_meals
  for select to authenticated using (removed_at is null and public.can_view_program(program_id));

-- progress -------------------------------------------------------------------
create policy completion_select on public.completion_logs
  for select to authenticated
  using (customer_id = auth.uid() or public.can_view_customer(customer_id));

create policy completion_insert on public.completion_logs
  for insert to authenticated
  with check (
    customer_id = auth.uid()
    and exists (
      select 1 from public.programs pr
      where pr.id = completion_logs.program_id and pr.customer_id = auth.uid() and pr.status = 'published'
    )
  );

create policy completion_delete on public.completion_logs
  for delete to authenticated using (customer_id = auth.uid());

create policy check_ins_select on public.check_ins
  for select to authenticated using (public.can_view_customer(customer_id));

create policy check_ins_insert on public.check_ins
  for insert to authenticated
  with check (
    customer_id = auth.uid()
    and public.current_app_role() = 'customer'
    and trainer_feedback is null and feedback_by is null and feedback_at is null
    and (program_id is null or exists (
      select 1 from public.programs pr where pr.id = check_ins.program_id and pr.customer_id = auth.uid()
    ))
  );

-- messages -------------------------------------------------------------------
create policy messages_select on public.messages
  for select to authenticated
  using (sender_id = auth.uid() or recipient_id = auth.uid() or public.is_admin());

create policy messages_insert on public.messages
  for insert to authenticated
  with check (sender_id = auth.uid() and read_at is null and public.can_message(recipient_id));

-- AI -------------------------------------------------------------------------
create policy ai_feedback_select on public.ai_feedback
  for select to authenticated
  using (
    requested_by = auth.uid()
    or (customer_id = auth.uid() and audience = 'customer')
    or public.is_admin()
    or public.is_coach_of(customer_id)
  );

create policy ai_feedback_insert on public.ai_feedback
  for insert to authenticated
  with check (
    requested_by = auth.uid()
    and public.can_view_program(program_id)
    and customer_id = (select pr.customer_id from public.programs pr where pr.id = ai_feedback.program_id)
    and (audience = 'customer' or public.current_app_role() in ('trainer', 'admin'))
  );

create policy ai_usage_select on public.ai_usage
  for select to authenticated using (user_id = auth.uid());

-- ===========================================================================
-- 5. Storage: profile photos in the "images" bucket.
--    Uploads only into your own folder (<user id>/...), admins may manage any.
-- ===========================================================================
alter policy "Allow Deleting" on storage.objects to service_role using (false);
alter policy "Allow Inserting" on storage.objects to service_role with check (false);
alter policy "Allow Reading" on storage.objects to service_role using (false);

update storage.buckets
  set file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
  where id = 'images';

create policy "images public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'images');

create policy "images upload own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

create policy "images update own folder" on storage.objects
  for update to authenticated
  using (bucket_id = 'images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()))
  with check (bucket_id = 'images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

create policy "images delete own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- Copies data from the legacy_* tables into the new structured model.
-- Legacy tables are kept (locked down by RLS in a later migration) so nothing is lost.

-- ---------------------------------------------------------------------------
-- 1. Customer fitness profiles
-- ---------------------------------------------------------------------------
insert into public.customer_profiles (
  profile_id, goal, experience_level, age, weight_kg, height_cm, gender, available_days, created_at
)
select
  d.profile_id,
  case d.goal
    when 'fat_loss' then 'lose_fat'
    when 'lose_fat' then 'lose_fat'
    when 'muscle_gain' then 'build_muscle'
    when 'build_muscle' then 'build_muscle'
    else 'stay_fit'
  end,
  case when d.experience_level in ('beginner', 'intermediate', 'advanced') then d.experience_level else 'beginner' end,
  nullif(regexp_replace(coalesce(d.age, ''), '[^0-9]', '', 'g'), '')::integer,
  nullif(regexp_replace(coalesce(d.weight, ''), '[^0-9.]', '', 'g'), '')::numeric,
  nullif(regexp_replace(coalesce(d.height, ''), '[^0-9.]', '', 'g'), '')::numeric,
  case when d.gender in ('male', 'female', 'other') then d.gender else null end,
  coalesce((
    select array_agg(
      case when v ~ '^\s*\{' then (v::jsonb ->> 'value') else v end
    )
    from unnest(d.available_days) as v
  ), '{}'),
  d.created_at
from public.legacy_user_details d
join public.profiles p on p.user_id = d.profile_id
on conflict (profile_id) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Legacy requests -> orders (+ history) and coaching relationships
-- ---------------------------------------------------------------------------
insert into public.orders (
  customer_id, trainer_id, service_name, service_kind, price, currency, duration_weeks,
  payment_method, payment_status, status, assignment_status, period_start, period_end,
  paid_at, customer_note, legacy_request_id, created_at
)
select
  r.user_id,
  r.trainer_id,
  'Monthly Trainer Coaching',
  'trainer_coaching',
  0,
  'USD',
  4,
  'cash',
  'paid',
  case when r.status = 'accepted' then 'active'
       when r.status = 'rejected' then 'cancelled'
       else 'awaiting_trainer' end,
  case when r.status = 'accepted' then 'accepted'
       when r.status = 'rejected' then 'rejected'
       else 'pending' end,
  case when r.status = 'accepted' then r.created_at::date end,
  case when r.status = 'accepted' then r.created_at::date + 27 end,
  r.created_at,
  'Migrated from the original trainer request system.',
  r.id,
  r.created_at
from public.legacy_requests r
where r.user_id is not null;

insert into public.order_events (order_id, actor_id, event, note, created_at)
select o.id, o.customer_id, 'order_created', 'Migrated from legacy request', o.created_at
from public.orders o where o.legacy_request_id is not null;

insert into public.order_events (order_id, actor_id, event, note, created_at)
select o.id, o.trainer_id, 'assignment_accepted', 'Migrated from legacy request', o.created_at
from public.orders o where o.legacy_request_id is not null and o.assignment_status = 'accepted';

insert into public.coaching_relationships (customer_id, trainer_id, order_id, status, started_at)
select o.customer_id, o.trainer_id, o.id, 'active', o.created_at
from public.orders o
where o.legacy_request_id is not null and o.assignment_status = 'accepted' and o.trainer_id is not null;

-- ---------------------------------------------------------------------------
-- 3. Legacy 7-day JSON plans -> structured 4-week programs
--    Week 1 = the original 7 days, weeks 2-4 are independent copies.
-- ---------------------------------------------------------------------------
do $$
declare
  lp record;
  v_program uuid;
  v_week uuid;
  v_day uuid;
  v_workout uuid;
  v_start date;
  v_trainer uuid;
  v_updated_by uuid;
  w int;
  d jsonb;
  d_idx int;
  wo jsonb;
  wo_idx int;
  ex jsonb;
  ex_idx int;
  m jsonb;
  m_idx int;
begin
  for lp in
    select * from public.legacy_programs
    where user_id is not null and plan_data ? 'PlanType'
  loop
    v_start := lp.created_at::date;
    v_trainer := null;
    v_updated_by := null;
    select cr.trainer_id into v_trainer
      from public.coaching_relationships cr
      where cr.customer_id = lp.user_id and cr.status = 'active'
      limit 1;
    select p.user_id into v_updated_by
      from public.profiles p
      where lp.last_updated_by is not null and lp.last_updated_by <> 'ai'
        and btrim(p.full_name) = btrim(lp.last_updated_by)
      limit 1;

    insert into public.programs (
      customer_id, trainer_id, source, title, summary, status, version,
      start_date, end_date, weeks_count, created_by, updated_by, published_at,
      legacy_program_id, created_at, updated_at
    ) values (
      lp.user_id, v_trainer, 'ai',
      coalesce(nullif(btrim(lp.title), ''), 'Monthly Program'),
      'Imported from the original weekly plan. Weeks 2-4 repeat week 1.',
      'published', 1,
      v_start, v_start + 27, 4,
      lp.user_id, coalesce(v_updated_by, lp.user_id), lp.created_at,
      lp.id, lp.created_at, coalesce(lp.updated_at, lp.created_at)
    ) returning id into v_program;

    for w in 1..4 loop
      insert into public.program_weeks (program_id, week_number, title)
      values (v_program, w, 'Week ' || w)
      returning id into v_week;

      d_idx := 0;
      for d in select value from jsonb_array_elements(lp.plan_data -> 'PlanType')
      loop
        d_idx := d_idx + 1;
        exit when d_idx > 7;

        insert into public.program_days (
          program_id, week_id, day_number, date, title, day_type, workout_focus,
          target_calories, activities
        ) values (
          v_program, v_week, d_idx, v_start + (w - 1) * 7 + (d_idx - 1),
          coalesce(d -> 'workouts' -> 0 ->> 'name', initcap(coalesce(d ->> 'workoutType', 'Rest')) || ' day'),
          case when lower(coalesce(d ->> 'workoutType', 'rest')) = 'rest' then 'rest' else 'training' end,
          d ->> 'workoutType',
          nullif(regexp_replace(coalesce(d ->> 'calories', ''), '[^0-9]', '', 'g'), '')::integer,
          coalesce((
            select jsonb_agg(jsonb_build_object(
              'activity', s ->> 'activity',
              'start_time', to_char(public.try_parse_time(s ->> 'startTime'), 'HH24:MI'),
              'end_time', to_char(public.try_parse_time(s ->> 'endTime'), 'HH24:MI')
            ))
            from jsonb_array_elements(coalesce(d -> 'schedule', '[]'::jsonb)) s
          ), '[]'::jsonb)
        ) returning id into v_day;

        wo_idx := 0;
        for wo in select value from jsonb_array_elements(coalesce(d -> 'workouts', '[]'::jsonb))
        loop
          insert into public.day_workouts (program_id, day_id, position, name, workout_type)
          values (
            v_program, v_day, wo_idx,
            coalesce(nullif(wo ->> 'name', ''), 'Workout'),
            case
              when lower(coalesce(wo ->> 'type', '')) like '%cardio%' then 'cardio'
              when lower(coalesce(wo ->> 'type', '')) like '%hiit%' then 'hiit'
              when lower(coalesce(wo ->> 'type', '')) like '%mobil%' then 'mobility'
              else 'strength'
            end
          ) returning id into v_workout;
          wo_idx := wo_idx + 1;

          ex_idx := 0;
          for ex in select value from jsonb_array_elements(coalesce(wo -> 'exercises', '[]'::jsonb))
          loop
            insert into public.workout_exercises (program_id, workout_id, position, name, sets, reps)
            values (
              v_program, v_workout, ex_idx,
              coalesce(nullif(ex ->> 'name', ''), 'Exercise'),
              least(nullif(regexp_replace(coalesce(ex ->> 'sets', ''), '[^0-9]', '', 'g'), '')::integer, 50),
              ex ->> 'reps'
            );
            ex_idx := ex_idx + 1;
          end loop;
        end loop;

        m_idx := 0;
        for m in select value from jsonb_array_elements(coalesce(d -> 'meals', '[]'::jsonb))
        loop
          insert into public.day_meals (
            program_id, day_id, position, name, items, calories, protein_g, carbs_g, fats_g
          ) values (
            v_program, v_day, m_idx,
            coalesce(nullif(m ->> 'name', ''), 'Meal'),
            coalesce((
              select jsonb_agg(jsonb_build_object('name', i, 'portion', null))
              from jsonb_array_elements_text(coalesce(m -> 'items', '[]'::jsonb)) i
            ), '[]'::jsonb),
            nullif(regexp_replace(coalesce(m ->> 'calories', ''), '[^0-9]', '', 'g'), '')::integer,
            nullif(regexp_replace(coalesce(m -> 'macros' ->> 'protein', ''), '[^0-9]', '', 'g'), '')::integer,
            nullif(regexp_replace(coalesce(m -> 'macros' ->> 'carbs', ''), '[^0-9]', '', 'g'), '')::integer,
            nullif(regexp_replace(coalesce(m -> 'macros' ->> 'fats', ''), '[^0-9]', '', 'g'), '')::integer
          );
          m_idx := m_idx + 1;
        end loop;
      end loop;

      -- pad to 7 days when the legacy plan had fewer
      while d_idx < 7 loop
        d_idx := d_idx + 1;
        insert into public.program_days (program_id, week_id, day_number, date, title, day_type)
        values (v_program, v_week, d_idx, v_start + (w - 1) * 7 + (d_idx - 1), 'Rest day', 'rest');
      end loop;
    end loop;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Legacy notes -> messages
-- ---------------------------------------------------------------------------
insert into public.messages (sender_id, recipient_id, body, created_at)
select n.from_profile_id, n.to_profile_id, n.message, n.created_at
from public.legacy_notes n
where n.from_profile_id is not null
  and n.to_profile_id is not null
  and coalesce(btrim(n.message), '') <> '';

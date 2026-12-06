-- Program items are soft-removed (removed_at) so edits never destroy history,
-- and trainer specialties are kept as an id array on the trainer row.

alter table public.day_workouts add column if not exists removed_at timestamptz;
alter table public.workout_exercises add column if not exists removed_at timestamptz;
alter table public.day_meals add column if not exists removed_at timestamptz;

create index if not exists day_workouts_live_idx on public.day_workouts (day_id, position) where removed_at is null;
create index if not exists workout_exercises_live_idx on public.workout_exercises (workout_id, position) where removed_at is null;
create index if not exists day_meals_live_idx on public.day_meals (day_id, position) where removed_at is null;

alter table public.trainers add column if not exists specialty_ids bigint[] not null default '{}';

update public.trainers t
set specialty_ids = coalesce((
  select array_agg(ts.specialty_id order by ts.specialty_id)
  from public.trainer_specialties ts where ts.trainer_id = t.profile_id
), '{}')
where t.profile_id is not null;

comment on table public.trainer_specialties is 'Deprecated: superseded by trainers.specialty_ids. Kept read-only for history.';

-- TrainiFy core schema
-- Moves the original tables aside (legacy_*), normalises profiles and trainers,
-- and creates the structured coaching / program / order model.

-- ---------------------------------------------------------------------------
-- 0. Move legacy tables aside (data is migrated in the next migration)
-- ---------------------------------------------------------------------------
alter table public."userDetails" rename to legacy_user_details;
alter table public.programs rename to legacy_programs;
alter table public.requests rename to legacy_requests;
alter table public.notes rename to legacy_notes;

-- ---------------------------------------------------------------------------
-- 1. Shared helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Lenient text -> time conversion used when importing free-form times
create or replace function public.try_parse_time(p_value text)
returns time
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_value is null or btrim(p_value) = '' then
    return null;
  end if;
  return btrim(p_value)::time;
exception when others then
  return null;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Profiles
-- ---------------------------------------------------------------------------
alter table public.profiles rename column "fullName" to full_name;
alter table public.profiles rename column image_url to avatar_path;

alter table public.profiles
  add column if not exists is_active boolean not null default true,
  add column if not exists token_version integer not null default 1,
  add column if not exists updated_at timestamptz not null default now();

update public.profiles set role = 'customer' where role is null or role = 'user';
alter table public.profiles alter column role set default 'customer';
alter table public.profiles alter column role set not null;
alter table public.profiles
  add constraint profiles_role_check check (role in ('customer', 'trainer', 'admin'));

create unique index if not exists profiles_username_lower_key
  on public.profiles (lower(username)) where username is not null;
create index if not exists profiles_role_idx on public.profiles (role);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Customer fitness profiles
-- ---------------------------------------------------------------------------
create table public.customer_profiles (
  id bigint generated always as identity primary key,
  profile_id uuid not null unique references public.profiles (user_id) on delete cascade,
  goal text not null check (goal in ('lose_fat', 'build_muscle', 'stay_fit', 'improve_endurance', 'general_health')),
  experience_level text not null check (experience_level in ('beginner', 'intermediate', 'advanced')),
  age integer check (age between 13 and 100),
  weight_kg numeric(5, 1) check (weight_kg between 25 and 350),
  height_cm numeric(5, 1) check (height_cm between 100 and 250),
  gender text check (gender in ('male', 'female', 'other', 'prefer_not_to_say')),
  available_days text[] not null default '{}',
  session_minutes integer not null default 60 check (session_minutes between 15 and 240),
  preferred_training_time text not null default 'flexible'
    check (preferred_training_time in ('morning', 'afternoon', 'evening', 'flexible')),
  training_location text not null default 'gym' check (training_location in ('gym', 'home', 'outdoor', 'mixed')),
  equipment text,
  training_preferences text,
  dietary_preference text not null default 'none'
    check (dietary_preference in ('none', 'vegetarian', 'vegan', 'pescatarian', 'keto', 'halal', 'other')),
  dietary_restrictions text,
  meals_per_day integer not null default 4 check (meals_per_day between 2 and 6),
  health_conditions text,
  has_health_flags boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- has_health_flags is derived, never trusted from the client
create or replace function public.customer_profiles_derive_flags()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.has_health_flags := coalesce(btrim(new.health_conditions), '') <> '';
  return new;
end;
$$;

create trigger customer_profiles_derive_flags
  before insert or update on public.customer_profiles
  for each row execute function public.customer_profiles_derive_flags();

create trigger customer_profiles_set_updated_at
  before update on public.customer_profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Trainers, specialties
-- ---------------------------------------------------------------------------
alter table public.trainers
  add column if not exists approval_status text not null default 'pending',
  add column if not exists headline text,
  add column if not exists certifications text,
  add column if not exists years_experience integer,
  add column if not exists updated_at timestamptz not null default now();

update public.trainers
set approval_status = case when is_approved then 'approved' else 'pending' end,
    years_experience = nullif(regexp_replace(coalesce(experience_years, ''), '[^0-9]', '', 'g'), '')::integer
where profile_id is not null;

alter table public.trainers
  add constraint trainers_approval_status_check check (approval_status in ('pending', 'approved', 'rejected')),
  add constraint trainers_years_experience_check check (years_experience is null or years_experience between 0 and 70);

create table public.specialties (
  id bigint generated always as identity primary key,
  name text not null,
  created_at timestamptz not null default now()
);
create unique index specialties_name_lower_key on public.specialties (lower(name));

create table public.trainer_specialties (
  trainer_id uuid not null references public.trainers (profile_id) on delete cascade,
  specialty_id bigint not null references public.specialties (id) on delete cascade,
  primary key (trainer_id, specialty_id)
);
create index trainer_specialties_specialty_idx on public.trainer_specialties (specialty_id);

-- carry the old free-text specialization over as a specialty
insert into public.specialties (name)
select distinct initcap(btrim(specialization))
from public.trainers
where coalesce(btrim(specialization), '') <> ''
on conflict do nothing;

insert into public.trainer_specialties (trainer_id, specialty_id)
select t.profile_id, s.id
from public.trainers t
join public.specialties s on lower(s.name) = lower(btrim(t.specialization))
on conflict do nothing;

-- superseded columns are kept (renamed) instead of dropped, so no data is destroyed
alter table public.trainers rename column is_approved to legacy_is_approved;
alter table public.trainers rename column specialization to legacy_specialization;
alter table public.trainers rename column experience_years to legacy_experience_years;

create trigger trainers_set_updated_at
  before update on public.trainers
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. Service packages (what customers can order)
-- ---------------------------------------------------------------------------
create table public.service_packages (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid references public.trainers (profile_id) on delete cascade, -- null = platform package, any trainer
  kind text not null check (kind in ('trainer_program', 'trainer_coaching')),
  name text not null check (char_length(name) between 2 and 120),
  description text,
  price numeric(10, 2) not null check (price >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  duration_weeks integer not null default 4 check (duration_weeks between 1 and 52),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index service_packages_trainer_idx on public.service_packages (trainer_id);

create trigger service_packages_set_updated_at
  before update on public.service_packages
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 6. Orders, order history, coaching relationships
-- ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity unique,
  customer_id uuid not null references public.profiles (user_id) on delete restrict,
  trainer_id uuid references public.profiles (user_id) on delete restrict,
  package_id uuid references public.service_packages (id) on delete set null,
  service_name text not null,
  service_kind text not null check (service_kind in ('trainer_program', 'trainer_coaching')),
  price numeric(10, 2) not null check (price >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  duration_weeks integer not null default 4,
  payment_method text not null default 'cash' check (payment_method in ('cash')),
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'submitted', 'paid', 'rejected', 'refunded')),
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'awaiting_trainer', 'active', 'completed', 'cancelled')),
  assignment_status text not null default 'unassigned'
    check (assignment_status in ('unassigned', 'pending', 'accepted', 'rejected')),
  period_start date,
  period_end date,
  customer_note text,
  payment_reference text,
  payment_submitted_at timestamptz,
  paid_at timestamptz,
  payment_verified_by uuid references public.profiles (user_id) on delete set null,
  renewal_of uuid references public.orders (id) on delete set null,
  legacy_request_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_customer_idx on public.orders (customer_id, created_at desc);
create index orders_trainer_idx on public.orders (trainer_id, created_at desc);
create index orders_status_idx on public.orders (status);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete restrict,
  actor_id uuid references public.profiles (user_id) on delete set null,
  event text not null,
  note text,
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, created_at);

create table public.coaching_relationships (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (user_id) on delete cascade,
  trainer_id uuid not null references public.profiles (user_id) on delete cascade,
  order_id uuid references public.orders (id) on delete set null,
  status text not null default 'active' check (status in ('active', 'ended')),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create unique index coaching_one_active_per_customer
  on public.coaching_relationships (customer_id) where status = 'active';
create index coaching_trainer_idx on public.coaching_relationships (trainer_id, status);

-- ---------------------------------------------------------------------------
-- 7. Programs (structured, versioned)
-- ---------------------------------------------------------------------------
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (user_id) on delete cascade,
  trainer_id uuid references public.profiles (user_id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  previous_program_id uuid references public.programs (id) on delete set null,
  source text not null check (source in ('ai', 'trainer')),
  title text not null check (char_length(title) between 2 and 160),
  summary text,
  status text not null default 'draft'
    check (status in ('draft', 'pending_review', 'published', 'completed', 'archived')),
  version integer not null default 1,
  start_date date not null,
  end_date date not null,
  weeks_count integer not null default 4 check (weeks_count between 1 and 12),
  review_reason text,
  created_by uuid references public.profiles (user_id) on delete set null,
  updated_by uuid references public.profiles (user_id) on delete set null,
  published_at timestamptz,
  legacy_program_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint programs_dates_check check (end_date >= start_date)
);
create unique index programs_one_published_per_customer
  on public.programs (customer_id) where status = 'published';
create index programs_customer_idx on public.programs (customer_id, created_at desc);
create index programs_trainer_idx on public.programs (trainer_id, status);

create trigger programs_set_updated_at
  before update on public.programs
  for each row execute function public.set_updated_at();

create table public.program_weeks (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  week_number integer not null check (week_number between 1 and 12),
  title text,
  notes text,
  unique (program_id, week_number)
);

create table public.program_days (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  week_id uuid not null references public.program_weeks (id) on delete cascade,
  day_number integer not null check (day_number between 1 and 7),
  date date not null,
  title text,
  day_type text not null default 'rest' check (day_type in ('training', 'rest', 'active_recovery')),
  workout_focus text,
  target_calories integer check (target_calories is null or target_calories between 0 and 10000),
  notes text,
  activities jsonb not null default '[]'::jsonb check (jsonb_typeof(activities) = 'array'),
  unique (week_id, day_number)
);
create index program_days_program_idx on public.program_days (program_id, date);

create table public.day_workouts (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  day_id uuid not null references public.program_days (id) on delete cascade,
  position integer not null default 0,
  name text not null,
  workout_type text not null default 'strength'
    check (workout_type in ('strength', 'cardio', 'hiit', 'mobility', 'sport', 'other')),
  start_time time,
  end_time time,
  notes text
);
create index day_workouts_day_idx on public.day_workouts (day_id, position);
create index day_workouts_program_idx on public.day_workouts (program_id);

create table public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  workout_id uuid not null references public.day_workouts (id) on delete cascade,
  position integer not null default 0,
  name text not null,
  sets integer check (sets is null or sets between 0 and 50),
  reps text,
  duration text,
  rest_seconds integer check (rest_seconds is null or rest_seconds between 0 and 1800),
  instructions text
);
create index workout_exercises_workout_idx on public.workout_exercises (workout_id, position);
create index workout_exercises_program_idx on public.workout_exercises (program_id);

create table public.day_meals (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  day_id uuid not null references public.program_days (id) on delete cascade,
  position integer not null default 0,
  name text not null,
  meal_time time,
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  calories integer check (calories is null or calories between 0 and 5000),
  protein_g integer check (protein_g is null or protein_g between 0 and 500),
  carbs_g integer check (carbs_g is null or carbs_g between 0 and 1000),
  fats_g integer check (fats_g is null or fats_g between 0 and 500),
  notes text
);
create index day_meals_day_idx on public.day_meals (day_id, position);
create index day_meals_program_idx on public.day_meals (program_id);

-- ---------------------------------------------------------------------------
-- 8. Progress, check-ins, messages, AI
-- ---------------------------------------------------------------------------
create table public.completion_logs (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (user_id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete cascade,
  day_id uuid not null references public.program_days (id) on delete cascade,
  kind text not null check (kind in ('workout', 'meal')),
  workout_id uuid references public.day_workouts (id) on delete cascade,
  meal_id uuid references public.day_meals (id) on delete cascade,
  completed_at timestamptz not null default now(),
  constraint completion_logs_target_check check (
    (kind = 'workout' and workout_id is not null and meal_id is null)
    or (kind = 'meal' and meal_id is not null and workout_id is null)
  )
);
create unique index completion_logs_workout_key on public.completion_logs (workout_id) where workout_id is not null;
create unique index completion_logs_meal_key on public.completion_logs (meal_id) where meal_id is not null;
create index completion_logs_program_idx on public.completion_logs (program_id, day_id);

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (user_id) on delete cascade,
  program_id uuid references public.programs (id) on delete set null,
  week_number integer check (week_number between 1 and 12),
  weight_kg numeric(5, 1) check (weight_kg is null or weight_kg between 25 and 350),
  body_fat_pct numeric(4, 1) check (body_fat_pct is null or body_fat_pct between 2 and 70),
  waist_cm numeric(5, 1) check (waist_cm is null or waist_cm between 30 and 250),
  energy_level integer check (energy_level between 1 and 5),
  sleep_quality integer check (sleep_quality between 1 and 5),
  adherence_rating integer check (adherence_rating between 1 and 5),
  wins text,
  challenges text,
  trainer_feedback text,
  feedback_by uuid references public.profiles (user_id) on delete set null,
  feedback_at timestamptz,
  created_at timestamptz not null default now()
);
create index check_ins_customer_idx on public.check_ins (customer_id, created_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (user_id) on delete cascade,
  recipient_id uuid not null references public.profiles (user_id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index messages_recipient_idx on public.messages (recipient_id, created_at desc);
create index messages_sender_idx on public.messages (sender_id, created_at desc);

create table public.ai_feedback (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  customer_id uuid not null references public.profiles (user_id) on delete cascade,
  requested_by uuid not null references public.profiles (user_id) on delete cascade,
  audience text not null check (audience in ('customer', 'trainer')),
  model text not null,
  content jsonb not null,
  created_at timestamptz not null default now()
);
create index ai_feedback_program_idx on public.ai_feedback (program_id, created_at desc);

create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  kind text not null check (kind in ('generate_program', 'analyze_program')),
  created_at timestamptz not null default now()
);
create index ai_usage_user_idx on public.ai_usage (user_id, kind, created_at desc);

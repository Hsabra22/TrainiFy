-- One program per period + dates that can never drift apart.
--
-- 1. programs.start_date is the single source of truth: changing it from
--    anywhere (RPC, SQL, Supabase table editor) recomputes end_date and moves
--    every program day with it.
-- 2. A customer can't have two live programs (draft / pending_review /
--    published) whose dates overlap. Archived/completed history is unaffected.
--    Next month's program (starting after the current one ends) is allowed.
-- 3. _publish_program no longer archives every other published program — only
--    ones that overlap (none can, given rule 2), so publishing next month's
--    program early doesn't end the current month.
-- 4. program_conflict()/next_program_start() let the app check before spending
--    AI tokens and pick a sensible default start date.
-- 5. Repairs the demo data that drifted (start_date edited without moving days)
--    and archives the duplicate AI program that overlapped the published one.

-- ---------------------------------------------------------------------------
-- 1. keep end_date and day dates in sync with start_date
-- ---------------------------------------------------------------------------
create or replace function public._programs_sync_end_date()
returns trigger language plpgsql set search_path to ''
as $$
begin
  new.end_date := new.start_date + new.weeks_count * 7 - 1;
  return new;
end;
$$;

create or replace function public._programs_shift_days()
returns trigger language plpgsql security definer set search_path to ''
as $$
begin
  if new.start_date is distinct from old.start_date then
    update public.program_days d
      set date = new.start_date + (w.week_number - 1) * 7 + (d.day_number - 1)
      from public.program_weeks w
      where w.id = d.week_id and d.program_id = new.id;
  end if;
  return null;
end;
$$;

create or replace trigger programs_10_sync_end_date
  before insert or update of start_date, weeks_count, end_date on public.programs
  for each row execute function public._programs_sync_end_date();

create or replace trigger programs_shift_days
  after update of start_date on public.programs
  for each row execute function public._programs_shift_days();

-- ---------------------------------------------------------------------------
-- 2. no overlapping live programs per customer
-- ---------------------------------------------------------------------------
create or replace function public._program_overlap(p_customer uuid, p_start date, p_end date, p_exclude uuid default null)
returns public.programs
language sql stable security definer set search_path to ''
as $$
  select * from public.programs
  where customer_id = p_customer
    and status in ('draft', 'pending_review', 'published')
    and (p_exclude is null or id <> p_exclude)
    and start_date <= p_end and end_date >= p_start
  order by start_date
  limit 1
$$;

create or replace function public._programs_prevent_overlap()
returns trigger language plpgsql security definer set search_path to ''
as $$
declare
  c public.programs;
begin
  if new.status not in ('draft', 'pending_review', 'published') then
    return new;
  end if;
  -- serialize concurrent creates for the same customer
  perform pg_advisory_xact_lock(hashtextextended('program-period:' || new.customer_id::text, 0));
  c := public._program_overlap(new.customer_id, new.start_date, new.end_date, new.id);
  if c.id is not null then
    raise exception 'This client already has a program for these dates: "%" (%, % to %). Edit or archive that program, or start the new one on %.',
      c.title, replace(c.status, '_', ' '), to_char(c.start_date, 'Mon DD'), to_char(c.end_date, 'Mon DD, YYYY'),
      to_char(c.end_date + 1, 'Mon DD, YYYY')
      using errcode = '23P01';
  end if;
  return new;
end;
$$;

create or replace trigger programs_20_prevent_overlap
  before insert or update of status, start_date, end_date, weeks_count on public.programs
  for each row execute function public._programs_prevent_overlap();

-- ---------------------------------------------------------------------------
-- 3. publishing only replaces an overlapping published program
-- ---------------------------------------------------------------------------
create or replace function public._publish_program(p_program uuid)
returns void language plpgsql security definer set search_path to ''
as $$
declare
  v public.programs%rowtype;
begin
  select * into v from public.programs where id = p_program;
  update public.programs
    set status = case when end_date < current_date then 'completed' else 'archived' end
    where customer_id = v.customer_id and status = 'published' and id <> p_program
      and start_date <= v.end_date and end_date >= v.start_date;
  update public.programs
    set status = 'published', published_at = now(), review_reason = null, updated_by = auth.uid()
    where id = p_program;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. helpers for the app
-- ---------------------------------------------------------------------------
create or replace function public._assert_can_plan_for(p_customer uuid)
returns void language plpgsql stable security definer set search_path to ''
as $$
begin
  if not (p_customer = auth.uid() or public.is_admin() or public.is_coach_of(p_customer)) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
end;
$$;

-- The live program a new one starting p_start for p_weeks would collide with (or null).
create or replace function public.program_conflict(p_customer uuid, p_start date, p_weeks integer default 4)
returns jsonb language plpgsql stable security definer set search_path to ''
as $$
declare
  c public.programs;
begin
  perform public._assert_can_plan_for(p_customer);
  c := public._program_overlap(p_customer, p_start, p_start + greatest(1, least(12, p_weeks)) * 7 - 1);
  if c.id is null then
    return null;
  end if;
  return jsonb_build_object('id', c.id, 'title', c.title, 'status', c.status,
    'start_date', c.start_date, 'end_date', c.end_date, 'next_free', c.end_date + 1);
end;
$$;

-- First date >= p_from that is after every live program still running or upcoming.
create or replace function public.next_program_start(p_customer uuid, p_from date default current_date)
returns date language plpgsql stable security definer set search_path to ''
as $$
declare
  v_end date;
begin
  perform public._assert_can_plan_for(p_customer);
  select max(end_date) into v_end from public.programs
    where customer_id = p_customer and status in ('draft', 'pending_review', 'published') and end_date >= p_from;
  return greatest(p_from, coalesce(v_end + 1, p_from));
end;
$$;

revoke all on function public._program_overlap(uuid, date, date, uuid) from public, anon, authenticated;
revoke all on function public._assert_can_plan_for(uuid) from public, anon, authenticated;
revoke all on function public.program_conflict(uuid, date, integer) from public, anon;
revoke all on function public.next_program_start(uuid, date) from public, anon;
grant execute on function public.program_conflict(uuid, date, integer) to authenticated;
grant execute on function public.next_program_start(uuid, date) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. repair existing data (non-destructive)
-- ---------------------------------------------------------------------------
-- a) overlapping live programs: keep the published one (or the oldest), archive the rest.
update public.programs x
  set status = 'archived',
      review_reason = 'Archived automatically: it overlapped another program for the same dates.'
  where x.status in ('draft', 'pending_review', 'published')
    and exists (
      select 1 from public.programs k
      where k.customer_id = x.customer_id and k.id <> x.id
        and k.status in ('draft', 'pending_review', 'published')
        and k.start_date <= x.end_date and k.end_date >= x.start_date
        and (case k.status when 'published' then 0 else 1 end, k.created_at)
          < (case x.status when 'published' then 0 else 1 end, x.created_at)
    );

-- b) programs whose start_date drifted from their days: the days are the truth
--    (AI templates are aligned to the real weekday of each date).
update public.programs p
  set start_date = f.first_day
  from (select program_id, min(date) as first_day from public.program_days group by program_id) f
  where f.program_id = p.id and p.start_date <> f.first_day;

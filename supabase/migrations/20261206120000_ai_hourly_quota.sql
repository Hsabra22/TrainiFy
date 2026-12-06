-- AI usage limits: one call per user per kind per hour, with the limit fixed
-- server-side (callers can no longer pass their own limit/window), refunds for
-- calls that failed upstream, and a status function so the UI can show when the
-- next call is allowed. Additive only: existing ai_usage rows are kept.

alter table public.ai_usage add column if not exists refunded_at timestamptz;

create index if not exists ai_usage_user_kind_created_idx
  on public.ai_usage (user_id, kind, created_at desc);

create or replace function public._ai_quota_rule(p_kind text, out max_calls int, out window_minutes int)
language plpgsql immutable set search_path to ''
as $$
begin
  if p_kind not in ('generate_program', 'analyze_program') then
    raise exception 'Invalid kind';
  end if;
  max_calls := 1;
  window_minutes := 60;
end;
$$;

-- When may the current user next use this AI action? null = now.
create or replace function public.ai_quota_status(p_kind text)
returns timestamptz
language plpgsql stable security definer set search_path to ''
as $$
declare
  r record;
  v_oldest timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  select * into r from public._ai_quota_rule(p_kind);
  select min(created_at) into v_oldest from (
    select created_at from public.ai_usage
    where user_id = auth.uid() and kind = p_kind and refunded_at is null
      and created_at > now() - make_interval(mins => r.window_minutes)
    order by created_at desc
    limit r.max_calls
  ) recent
  having count(*) >= r.max_calls;
  if v_oldest is null then
    return null;
  end if;
  return v_oldest + make_interval(mins => r.window_minutes);
end;
$$;

-- Atomically reserve one AI call. Returns {allowed, usage_id, retry_at}.
create or replace function public.take_ai_quota(p_kind text)
returns jsonb
language plpgsql volatile security definer set search_path to ''
as $$
declare
  v_retry timestamptz;
  v_id bigint;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  -- serialize concurrent clicks from the same user
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || ':' || p_kind, 0));
  v_retry := public.ai_quota_status(p_kind);
  if v_retry is not null then
    return jsonb_build_object('allowed', false, 'retry_at', v_retry);
  end if;
  insert into public.ai_usage (user_id, kind) values (auth.uid(), p_kind) returning id into v_id;
  return jsonb_build_object('allowed', true, 'usage_id', v_id);
end;
$$;

-- Give back a reservation when the AI provider failed (only your own, only recent).
create or replace function public.refund_ai_quota(p_usage bigint)
returns void
language plpgsql volatile security definer set search_path to ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  update public.ai_usage set refunded_at = now()
  where id = p_usage and user_id = auth.uid() and refunded_at is null
    and created_at > now() - interval '15 minutes';
end;
$$;

revoke all on function public._ai_quota_rule(text) from public, anon, authenticated;
revoke all on function public.ai_quota_status(text) from public, anon;
revoke all on function public.take_ai_quota(text) from public, anon;
revoke all on function public.refund_ai_quota(bigint) from public, anon;
grant execute on function public.ai_quota_status(text) to authenticated;
grant execute on function public.take_ai_quota(text) to authenticated;
grant execute on function public.refund_ai_quota(bigint) to authenticated;

-- The old function let the caller choose its own limit; route it through the fixed rule.
create or replace function public.consume_ai_quota(p_kind text, p_limit integer, p_window_minutes integer)
returns boolean
language plpgsql volatile security definer set search_path to ''
as $$
begin
  return coalesce((public.take_ai_quota(p_kind) ->> 'allowed')::boolean, false);
end;
$$;

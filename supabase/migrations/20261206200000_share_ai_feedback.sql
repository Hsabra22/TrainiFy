-- Clients can send an AI program review to their coach; the coach reviews it
-- and replies. Both steps also land in Messages, so nobody has to go looking.
--
--  * ai_feedback gets share + coach-review columns (additive, nullable).
--  * messages.ai_feedback_id links a message to the review it carries. Only the
--    RPCs below can set it (direct inserts must leave it null), so a message can
--    never point at a review the sender isn't allowed to share.
--  * share_ai_feedback(): client -> current coach.
--  * review_ai_feedback(): coach (or admin) -> marks reviewed, optional reply.

alter table public.ai_feedback
  add column if not exists shared_with uuid references public.profiles (user_id) on delete set null,
  add column if not exists shared_at timestamptz,
  add column if not exists share_note text check (share_note is null or char_length(share_note) <= 1000),
  add column if not exists coach_reviewed_at timestamptz,
  add column if not exists coach_reviewed_by uuid references public.profiles (user_id) on delete set null,
  add column if not exists coach_response text check (coach_response is null or char_length(coach_response) <= 2000);

create index if not exists ai_feedback_shared_idx on public.ai_feedback (shared_with, shared_at desc) where shared_with is not null;

alter table public.messages
  add column if not exists ai_feedback_id uuid references public.ai_feedback (id) on delete set null;

alter policy messages_insert on public.messages
  with check (sender_id = auth.uid() and read_at is null and ai_feedback_id is null and public.can_message(recipient_id));

-- ---------------------------------------------------------------------------
create or replace function public.share_ai_feedback(p_feedback uuid, p_note text default null)
returns uuid language plpgsql security definer set search_path to ''
as $$
declare
  f public.ai_feedback;
  v_title text;
  v_coach uuid;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_body text;
  v_issues text;
  v_suggestions text;
  v_message uuid;
begin
  select * into f from public.ai_feedback where id = p_feedback;
  if f.id is null or f.customer_id <> auth.uid() or f.audience <> 'customer' then
    raise exception 'Review not found' using errcode = '42501';
  end if;

  select cr.trainer_id into v_coach from public.coaching_relationships cr
    where cr.customer_id = auth.uid() and cr.status = 'active';
  if v_coach is null then
    raise exception 'You don''t have an active coach yet. Hire a coach to get your AI reviews checked by a professional.';
  end if;
  if not public.can_message(v_coach) then
    raise exception 'Your coach can''t receive messages right now.';
  end if;
  if f.shared_with = v_coach then
    raise exception 'This review was already sent to your coach.';
  end if;
  if char_length(coalesce(v_note, '')) > 1000 then
    raise exception 'Keep the note under 1000 characters.';
  end if;

  select title into v_title from public.programs where id = f.program_id;

  select string_agg('• ' || (i ->> 'title') || ' (' || (i ->> 'severity') || ')', E'\n')
    into v_issues from jsonb_array_elements(coalesce(f.content -> 'issues', '[]'::jsonb)) i;
  select string_agg('• ' || (s ->> 'title'), E'\n')
    into v_suggestions from jsonb_array_elements(coalesce(f.content -> 'suggestions', '[]'::jsonb)) s;

  v_body := left(
    'AI review of "' || coalesce(v_title, 'my program') || '" (score ' || coalesce(f.content ->> 'score', '?') || '/10)'
    || case when v_note is not null then E'\n\nMy note: ' || v_note else '' end
    || E'\n\n' || coalesce(f.content ->> 'summary', '')
    || case when v_issues is not null then E'\n\nIssues found:\n' || v_issues else '' end
    || case when v_suggestions is not null then E'\n\nSuggestions:\n' || v_suggestions else '' end
    || E'\n\nCould you take this into account for my program?',
    4000);

  insert into public.messages (sender_id, recipient_id, body, ai_feedback_id)
    values (auth.uid(), v_coach, v_body, f.id)
    returning id into v_message;

  update public.ai_feedback
    set shared_with = v_coach, shared_at = now(), share_note = v_note,
        coach_reviewed_at = null, coach_reviewed_by = null, coach_response = null
    where id = f.id;
  return v_message;
end;
$$;

-- ---------------------------------------------------------------------------
create or replace function public.review_ai_feedback(p_feedback uuid, p_response text default null)
returns void language plpgsql security definer set search_path to ''
as $$
declare
  f public.ai_feedback;
  v_response text := nullif(btrim(coalesce(p_response, '')), '');
  v_title text;
begin
  select * into f from public.ai_feedback where id = p_feedback;
  if f.id is null or not (public.is_admin() or public.is_coach_of(f.customer_id)) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if f.shared_at is null then
    raise exception 'The client hasn''t shared this review with you.';
  end if;
  if char_length(coalesce(v_response, '')) > 2000 then
    raise exception 'Keep the reply under 2000 characters.';
  end if;

  update public.ai_feedback
    set coach_reviewed_at = now(), coach_reviewed_by = auth.uid(), coach_response = v_response
    where id = f.id;

  select title into v_title from public.programs where id = f.program_id;
  insert into public.messages (sender_id, recipient_id, body, ai_feedback_id)
    values (auth.uid(), f.customer_id,
      left('I reviewed your AI feedback for "' || coalesce(v_title, 'your program') || '".'
        || coalesce(E'\n\n' || v_response, E'\n\nThanks, I''ll take it into account.'), 4000),
      f.id);
end;
$$;

revoke all on function public.share_ai_feedback(uuid, text) from public, anon;
revoke all on function public.review_ai_feedback(uuid, text) from public, anon;
grant execute on function public.share_ai_feedback(uuid, text) to authenticated;
grant execute on function public.review_ai_feedback(uuid, text) to authenticated;

-- Direct inserts (the analyze route uses the caller's session) can't pre-fill share/review fields.
alter policy ai_feedback_insert on public.ai_feedback
  with check (
    requested_by = auth.uid()
    and public.can_view_program(program_id)
    and customer_id = (select pr.customer_id from public.programs pr where pr.id = ai_feedback.program_id)
    and (audience = 'customer' or public.current_app_role() in ('trainer', 'admin'))
    and shared_with is null and shared_at is null and share_note is null
    and coach_reviewed_at is null and coach_reviewed_by is null and coach_response is null
  );

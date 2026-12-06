-- Session state is only ever readable for the caller's own account.
-- Replaces session_info(uuid), which is no longer executable by clients.

create or replace function public.my_session_info()
returns table (user_id uuid, role text, is_active boolean, token_version integer, full_name text, email text)
language sql stable security definer set search_path = '' as $$
  select p.user_id, p.role, p.is_active, p.token_version, p.full_name, p.email
  from public.profiles p where p.user_id = auth.uid()
$$;

revoke all on function public.my_session_info() from public, anon;
grant execute on function public.my_session_info() to authenticated;
revoke execute on function public.session_info(uuid) from anon, authenticated;

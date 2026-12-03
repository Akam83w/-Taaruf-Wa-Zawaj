create or replace function public.admin_set_profile_verified(target_user uuid, verified boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.users u
    where u.id = auth.uid() and u.role = 'admin' and u.status = 'active'
  ) then
    raise exception 'admin_required';
  end if;
  update public.profiles set is_verified = verified where user_id = target_user;
end;
$$;
revoke all on function public.admin_set_profile_verified(uuid, boolean) from public, anon;
grant execute on function public.admin_set_profile_verified(uuid, boolean) to authenticated;

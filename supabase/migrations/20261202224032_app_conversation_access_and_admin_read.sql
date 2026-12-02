create or replace function public.app_conversation_is_unlocked(target_conversation uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select exists(select 1 from public.app_conversations c join public.subscriptions s on s.user_id=c.initiator_id
  where c.id=target_conversation and (c.user_low=(select auth.uid()) or c.user_high=(select auth.uid()))
  and s.is_active and s.ends_at>now());
$$;
revoke all on function public.app_conversation_is_unlocked(uuid) from public;
grant execute on function public.app_conversation_is_unlocked(uuid) to authenticated;
drop policy if exists users_admin_read on public.users;
create policy users_admin_read on public.users for select to authenticated
using(private.is_admin_user((select auth.uid())));

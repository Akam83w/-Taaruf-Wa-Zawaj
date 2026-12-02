drop policy if exists app_conversations_create_with_subscription on public.app_conversations;
create policy app_conversations_create_with_subscription on public.app_conversations for insert to authenticated
with check (
 initiator_id=(select auth.uid())
 and (user_low=(select auth.uid()) or user_high=(select auth.uid()))
 and exists (
  select 1 from public.profiles me
  join public.profiles other on other.user_id=case when user_low=(select auth.uid()) then user_high else user_low end
  where me.user_id=(select auth.uid()) and me.gender<>other.gender
   and me.is_visible and other.is_visible
   and (select private.is_active_account(me.user_id))
   and (select private.is_active_account(other.user_id))
 )
 and not (select private.is_blocked_pair((select auth.uid()),case when user_low=(select auth.uid()) then user_high else user_low end))
 and (select private.has_active_subscription((select auth.uid())))
);
create or replace function private.is_blocked_pair(user_one uuid,user_two uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select exists(select 1 from public.blocks b where (b.blocker_id=user_one and b.blocked_id=user_two) or (b.blocker_id=user_two and b.blocked_id=user_one));
$$;
revoke all on function private.is_blocked_pair(uuid,uuid) from public;
grant execute on function private.is_blocked_pair(uuid,uuid) to authenticated;
create or replace function private.has_active_subscription(target_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select exists(select 1 from public.subscriptions s where s.user_id=target_user and s.is_active and s.ends_at>now());
$$;
revoke all on function private.has_active_subscription(uuid) from public;
grant execute on function private.has_active_subscription(uuid) to authenticated;

drop policy if exists visible_profiles_readable on public.profiles;
drop policy if exists "visible profiles readable" on public.profiles;
create policy visible_profiles_readable on public.profiles for select to authenticated
using(user_id=(select auth.uid()) or (is_visible=true and (select private.is_active_account(user_id)) and not (select private.is_blocked_pair((select auth.uid()),user_id))));

drop policy if exists app_conversations_participant_read on public.app_conversations;
create policy app_conversations_participant_read on public.app_conversations for select to authenticated
using((user_low=(select auth.uid()) or user_high=(select auth.uid())) and not (select private.is_blocked_pair((select auth.uid()),case when user_low=(select auth.uid()) then user_high else user_low end)));

drop policy if exists app_conversations_create_with_subscription on public.app_conversations;
create policy app_conversations_create_with_subscription on public.app_conversations for insert to authenticated
with check(initiator_id=(select auth.uid()) and (user_low=(select auth.uid()) or user_high=(select auth.uid()))
 and exists(select 1 from public.profiles me join public.profiles other on other.user_id=case when user_low=(select auth.uid()) then user_high else user_low end
 join public.users um on um.id=me.user_id join public.users uo on uo.id=other.user_id
 where me.user_id=(select auth.uid()) and me.gender<>other.gender and um.status='active'::public.account_status_type
 and uo.status='active'::public.account_status_type and me.is_visible and other.is_visible)
 and not (select private.is_blocked_pair((select auth.uid()),case when user_low=(select auth.uid()) then user_high else user_low end))
 and (select private.has_active_subscription((select auth.uid()))));

drop policy if exists app_messages_send_active_subscriber on public.app_messages;
create policy app_messages_send_active_subscriber on public.app_messages for insert to authenticated
with check(sender_id=(select auth.uid()) and exists(select 1 from public.app_conversations c join public.users u on u.id=sender_id
 where c.id=conversation_id and (c.user_low=(select auth.uid()) or c.user_high=(select auth.uid()))
 and u.status='active'::public.account_status_type and (select private.has_active_subscription(c.initiator_id))
 and not (select private.is_blocked_pair((select auth.uid()),case when c.user_low=(select auth.uid()) then c.user_high else c.user_low end))));

drop policy if exists profiles_admin_read on public.profiles;
create policy profiles_admin_read on public.profiles for select to authenticated using(private.is_admin_user((select auth.uid())));

drop policy if exists "profile photo owner read" on storage.objects;
create policy profile_photo_visible_read on storage.objects for select to authenticated
using(bucket_id='profile-photos' and ((storage.foldername(name))[1]=(select auth.uid())::text or exists(
 select 1 from public.profiles p where p.user_id::text=(storage.foldername(name))[1] and p.is_visible=true
 and (select private.is_active_account(p.user_id)) and not (select private.is_blocked_pair((select auth.uid()),p.user_id))
)));

create or replace function private.guard_profile_security()
returns trigger language plpgsql set search_path = ''
as $$
begin
 if auth.uid() is not null and not private.is_admin_user(auth.uid()) then
  if tg_op='INSERT' then new.is_verified:=false;
  else new.is_verified:=old.is_verified; new.gender:=old.gender; end if;
 end if;
 return new;
end;
$$;

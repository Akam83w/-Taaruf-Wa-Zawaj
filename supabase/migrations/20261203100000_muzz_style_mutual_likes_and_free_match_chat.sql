-- Muzz-style mutual likes and free chat after a verified mutual match.
grant select, insert, update on public.likes to authenticated;

drop policy if exists "likes sender read" on public.likes;
create policy "likes participants read" on public.likes
for select to authenticated
using (from_user = (select auth.uid()) or to_user = (select auth.uid()));

drop policy if exists "likes update as self" on public.likes;
create policy "likes update as self" on public.likes
for update to authenticated
using (from_user = (select auth.uid()))
with check (
  from_user = (select auth.uid())
  and to_user <> (select auth.uid())
  and (select private.is_active_account(likes.to_user))
  and not (select private.is_blocked_pair((select auth.uid()), likes.to_user))
);

drop policy if exists app_conversations_create_with_subscription on public.app_conversations;
create policy app_conversations_create_with_subscription on public.app_conversations
for insert to authenticated
with check (
  initiator_id = (select auth.uid())
  and (user_low = (select auth.uid()) or user_high = (select auth.uid()))
  and exists (
    select 1
    from public.profiles me
    join public.profiles other on other.user_id = case when user_low = (select auth.uid()) then user_high else user_low end
    join public.users um on um.id = me.user_id
    join public.users uo on uo.id = other.user_id
    where me.user_id = (select auth.uid())
      and me.gender <> other.gender
      and um.status = 'active'::public.account_status_type
      and uo.status = 'active'::public.account_status_type
      and me.is_visible and other.is_visible
      and not exists (
        select 1 from public.blocks b
        where (b.blocker_id = me.user_id and b.blocked_id = other.user_id)
           or (b.blocker_id = other.user_id and b.blocked_id = me.user_id)
      )
  )
  and (
    (select private.has_active_subscription((select auth.uid())))
    or exists (
      select 1 from public.matches m
      where m.is_active = true
        and m.user_a = least((select auth.uid()), case when user_low = (select auth.uid()) then user_high else user_low end)
        and m.user_b = greatest((select auth.uid()), case when user_low = (select auth.uid()) then user_high else user_low end)
    )
  )
);

drop policy if exists app_messages_send_active_subscriber on public.app_messages;
create policy app_messages_send_active_subscriber on public.app_messages
for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1
    from public.app_conversations c
    where c.id = conversation_id
      and (c.user_low = (select auth.uid()) or c.user_high = (select auth.uid()))
      and not exists (
        select 1 from public.blocks b
        where (b.blocker_id = (select auth.uid())
          and b.blocked_id = case when c.user_low = (select auth.uid()) then c.user_high else c.user_low end)
           or (b.blocker_id = case when c.user_low = (select auth.uid()) then c.user_high else c.user_low end
          and b.blocked_id = (select auth.uid()))
      )
      and (
        (select private.has_active_subscription(c.initiator_id))
        or exists (
          select 1 from public.matches m
          where m.is_active = true
            and m.user_a = least(c.user_low, c.user_high)
            and m.user_b = greatest(c.user_low, c.user_high)
        )
      )
  )
);

create or replace function public.app_conversation_is_unlocked(target_conversation uuid)
returns boolean
language sql stable
set search_path = ''
as $$
  select exists (
    select 1 from public.app_conversations c
    where c.id = target_conversation
      and (c.user_low = (select auth.uid()) or c.user_high = (select auth.uid()))
      and (
        (select private.has_active_subscription(c.initiator_id))
        or exists (
          select 1 from public.matches m
          where m.is_active = true
            and m.user_a = least(c.user_low, c.user_high)
            and m.user_b = greatest(c.user_low, c.user_high)
        )
      )
  );
$$;

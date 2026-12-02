-- Supabase backend for نصيب. Additive migration: preserves existing schema and data.
create or replace function private.is_admin_user(target_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.users u where u.id = target_user
    and u.role = 'admin'::public.user_role_type and u.status = 'active'::public.account_status_type);
$$;
revoke all on function private.is_admin_user(uuid) from public;
grant execute on function private.is_admin_user(uuid) to authenticated;

alter table public.users add column if not exists email text;
create index if not exists users_email_lower_idx on public.users (lower(email)) where email is not null;

create or replace function private.sync_auth_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.users (id,email,email_verified,status)
  values (new.id,new.email,new.email_confirmed_at is not null,
    case when new.email_confirmed_at is not null then 'active'::public.account_status_type else 'pending'::public.account_status_type end)
  on conflict (id) do update set email=excluded.email,email_verified=excluded.email_verified,
    status=case when public.users.status in ('suspended'::public.account_status_type,'banned'::public.account_status_type,'deleted'::public.account_status_type)
      then public.users.status when excluded.email_verified then 'active'::public.account_status_type else public.users.status end,
    updated_at=now();
  return new;
end;
$$;
drop trigger if exists on_auth_user_sync_profile on auth.users;
create trigger on_auth_user_sync_profile after insert or update of email,email_confirmed_at on auth.users
for each row execute function private.sync_auth_user();
insert into public.users (id,email,email_verified,status)
select id,email,email_confirmed_at is not null,
  case when email_confirmed_at is not null then 'active'::public.account_status_type else 'pending'::public.account_status_type end
from auth.users on conflict (id) do update set email=excluded.email,email_verified=excluded.email_verified;

alter table public.profiles
  add column if not exists interests text[] not null default '{}',
  add column if not exists min_age smallint not null default 20,
  add column if not exists max_age smallint not null default 40,
  add column if not exists same_city_only boolean not null default false,
  add column if not exists relationship_goal text not null default 'marriage',
  add column if not exists show_interests boolean not null default false,
  add column if not exists show_bio boolean not null default false,
  add column if not exists show_job boolean not null default false,
  add column if not exists show_education boolean not null default false,
  add column if not exists show_goal boolean not null default false,
  add column if not exists avatar_path text;
alter table public.profiles drop constraint if exists profiles_relationship_goal_check;
alter table public.profiles add constraint profiles_relationship_goal_check check (relationship_goal in ('marriage','acquaintance'));
alter table public.profiles drop constraint if exists profiles_age_range_check;
alter table public.profiles add constraint profiles_age_range_check check (min_age>=18 and max_age>=min_age and max_age<=80);

create or replace function private.guard_profile_security()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if auth.uid() is not null and not private.is_admin_user(auth.uid()) then
    if tg_op='INSERT' then new.is_verified:=false; else new.is_verified:=old.is_verified; end if;
  end if;
  return new;
end;
$$;
drop trigger if exists guard_profile_security on public.profiles;
create trigger guard_profile_security before insert or update on public.profiles
for each row execute function private.guard_profile_security();

alter table public.payments
  add column if not exists plan_id smallint references public.subscription_plans(id),
  add column if not exists payer_name text,
  add column if not exists receipt_path text,
  add column if not exists reviewed_by uuid references public.users(id),
  add column if not exists reviewed_at timestamptz;
create unique index if not exists payments_one_pending_per_user on public.payments(user_id)
where status='pending'::public.payment_status_type;
create unique index if not exists payments_unique_transfer_reference on public.payments(lower(reference))
where reference is not null and status in ('pending'::public.payment_status_type,'paid'::public.payment_status_type);

create table if not exists public.app_conversations (
  id uuid primary key default gen_random_uuid(),
  user_low uuid not null references public.users(id) on delete cascade,
  user_high uuid not null references public.users(id) on delete cascade,
  initiator_id uuid references public.users(id) on delete set null,
  name_low text not null, name_high text not null,
  last_message_at timestamptz not null default now(),
  last_message_preview text not null default '',
  created_at timestamptz not null default now(),
  constraint app_conversations_distinct_users check(user_low<>user_high),
  constraint app_conversations_ordered_users check(user_low<user_high),
  constraint app_conversations_pair_unique unique(user_low,user_high)
);
create index if not exists app_conversations_low_recent_idx on public.app_conversations(user_low,last_message_at desc);
create index if not exists app_conversations_high_recent_idx on public.app_conversations(user_high,last_message_at desc);
create table if not exists public.app_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.app_conversations(id) on delete cascade,
  sender_id uuid not null references public.users(id) on delete cascade,
  body text not null check(char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists app_messages_conversation_recent_idx on public.app_messages(conversation_id,created_at desc);
alter table public.app_conversations enable row level security;
alter table public.app_messages enable row level security;

drop policy if exists app_conversations_participant_read on public.app_conversations;
create policy app_conversations_participant_read on public.app_conversations for select to authenticated
using ((user_low=(select auth.uid()) or user_high=(select auth.uid())) and not exists (
  select 1 from public.blocks b where
   (b.blocker_id=(select auth.uid()) and b.blocked_id=case when user_low=(select auth.uid()) then user_high else user_low end)
   or (b.blocker_id=case when user_low=(select auth.uid()) then user_high else user_low end and b.blocked_id=(select auth.uid()))
));
drop policy if exists app_conversations_create_with_subscription on public.app_conversations;
create policy app_conversations_create_with_subscription on public.app_conversations for insert to authenticated
with check (initiator_id=(select auth.uid()) and (user_low=(select auth.uid()) or user_high=(select auth.uid()))
 and exists (
  select 1 from public.profiles me join public.profiles other on other.user_id=case when user_low=(select auth.uid()) then user_high else user_low end
  join public.users um on um.id=me.user_id join public.users uo on uo.id=other.user_id
  where me.user_id=(select auth.uid()) and me.gender<>other.gender
   and um.status='active'::public.account_status_type and uo.status='active'::public.account_status_type
   and me.is_visible and other.is_visible
   and not exists(select 1 from public.blocks b where (b.blocker_id=me.user_id and b.blocked_id=other.user_id) or (b.blocker_id=other.user_id and b.blocked_id=me.user_id))
 ) and exists(select 1 from public.subscriptions s where s.user_id=(select auth.uid()) and s.is_active and s.ends_at>now())
);
drop policy if exists app_messages_participant_read on public.app_messages;
create policy app_messages_participant_read on public.app_messages for select to authenticated
using(exists(select 1 from public.app_conversations c where c.id=conversation_id and (c.user_low=(select auth.uid()) or c.user_high=(select auth.uid()))));
drop policy if exists app_messages_send_active_subscriber on public.app_messages;
create policy app_messages_send_active_subscriber on public.app_messages for insert to authenticated
with check(sender_id=(select auth.uid()) and exists(
 select 1 from public.app_conversations c join public.users u on u.id=sender_id
 join public.subscriptions s on s.user_id=c.initiator_id
 where c.id=conversation_id and (c.user_low=(select auth.uid()) or c.user_high=(select auth.uid()))
 and u.status='active'::public.account_status_type and s.is_active and s.ends_at>now()
 and not exists(select 1 from public.blocks b where
  (b.blocker_id=(select auth.uid()) and b.blocked_id=case when c.user_low=(select auth.uid()) then c.user_high else c.user_low end)
  or (b.blocker_id=case when c.user_low=(select auth.uid()) then c.user_high else c.user_low end and b.blocked_id=(select auth.uid())))
));
create or replace function public.update_app_conversation_preview()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin update public.app_conversations set last_message_at=new.created_at,last_message_preview=left(new.body,60)
where id=new.conversation_id; return new; end;
$$;
revoke all on function public.update_app_conversation_preview() from public;
drop trigger if exists trg_app_message_preview on public.app_messages;
create trigger trg_app_message_preview after insert on public.app_messages
for each row execute function public.update_app_conversation_preview();

drop policy if exists payments_admin_read on public.payments;
create policy payments_admin_read on public.payments for select to authenticated
using(private.is_admin_user((select auth.uid())));
drop policy if exists payments_create_own_pending on public.payments;
create policy payments_create_own_pending on public.payments for insert to authenticated
with check(user_id=(select auth.uid()) and status='pending'::public.payment_status_type
 and subscription_id is null and plan_id is not null and method='qi_card'
 and payer_name is not null and char_length(trim(payer_name)) between 2 and 60
 and reference is not null and char_length(trim(reference)) between 3 and 60);
drop policy if exists reports_admin_read on public.reports;
create policy reports_admin_read on public.reports for select to authenticated
using(private.is_admin_user((select auth.uid())));
drop policy if exists reports_admin_update on public.reports;
create policy reports_admin_update on public.reports for update to authenticated
using(private.is_admin_user((select auth.uid()))) with check(private.is_admin_user((select auth.uid())));
drop policy if exists users_admin_update on public.users;
create policy users_admin_update on public.users for update to authenticated
using(private.is_admin_user((select auth.uid()))) with check(private.is_admin_user((select auth.uid())));

create or replace function public.admin_confirm_payment(target_payment uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare p public.payments%rowtype; plan_row public.subscription_plans%rowtype; base_time timestamptz; new_subscription uuid;
begin
 if auth.uid() is null or not private.is_admin_user(auth.uid()) then raise exception 'FORBIDDEN'; end if;
 select * into p from public.payments where id=target_payment for update;
 if not found then raise exception 'PAYMENT_NOT_FOUND'; end if;
 if p.status<>'pending'::public.payment_status_type then raise exception 'PAYMENT_ALREADY_HANDLED'; end if;
 select * into plan_row from public.subscription_plans where id=p.plan_id and is_active;
 if not found then raise exception 'PLAN_NOT_AVAILABLE'; end if;
 select greatest(now(),coalesce(max(s.ends_at),now())) into base_time from public.subscriptions s where s.user_id=p.user_id and s.is_active;
 insert into public.subscriptions(user_id,plan_id,starts_at,ends_at,is_active)
 values(p.user_id,plan_row.id,base_time,base_time+make_interval(days=>plan_row.duration_days),true) returning id into new_subscription;
 update public.payments set status='paid'::public.payment_status_type,subscription_id=new_subscription,reviewed_by=auth.uid(),reviewed_at=now()
 where id=target_payment;
end;
$$;
revoke all on function public.admin_confirm_payment(uuid) from public;
grant execute on function public.admin_confirm_payment(uuid) to authenticated;
create or replace function public.admin_reject_payment(target_payment uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
 if auth.uid() is null or not private.is_admin_user(auth.uid()) then raise exception 'FORBIDDEN'; end if;
 update public.payments set status='failed'::public.payment_status_type,reviewed_by=auth.uid(),reviewed_at=now()
 where id=target_payment and status='pending'::public.payment_status_type;
 if not found then raise exception 'PAYMENT_NOT_PENDING'; end if;
end;
$$;
revoke all on function public.admin_reject_payment(uuid) from public;
grant execute on function public.admin_reject_payment(uuid) to authenticated;
grant select,insert on public.app_conversations to authenticated;
grant select,insert on public.app_messages to authenticated;

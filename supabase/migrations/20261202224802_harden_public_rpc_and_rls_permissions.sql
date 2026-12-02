-- Consolidate SELECT policies to avoid permissive-policy overlap.
drop policy if exists "payments own read" on public.payments;
drop policy if exists payments_admin_read on public.payments;
create policy payments_owner_or_admin_read on public.payments for select to authenticated
using(user_id=(select auth.uid()) or private.is_admin_user((select auth.uid())));
drop policy if exists profiles_admin_read on public.profiles;
drop policy if exists visible_profiles_readable on public.profiles;
create policy visible_profiles_readable on public.profiles for select to authenticated
using(user_id=(select auth.uid()) or private.is_admin_user((select auth.uid())) or
 (is_visible=true and (select private.is_active_account(user_id)) and not (select private.is_blocked_pair((select auth.uid()),user_id))));
drop policy if exists "users read own account" on public.users;
drop policy if exists users_admin_read on public.users;
create policy users_owner_or_admin_read on public.users for select to authenticated
using(id=(select auth.uid()) or private.is_admin_user((select auth.uid())));
drop policy if exists "reports reporter read" on public.reports;
drop policy if exists reports_admin_read on public.reports;
create policy reports_reporter_or_admin_read on public.reports for select to authenticated
using(reporter_id=(select auth.uid()) or private.is_admin_user((select auth.uid())));
drop policy if exists subscriptions_admin_read on public.subscriptions;
create policy subscriptions_owner_or_admin_read on public.subscriptions for select to authenticated
using(user_id=(select auth.uid()) or private.is_admin_user((select auth.uid())));
drop policy if exists subscriptions_admin_insert on public.subscriptions;
create policy subscriptions_admin_insert on public.subscriptions for insert to authenticated
with check(private.is_admin_user((select auth.uid())));
drop policy if exists payments_admin_update on public.payments;
create policy payments_admin_update on public.payments for update to authenticated
using(private.is_admin_user((select auth.uid()))) with check(private.is_admin_user((select auth.uid())));
create or replace function public.admin_confirm_payment(target_payment uuid)
returns void language plpgsql security invoker set search_path = ''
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
 values(p.user_id,plan_row.id,base_time,base_time+make_interval(days=>plan_row.duration_days),true)
 returning id into new_subscription;
 update public.payments set status='paid'::public.payment_status_type,subscription_id=new_subscription,reviewed_by=auth.uid(),reviewed_at=now()
 where id=target_payment;
end;
$$;
revoke all on function public.admin_confirm_payment(uuid) from public,anon;
grant execute on function public.admin_confirm_payment(uuid) to authenticated;
create or replace function public.admin_reject_payment(target_payment uuid)
returns void language plpgsql security invoker set search_path = ''
as $$
begin
 if auth.uid() is null or not private.is_admin_user(auth.uid()) then raise exception 'FORBIDDEN'; end if;
 update public.payments set status='failed'::public.payment_status_type,reviewed_by=auth.uid(),reviewed_at=now()
 where id=target_payment and status='pending'::public.payment_status_type;
 if not found then raise exception 'PAYMENT_NOT_PENDING'; end if;
end;
$$;
revoke all on function public.admin_reject_payment(uuid) from public,anon;
grant execute on function public.admin_reject_payment(uuid) to authenticated;
create or replace function public.app_conversation_is_unlocked(target_conversation uuid)
returns boolean language sql stable security invoker set search_path = ''
as $$
 select exists(select 1 from public.app_conversations c where c.id=target_conversation
 and (c.user_low=(select auth.uid()) or c.user_high=(select auth.uid()))
 and (select private.has_active_subscription(c.initiator_id)));
$$;
revoke all on function public.app_conversation_is_unlocked(uuid) from public,anon;
grant execute on function public.app_conversation_is_unlocked(uuid) to authenticated;
revoke all on function public.update_app_conversation_preview() from public,anon,authenticated;

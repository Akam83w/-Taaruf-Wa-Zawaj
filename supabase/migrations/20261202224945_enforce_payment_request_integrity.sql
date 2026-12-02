drop policy if exists payments_create_own_pending on public.payments;
create policy payments_create_own_pending on public.payments for insert to authenticated
with check(user_id=(select auth.uid()) and status='pending'::public.payment_status_type and subscription_id is null
 and plan_id is not null and method='qi_card' and payer_name is not null and char_length(trim(payer_name)) between 2 and 60
 and reference is not null and char_length(trim(reference)) between 3 and 60
 and (receipt_path is null or split_part(receipt_path,'/',1)=(select auth.uid())::text));
create or replace function private.enforce_payment_request_integrity()
returns trigger language plpgsql set search_path = ''
as $$
declare expected_amount integer;
begin
 if auth.uid() is not null and not private.is_admin_user(auth.uid()) then
  if new.user_id<>auth.uid() then raise exception 'PAYMENT_OWNER_MISMATCH'; end if;
  select price_iqd into expected_amount from public.subscription_plans where id=new.plan_id and is_active=true;
  if expected_amount is null then raise exception 'PLAN_NOT_AVAILABLE'; end if;
  new.amount_iqd:=expected_amount; new.method:='qi_card'; new.status:='pending'::public.payment_status_type;
  new.subscription_id:=null; new.reviewed_by:=null; new.reviewed_at:=null;
  if new.receipt_path is not null and split_part(new.receipt_path,'/',1)<>auth.uid()::text then raise exception 'INVALID_RECEIPT_PATH'; end if;
 end if;
 return new;
end;
$$;
drop trigger if exists enforce_payment_request_integrity on public.payments;
create trigger enforce_payment_request_integrity before insert on public.payments for each row execute function private.enforce_payment_request_integrity();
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
 if p.amount_iqd<>plan_row.price_iqd then raise exception 'PAYMENT_AMOUNT_MISMATCH'; end if;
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

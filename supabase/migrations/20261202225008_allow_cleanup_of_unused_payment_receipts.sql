drop policy if exists payment_receipts_owner_delete_unused on storage.objects;
create policy payment_receipts_owner_delete_unused on storage.objects for delete to authenticated
using(bucket_id='payment-receipts' and (storage.foldername(name))[1]=(select auth.uid())::text
 and not exists(select 1 from public.payments p where p.receipt_path=name and p.user_id=(select auth.uid())));

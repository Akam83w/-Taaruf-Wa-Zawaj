insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('payment-receipts','payment-receipts',false,5242880,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists payment_receipts_owner_upload on storage.objects;
create policy payment_receipts_owner_upload on storage.objects for insert to authenticated
with check(bucket_id='payment-receipts' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists payment_receipts_owner_or_admin_read on storage.objects;
create policy payment_receipts_owner_or_admin_read on storage.objects for select to authenticated
using(bucket_id='payment-receipts' and ((storage.foldername(name))[1]=(select auth.uid())::text or private.is_admin_user((select auth.uid()))));

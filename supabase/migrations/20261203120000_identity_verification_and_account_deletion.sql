-- Account deletion and private identity-verification workflow.
create table if not exists public.identity_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_type text not null check (document_type in ('national_id','passport','other')),
  front_path text not null,
  back_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists identity_verifications_user_created_idx
  on public.identity_verifications(user_id, created_at desc);
alter table public.identity_verifications enable row level security;
drop policy if exists "members read own identity verification" on public.identity_verifications;
create policy "members read own identity verification" on public.identity_verifications
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "members submit own identity verification" on public.identity_verifications;
create policy "members submit own identity verification" on public.identity_verifications
  for insert to authenticated with check (
    user_id = (select auth.uid()) and status = 'pending' and reviewed_by is null and reviewed_at is null
  );
drop policy if exists "admins read identity verifications" on public.identity_verifications;
create policy "admins read identity verifications" on public.identity_verifications
  for select to authenticated using (
    exists (select 1 from public.users u where u.id = (select auth.uid()) and u.role = 'admin' and u.status = 'active')
  );
drop policy if exists "admins review identity verifications" on public.identity_verifications;
create policy "admins review identity verifications" on public.identity_verifications
  for update to authenticated
  using (exists (select 1 from public.users u where u.id = (select auth.uid()) and u.role = 'admin' and u.status = 'active'))
  with check (exists (select 1 from public.users u where u.id = (select auth.uid()) and u.role = 'admin' and u.status = 'active'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('verification-documents', 'verification-documents', false, 10485760,
  array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "members upload own verification files" on storage.objects;
create policy "members upload own verification files" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'verification-documents' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
drop policy if exists "members read own verification files" on storage.objects;
create policy "members read own verification files" on storage.objects
  for select to authenticated using (
    bucket_id = 'verification-documents' and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or exists (select 1 from public.users u where u.id = (select auth.uid()) and u.role = 'admin' and u.status = 'active')
    )
  );

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'authentication_required';
  end if;
  delete from auth.users where id = current_user_id;
  if not found then
    raise exception 'account_not_found';
  end if;
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

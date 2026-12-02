-- After the owner signs up and verifies their email in the app,
-- replace the email below with the exact admin login email and run this in Supabase SQL Editor.
-- This is a one-time privileged action; never expose it through the public client.

update public.users
set role = 'admin'::public.user_role_type,
    status = 'active'::public.account_status_type
where lower(email) = lower('replace-with-admin-email@example.com')
  and email_verified = true;

-- Confirm exactly which account received admin access:
select id, email, role, status, email_verified
from public.users
where role = 'admin'::public.user_role_type;

create or replace function private.validate_adult_birth_date()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.birth_date is null
     or new.birth_date > (current_date - interval '18 years')::date
     or new.birth_date < (current_date - interval '71 years')::date then
    raise exception 'profile_age_must_be_between_18_and_70';
  end if;
  return new;
end;
$$;
drop trigger if exists enforce_adult_birth_date on public.profiles;
create trigger enforce_adult_birth_date
before insert or update of birth_date on public.profiles
for each row execute function private.validate_adult_birth_date();

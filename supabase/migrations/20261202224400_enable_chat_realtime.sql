do $$
begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='app_conversations') then
  alter publication supabase_realtime add table public.app_conversations;
 end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='app_messages') then
  alter publication supabase_realtime add table public.app_messages;
 end if;
end $$;

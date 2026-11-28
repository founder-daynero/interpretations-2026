-- Table privileges for the API roles. Supabase used to grant these automatically on new tables, but
-- newer projects can have that turned off, which makes every read fail with "permission denied".
-- Row level security (enabled on every table) still decides which rows each role can see or change.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

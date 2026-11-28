-- Table privileges for the API roles. Supabase used to grant these automatically on new tables, but
-- newer projects can have that turned off, which makes every read fail with "permission denied".
-- Least privilege: visitors before sign-in (anon) only read the public catalogue; signed-in users
-- (authenticated) get table access, and row level security (on for every table) decides which rows.
grant usage on schema public to anon, authenticated;

revoke all on all tables in schema public from anon;
grant select on public.clusters, public.buildings, public.gates, public.projects, public.project_clusters,
  public.events, public.media_zones, public.settings to anon;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Server functions: keep the write and report functions away from anon (re-applied here in case a
-- blanket "grant execute on all functions" was run by hand).
revoke all on function public.collect_badge(text), public.log_gate_scan(text),
  public.save_journey(text[], jsonb, jsonb), public.ensure_visitor(), public.project_report(date, date),
  public.gate_report(date, date) from public, anon;
grant execute on function public.collect_badge(text), public.log_gate_scan(text),
  public.save_journey(text[], jsonb, jsonb), public.ensure_visitor(), public.project_report(date, date),
  public.gate_report(date, date) to authenticated;
grant execute on function public.journey_exposure(date) to anon, authenticated;

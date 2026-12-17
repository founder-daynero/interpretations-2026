-- READ-ONLY. Paste into Supabase → SQL Editor and run. Changes nothing: it is one SELECT.
-- Dumps what the live database really has for the visitor, journey and footfall tables (and the staff
-- tables their policies depend on), so the lock-down SQL can be written against reality, not the repo.
-- Copy the single "live_schema" cell of the result and paste it back into the thread.
with
tbl(name) as (
  values ('journeys'), ('shares'), ('visitors'), ('gate_scans'), ('badge_scans'), ('badge_tags'),
         ('event_attendance'), ('postcards'), ('team_members'), ('push_subscriptions'), ('push_sent')
),
fn(name) as (
  values ('save_journey'), ('journey_exposure'), ('ensure_visitor'), ('log_gate_scan'), ('collect_badge'),
         ('my_postcard'), ('set_postcard'), ('is_admin'), ('current_email'), ('team_project'),
         ('project_report'), ('gate_report'), ('guard_team_project_update'), ('touch_event')
)
select jsonb_pretty(jsonb_build_object(
  'captured_at', now(),
  'postgres', current_setting('server_version'),

  -- Every public table, and whether row level security is on (and forced).
  'public_tables', (
    select jsonb_agg(jsonb_build_object('table', c.relname, 'rls', c.relrowsecurity, 'forced', c.relforcerowsecurity)
                     order by c.relname)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
  ),

  -- Columns of the tables above.
  'columns', (
    select jsonb_object_agg(t.name, (
      select jsonb_agg(jsonb_build_object('col', a.attname, 'type', format_type(a.atttypid, a.atttypmod),
                                          'not_null', a.attnotnull, 'default', pg_get_expr(d.adbin, d.adrelid))
                       order by a.attnum)
      from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
      where a.attrelid = to_regclass('public.' || t.name) and a.attnum > 0 and not a.attisdropped))
    from tbl t where to_regclass('public.' || t.name) is not null
  ),

  -- Constraints and indexes (unique "one active journey", check on picks, foreign keys).
  'constraints', (
    select jsonb_agg(jsonb_build_object('table', conrelid::regclass::text, 'name', conname,
                                        'def', pg_get_constraintdef(oid)) order by conrelid::regclass::text, conname)
    from pg_constraint
    where conrelid in (select to_regclass('public.' || name) from tbl)
  ),
  'indexes', (
    select jsonb_agg(jsonb_build_object('table', tablename, 'name', indexname, 'def', indexdef) order by tablename, indexname)
    from pg_indexes where schemaname = 'public' and tablename in (select name from tbl)
  ),

  -- Active row level security policies on those tables.
  'policies', (
    select jsonb_agg(jsonb_build_object('table', tablename, 'policy', policyname, 'cmd', cmd, 'roles', roles,
                                        'permissive', permissive, 'using', qual, 'check', with_check)
                     order by tablename, policyname)
    from pg_policies where schemaname = 'public' and tablename in (select name from tbl)
  ),

  -- Table privileges held by the API roles (RLS only filters rows the grant already allows).
  'table_grants', (
    select jsonb_agg(jsonb_build_object('table', table_name, 'role', grantee, 'privilege', privilege_type)
                     order by table_name, grantee, privilege_type)
    from information_schema.role_table_grants
    where table_schema = 'public' and table_name in (select name from tbl)
      and grantee in ('anon', 'authenticated', 'public', 'service_role')
  ),

  -- Triggers on those tables and on projects/events.
  'triggers', (
    select jsonb_agg(jsonb_build_object('table', tg.tgrelid::regclass::text, 'trigger', tg.tgname,
                                        'enabled', tg.tgenabled, 'def', pg_get_triggerdef(tg.oid))
                     order by tg.tgrelid::regclass::text, tg.tgname)
    from pg_trigger tg
    where not tg.tgisinternal
      and tg.tgrelid in (select to_regclass('public.' || name) from tbl
                         union select to_regclass('public.projects') union select to_regclass('public.events'))
  ),

  -- The app's database functions: signature, security definer, search_path, who may call them, and source.
  'functions', (
    select jsonb_agg(jsonb_build_object(
             'name', p.proname,
             'args', pg_get_function_identity_arguments(p.oid),
             'returns', pg_get_function_result(p.oid),
             'security_definer', p.prosecdef,
             'config', p.proconfig,
             'anon_can_execute', has_function_privilege('anon', p.oid, 'execute'),
             'authenticated_can_execute', has_function_privilege('authenticated', p.oid, 'execute'),
             'source', p.prosrc)
           order by p.proname, pg_get_function_identity_arguments(p.oid))
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (select name from fn)
  ),

  -- Which repo migrations the database has recorded (if the migrations table exists).
  'recorded_migrations', (
    case when to_regclass('supabase_migrations.schema_migrations') is null then null
    else (xpath('/row/v/text()', query_to_xml(
      'select string_agg(version::text, '','' order by version) as v from supabase_migrations.schema_migrations',
      false, true, '')))[1]::text end
  ),

  -- Row counts only (no visitor data), to size the change.
  'row_counts', (
    select jsonb_object_agg(c.relname, c.reltuples::bigint)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname in (select name from tbl) and c.relkind = 'r'
  )
)) as live_schema;

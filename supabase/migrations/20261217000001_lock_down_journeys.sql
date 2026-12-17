-- Lock down direct journey writes (audit finding M-3), written against the live schema dump of
-- 17 December 2026. Run once in Supabase → SQL Editor. Safe to run again. All or nothing: it is one
-- transaction, so if any statement fails nothing changes.
--
-- What the live database had:
--   * "journeys self" FOR ALL: a visitor could insert, edit or delete journey rows straight from the
--     browser, with any picks and any show date, which skews journey_exposure (footfall balancing).
--   * anon and authenticated held every table privilege (INSERT, UPDATE, DELETE, TRUNCATE, ...) on all
--     visitor and staff tables. Row level security still filtered rows, but TRUNCATE ignores RLS, and the
--     repo's grants migration (20261128000003) was never recorded as run.
--   * save_journey accepted the same project 35 times (journey_exposure counted it 35 times), had no size
--     limit on why/prefs, and inserted a new row on every call.
--   * save_journey, collect_badge, log_gate_scan, ensure_visitor, project_report and gate_report were
--     executable by anon (they failed or returned nothing for anon, but shouldn't be reachable).
--
-- The app never writes journeys directly: every write goes through save_journey()
-- (src/lib/visitor/sync.ts); `.from("journeys")` appears nowhere in src/.

begin;

-- ---------------------------------------------------------------- 1. journeys: read-only for clients

drop policy if exists "journeys self" on public.journeys;
drop policy if exists "journeys self read" on public.journeys;
create policy "journeys self read" on public.journeys for select to authenticated
  using (visitor_id = auth.uid());
-- "admin read journeys" is left as it is.

revoke insert, update, delete, truncate on public.journeys from anon, authenticated;
revoke all on public.journeys from anon;            -- anon never reads journeys (journey_exposure is a function)
grant select on public.journeys to authenticated;   -- own rows only, by the policy above

-- ---------------------------------------------------------------- 2. save_journey, hardened

create or replace function public.save_journey(p_picks text[], p_why jsonb, p_prefs jsonb)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := ensure_visitor();
  v_picks text[];
  v_why jsonb := coalesce(p_why, '{}'::jsonb);
  last_id uuid;
  last_at timestamptz;
  today date := (now() at time zone 'Asia/Kolkata')::date;
  jid uuid;
begin
  -- One visitor at a time: two quick saves can't both insert an active journey.
  perform 1 from visitors where id = uid for update;

  -- Each project once, in the order picked. Nulls dropped.
  select array_agg(x order by first_at) into v_picks
  from (select x, min(ord) as first_at from unnest(p_picks) with ordinality as u(x, ord)
        where x is not null group by x) d;
  if v_picks is null or cardinality(v_picks) = 0 then raise exception 'empty journey'; end if;
  if cardinality(v_picks) > 35 then raise exception 'too many projects in journey'; end if;
  if exists (select 1 from unnest(v_picks) x where x not in (select id from projects)) then
    raise exception 'unknown project in picks';
  end if;

  -- Size limits, so a loop can't store megabytes per call.
  if jsonb_typeof(v_why) <> 'object' or octet_length(v_why::text) > 16384 then
    raise exception 'journey notes too large';
  end if;
  if p_prefs is not null and (jsonb_typeof(p_prefs) <> 'object' or octet_length(p_prefs::text) > 16384) then
    raise exception 'preferences too large';
  end if;

  select id, created_at into last_id, last_at from journeys where visitor_id = uid and active;

  -- Saves within 10 seconds of the last one, or after 50 saves today, update the active journey in place
  -- instead of adding a row, so repeated calls can't pile up retired journeys.
  if last_id is not null and (
       last_at > now() - interval '10 seconds'
       or (select count(*) from journeys where visitor_id = uid and show_date = today) >= 50) then
    update journeys set picks = v_picks, why = v_why, show_date = today
      where id = last_id
      returning id into jid;
  else
    update journeys set active = false where visitor_id = uid and active;
    insert into journeys (visitor_id, picks, why) values (uid, v_picks, v_why) returning id into jid;
  end if;

  update visitors set prefs = coalesce(p_prefs, prefs) where id = uid;
  return jid;
end $$;

-- ---------------------------------------------------------------- 3. who may call the functions

revoke all on function public.save_journey(text[], jsonb, jsonb) from public, anon;
revoke all on function public.collect_badge(text) from public, anon;
revoke all on function public.log_gate_scan(text) from public, anon;
revoke all on function public.ensure_visitor() from public, anon;
revoke all on function public.project_report(date, date) from public, anon;
revoke all on function public.gate_report(date, date) from public, anon;
grant execute on function public.save_journey(text[], jsonb, jsonb), public.collect_badge(text),
  public.log_gate_scan(text), public.ensure_visitor(), public.project_report(date, date),
  public.gate_report(date, date) to authenticated;
-- The plan screen reads footfall before a visitor has a session, so this one stays open to anon.
grant execute on function public.journey_exposure(date) to anon, authenticated;

-- ---------------------------------------------------------------- 4. shares: insert and read own, capped

drop policy if exists "shares self" on public.shares;
drop policy if exists "shares self read" on public.shares;
drop policy if exists "shares self insert" on public.shares;
create policy "shares self read" on public.shares for select to authenticated using (visitor_id = auth.uid());
create policy "shares self insert" on public.shares for insert to authenticated with check (visitor_id = auth.uid());
revoke update, delete, truncate on public.shares from anon, authenticated;

-- At most 50 share records per visitor; extra ones are skipped quietly (the share itself still happens).
create or replace function public.cap_shares() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from shares where visitor_id = new.visitor_id) >= 50 then return null; end if;
  return new;
end $$;
revoke all on function public.cap_shares() from public, anon, authenticated;
drop trigger if exists shares_cap on public.shares;
create trigger shares_cap before insert on public.shares for each row execute function public.cap_shares();

-- ---------------------------------------------------------------- 5. table grants back in line with the repo

-- anon (before a visitor's session starts) only reads the public catalogue. Row level security already
-- returned nothing to anon from these tables; this removes the privileges too.
revoke all on public.visitors, public.gate_scans, public.journeys, public.badge_tags, public.badge_scans,
  public.event_attendance, public.shares, public.team_members from anon;
do $$ begin
  if to_regclass('public.push_subscriptions') is not null then
    execute 'revoke all on public.push_subscriptions from anon';
  end if;
end $$;
-- TRUNCATE skips row level security, and no client needs it (or TRIGGER and REFERENCES).
do $$
declare t text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' loop
    execute format('revoke truncate, trigger, references on public.%I from anon, authenticated', t);
  end loop;
end $$;

commit;

-- ---------------------------------------------------------------- after running: checks (read-only)
-- Every row should say true.
--
-- select 'journeys: no client writes' as check,
--        not (has_table_privilege('authenticated', 'public.journeys', 'insert')
--             or has_table_privilege('authenticated', 'public.journeys', 'update')
--             or has_table_privilege('authenticated', 'public.journeys', 'delete')
--             or has_table_privilege('anon', 'public.journeys', 'insert')) as ok
-- union all select 'journeys: visitors read own', has_table_privilege('authenticated', 'public.journeys', 'select')
-- union all select 'journeys: policies', (select array_agg(policyname order by policyname) from pg_policies
--            where schemaname = 'public' and tablename = 'journeys') = array['admin read journeys', 'journeys self read']::name[]
-- union all select 'save_journey: not anon', not has_function_privilege('anon', 'public.save_journey(text[], jsonb, jsonb)', 'execute')
-- union all select 'save_journey: visitors', has_function_privilege('authenticated', 'public.save_journey(text[], jsonb, jsonb)', 'execute')
-- union all select 'collect_badge: not anon', not has_function_privilege('anon', 'public.collect_badge(text)', 'execute')
-- union all select 'journey_exposure: anon ok', has_function_privilege('anon', 'public.journey_exposure(date)', 'execute')
-- union all select 'anon: no visitor tables', not has_table_privilege('anon', 'public.visitors', 'select')
-- union all select 'no truncate', not has_table_privilege('authenticated', 'public.badge_scans', 'truncate')
-- union all select 'save_journey dedupes', position('array_agg(x order by first_at)' in
--            (select prosrc from pg_proc where proname = 'save_journey')) > 0;

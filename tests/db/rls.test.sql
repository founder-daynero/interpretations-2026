-- Row level security and server function tests. Run with tests/db/run.sh.
\set ON_ERROR_STOP 1
\set QUIET 1
create or replace function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if not ok then raise exception 'FAIL: %', label; end if;
  raise notice 'ok - %', label;
end $$;
create or replace function pg_temp.as_user(uid text, email text default null) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'email', email)::text, false);
end $$;

-- Test fixtures (as the table owner).
update public.settings set data = data || '{"minMinutesGateToBadge": 0, "minSecondsBetweenBadges": 0}'::jsonb;
insert into public.team_members (email, role) values ('admin@example.com', 'admin');
insert into public.team_members (email, role, project_n) values ('team12@example.com', 'team', 12);

set role anon;
select pg_temp.check((select count(*) from public.projects) = 40, 'anon reads 40 projects (35 Interim, 3 Interlude, 2 Intersections)');
select pg_temp.check((select count(*) from public.clusters) = 7, 'anon reads 7 clusters');
select pg_temp.check(not has_table_privilege('badge_tags', 'select'), 'anon cannot read badge tokens');
select pg_temp.check(not has_table_privilege('team_members', 'select'), 'anon cannot read the team list');
select pg_temp.check(not has_function_privilege('public.collect_badge(text)', 'execute'), 'anon cannot collect badges');
reset role;

-- Visitor A
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select public.log_gate_scan('rooh');
select pg_temp.check((select count(*) from public.gate_scans) = 1, 'visitor sees own gate scan');
select pg_temp.check((select count(*) from public.badge_tags) = 0, 'visitor cannot read badge tokens');
select public.save_journey(array['p1','p2','p3','p4','p5','p6','p7'], '{}'::jsonb, '{"sound":"love"}'::jsonb);
reset role;
select set_config('test.token1', (select token from public.badge_tags where project_n = 1), false);
select set_config('test.token2', (select token from public.badge_tags where project_n = 2), false);
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.check((select status from public.collect_badge(current_setting('test.token1'))) = 'collected', 'badge collected');
select pg_temp.check((select status from public.collect_badge(current_setting('test.token1'))) = 'already', 'second tap says already');
select pg_temp.check((select status from public.collect_badge('nope')) = 'invalid', 'bad token is invalid');
select pg_temp.check((select count(*) from public.badge_scans) = 1, 'visitor sees own badge');

-- Visitor B cannot see A's data
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select public.ensure_visitor();
select pg_temp.check((select count(*) from public.badge_scans) = 0, 'other visitor sees no badges');
select pg_temp.check((select count(*) from public.journeys) = 0, 'other visitor sees no journeys');
select pg_temp.check((select count(*) from public.visitors) = 1, 'other visitor sees only self');
select pg_temp.check((select journeys from public.journey_exposure() where project_id = 'p1') = 1, 'exposure counts journeys');
do $$ begin
  insert into public.badge_scans (visitor_id, project_n) values ('00000000-0000-0000-0000-00000000000b', 3);
  raise exception 'FAIL: visitor inserted a badge directly';
exception when insufficient_privilege then raise notice 'ok - visitor cannot insert badges directly';
end $$;
update public.projects set room = 'hacked' where n = 1;
select pg_temp.check((select room from public.projects where n = 1) <> 'hacked', 'visitor cannot edit projects');
do $$ begin
  perform public.project_report(current_date, current_date);
  raise exception 'FAIL: visitor ran admin report';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'ok - visitor cannot run reports';
end $$;

-- Anti scan-and-leave timing
reset role;
update public.settings set data = data || '{"minSecondsBetweenBadges": 60}'::jsonb;
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.check((select status from public.collect_badge(current_setting('test.token2'))) = 'too_fast', 'badges too close together are refused');
reset role;
update public.settings set data = data || '{"minSecondsBetweenBadges": 0, "minMinutesGateToBadge": 5}'::jsonb;
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select public.log_gate_scan('rooh');
select pg_temp.check((select status from public.collect_badge(current_setting('test.token2'))) = 'too_soon_after_gate', 'badge right after gate is refused');

-- Class team for project 12
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1', 'team12@example.com');
update public.projects set room = 'RAQS 104', floor = 1 where n = 12;
select pg_temp.check((select room from public.projects where n = 12) = 'RAQS 104', 'team edits own room');
select pg_temp.check((select room_confirmed from public.projects where n = 12), 'team edit confirms the room');
update public.projects set room = 'stolen' where n = 13;
select pg_temp.check((select room from public.projects where n = 13) <> 'stolen', 'team cannot edit another project');
do $$ begin
  update public.projects set title = 'Renamed' where n = 12;
  raise exception 'FAIL: team renamed project';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'ok - team cannot rename project';
end $$;
insert into public.events (title, starts_at, duration_min, building_id, project_n)
  values ('Extra talk', '2026-12-18T12:00:00+05:30', 20, 'RAQS', 12);
select pg_temp.check((select count(*) from public.events where title = 'Extra talk') = 1, 'team adds own event');
do $$ begin
  insert into public.events (title, starts_at, duration_min, building_id, project_n)
    values ('Not mine', '2026-12-18T12:00:00+05:30', 20, 'RAQS', 13);
  raise exception 'FAIL: team added event for another project';
exception when insufficient_privilege then raise notice 'ok - team cannot add events for others';
end $$;

-- Postcards
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.check(public.my_postcard(array['p1', 'p4'], 'interim', array['climate']) ~ '^[0-9a-f]{24}$', 'visitor gets a postcard token');
select pg_temp.check(public.my_postcard(array['p1', 'p4', 'p9'], 'nowhere') = (select token from public.postcards), 'same token every time');
select pg_temp.check((select seen from public.postcards) = array['p1', 'p4', 'p9'], 'postcard keeps what the visitor saw');
select pg_temp.check((select exhibition from public.postcards) is null, 'unknown show is not saved');
do $$ begin
  update public.postcards set token = 'x';
  raise exception 'FAIL: visitor changed own postcard token';
exception when insufficient_privilege then raise notice 'ok - visitor cannot change a postcard';
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.check((select count(*) from public.postcards) = 0, 'visitor cannot read other postcards');
reset role;
set role anon;
select pg_temp.check(not has_function_privilege('public.my_postcard(text[], text, text[])', 'execute'), 'anon cannot make postcards');
reset role;
set role authenticated;

-- Admin
select pg_temp.as_user('00000000-0000-0000-0000-0000000000ad', 'admin@example.com');
update public.gates set confirmed = false where id = 'rang';
select pg_temp.check((select not confirmed from public.gates where id = 'rang'), 'admin edits a gate');
select pg_temp.check((select count(*) from public.badge_tags) = 40, 'admin reads badge tags');
select pg_temp.check((select badges from public.project_report('2000-01-01', '2100-01-01') where n = 1) = 1, 'admin report counts badges');
update public.settings set data = data || '{"metresPerUnit": 1.2}'::jsonb;
select pg_temp.check((select (data ->> 'metresPerUnit')::numeric from public.settings) = 1.2, 'admin edits settings');
reset role;

-- Journeys are written only through save_journey (audit finding M-3).
create or replace function pg_temp.fails(stmt text) returns boolean language plpgsql as $$
begin
  execute stmt;
  return false;
exception when others then
  return true;
end $$;
set role anon;
select pg_temp.check(not has_function_privilege('public.save_journey(text[], jsonb, jsonb)', 'execute'), 'anon cannot save journeys');
select pg_temp.check(has_function_privilege('public.journey_exposure(date)', 'execute'), 'anon can read footfall');
select pg_temp.check(not has_table_privilege('public.visitors', 'select'), 'anon has no access to visitors');
reset role;
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
select public.ensure_visitor();
select pg_temp.check(pg_temp.fails($q$insert into public.journeys (visitor_id, picks) values ('00000000-0000-0000-0000-0000000000e1', array['p9'])$q$),
  'visitor cannot insert a journey directly');
select public.save_journey(array['p9', 'p9', 'p10', 'p9', 'p11'], '{}'::jsonb, null);
select pg_temp.check((select picks from public.journeys where active) = array['p9', 'p10', 'p11'], 'duplicate picks are dropped, order kept');
select pg_temp.check((select journeys from public.journey_exposure() where project_id = 'p9') = 1, 'a repeated pick counts once');
select pg_temp.check(pg_temp.fails($q$update public.journeys set picks = array['p1'] where active$q$)
  or (select picks from public.journeys where active) = array['p9', 'p10', 'p11'], 'visitor cannot edit a journey directly');
select pg_temp.check(pg_temp.fails($q$delete from public.journeys$q$) or (select count(*) from public.journeys) = 1,
  'visitor cannot delete journeys');
select public.save_journey(array['p12'], '{}'::jsonb, null);
select pg_temp.check((select count(*) from public.journeys) = 1, 'a save straight after the last updates it in place');
select pg_temp.check((select picks from public.journeys where active) = array['p12'], 'the in-place save keeps the new picks');
select pg_temp.check(pg_temp.fails($q$select public.save_journey(array[]::text[], '{}'::jsonb, null)$q$), 'an empty journey is refused');
select pg_temp.check(pg_temp.fails($q$select public.save_journey(array['p1'], jsonb_build_object('x', repeat('a', 20000)), null)$q$),
  'oversized notes are refused');
select pg_temp.check(pg_temp.fails($q$select public.save_journey(array['nope'], '{}'::jsonb, null)$q$), 'unknown projects are refused');
reset role;
-- After the 10-second window a save retires the old journey and adds a new one.
update public.journeys set created_at = now() - interval '1 minute' where visitor_id = '00000000-0000-0000-0000-0000000000e1';
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
select public.save_journey(array['p13'], '{}'::jsonb, null);
select pg_temp.check((select count(*) from public.journeys) = 2 and (select count(*) from public.journeys where active) = 1,
  'a later save adds a journey and retires the old one');
insert into public.shares (visitor_id, project_n) select '00000000-0000-0000-0000-0000000000e1', 1 from generate_series(1, 60);
select pg_temp.check((select count(*) from public.shares) = 50, 'share records are capped at 50 per visitor');
select pg_temp.check(pg_temp.fails($q$delete from public.shares$q$) or (select count(*) from public.shares) = 50, 'visitor cannot delete shares');
reset role;

-- Help requests: a visitor asks, the crew sees a code, a second tap keeps the same code.
set role anon;
select pg_temp.check(not has_function_privilege('public.request_help(text, text)', 'execute'), 'anon cannot ask for help without a session');
select pg_temp.check(not has_table_privilege('public.help_requests', 'select'), 'anon cannot read help requests');
reset role;
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select set_config('test.help1', (select code from public.request_help('/map', 'interim')), false);
select pg_temp.check(current_setting('test.help1') ~ '^[0-9]{3}$', 'a help request gets a 3-digit code');
select pg_temp.check((select code from public.request_help('/projects', 'interim')) = current_setting('test.help1'),
  'a second tap keeps the same code');
select pg_temp.check(pg_temp.fails($q$select * from public.help_requests$q$), 'a visitor cannot read the help table');
select pg_temp.check(pg_temp.fails($q$select * from public.help_queue()$q$), 'a visitor cannot read the help queue');
select pg_temp.check((select not handled from public.my_help()), 'the visitor sees their request is still open');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select public.request_help('/live', 'interlude');
select pg_temp.check((select count(*) from public.my_help()) = 1, 'another visitor sees only their own request');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f9', 'team12@example.com');
select pg_temp.check((select count(*) from public.help_queue() where handled_at is null) = 2, 'the crew sees both open requests');
select pg_temp.check((select page from public.help_queue() where code = current_setting('test.help1')) = '/projects',
  'the crew sees the screen the visitor asked from');
select public.handle_help((select id from public.help_queue() where code = current_setting('test.help1')));
select pg_temp.check((select count(*) from public.help_queue() where handled_at is null) = 1, 'a handled request leaves the open list');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.check((select handled from public.my_help()), 'the visitor sees the crew picked it up');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select public.cancel_help();
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f9', 'team12@example.com');
select pg_temp.check((select count(*) from public.help_queue() where handled_at is null) = 0, 'a visitor can cancel their own request');
reset role;
-- The crew code unlocks the Help desk on a phone with no account.
insert into public.crew_access (id, code_hash) values (true, encode(sha256(convert_to('CREW-2026', 'UTF8')), 'hex'))
on conflict (id) do update set code_hash = excluded.code_hash;
set role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select public.request_help('/map', 'interim');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
select pg_temp.check(pg_temp.fails($q$select * from public.help_queue()$q$), 'a phone without the crew code cannot read the queue');
select pg_temp.check(not public.crew_unlock('wrong'), 'a wrong crew code is refused');
select pg_temp.check(public.crew_unlock(' crew-2026 '), 'the crew code unlocks, whatever the case and spaces');
select pg_temp.check((select count(*) from public.help_queue() where handled_at is null) = 1, 'an unlocked crew phone sees the queue');
select public.handle_help((select id from public.help_queue() where handled_at is null));
select pg_temp.check((select handled_by from public.help_queue() order by handled_at desc limit 1) = 'crew', 'a crew phone can mark a request handled');
select pg_temp.check(not has_table_privilege('public.crew_access', 'select'), 'nobody can read the crew code hash');
select public.crew_lock();
select pg_temp.check(pg_temp.fails($q$select * from public.help_queue()$q$), 'signing out locks the queue again');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c3');
select public.crew_unlock('a'), public.crew_unlock('b'), public.crew_unlock('c'), public.crew_unlock('d'), public.crew_unlock('e');
select pg_temp.check(pg_temp.fails($q$select public.crew_unlock('CREW-2026')$q$), 'five wrong tries lock a phone out');
reset role;
\echo 'all database tests passed'

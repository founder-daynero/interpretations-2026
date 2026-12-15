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
select pg_temp.check((select count(*) from public.projects) = 38, 'anon reads 38 projects (35 Interim, 3 Interlude)');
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
select pg_temp.check(public.set_postcard(' Visitor@Example.com ') = 'visitor@example.com', 'visitor saves a postcard email');
select pg_temp.check((select count(*) from public.postcards) = 1, 'visitor reads own postcard');
do $$ begin
  update public.postcards set sent_at = now();
  raise exception 'FAIL: visitor marked own postcard sent';
exception when insufficient_privilege then raise notice 'ok - visitor cannot mark a postcard sent';
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b', 'google.user@example.com');
select pg_temp.check(public.set_postcard() = 'google.user@example.com', 'signed-in email used when none typed');
select pg_temp.check((select count(*) from public.postcards) = 1, 'visitor cannot read other postcards');
select pg_temp.check(public.set_postcard('') is null, 'visitor opts out');
select pg_temp.check((select count(*) from public.postcards) = 0, 'opting out removes the postcard');
do $$ begin
  perform public.set_postcard('not-an-email');
  raise exception 'FAIL: invalid email accepted';
exception when check_violation then raise notice 'ok - invalid postcard email rejected';
end $$;
reset role;
set role anon;
select pg_temp.check(not has_function_privilege('public.set_postcard(text)', 'execute'), 'anon cannot save postcards');
reset role;
set role service_role;
update public.postcards set sent_at = now(), send_error = null;
select pg_temp.check((select count(*) from public.postcards where sent_at is not null) = 1, 'sender marks postcards sent');
reset role;
set role authenticated;

-- Admin
select pg_temp.as_user('00000000-0000-0000-0000-0000000000ad', 'admin@example.com');
update public.gates set confirmed = false where id = 'rang';
select pg_temp.check((select not confirmed from public.gates where id = 'rang'), 'admin edits a gate');
select pg_temp.check((select count(*) from public.badge_tags) = 38, 'admin reads badge tags');
select pg_temp.check((select badges from public.project_report('2000-01-01', '2100-01-01') where n = 1) = 1, 'admin report counts badges');
update public.settings set data = data || '{"metresPerUnit": 1.2}'::jsonb;
select pg_temp.check((select (data ->> 'metresPerUnit')::numeric from public.settings) = 1.2, 'admin edits settings');
reset role;
\echo 'all database tests passed'

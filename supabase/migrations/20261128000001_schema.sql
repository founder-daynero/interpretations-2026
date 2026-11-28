-- Interpretations 2026: schema, row level security and server functions.
--
-- Roles:
--   anon           visitors before their anonymous session starts (read the catalogue only)
--   authenticated  visitors (Supabase anonymous sign-in, optionally upgraded to Google or email)
--                  and team members (email sign-in, listed in team_members)
-- Visitors only ever see their own rows. Badge tag tokens are never readable by clients.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- catalogue

create table public.clusters (
  id text primary key,
  name text not null,
  official text not null,
  blurb text not null default '',
  color text not null,
  sort int not null default 0
);

create table public.buildings (
  id text primary key,
  name text not null,
  x double precision not null,
  z double precision not null,
  w double precision not null,
  d double precision not null,
  rotation double precision not null default 0,
  height double precision not null default 7,
  upper_floors int not null default 0 check (upper_floors >= 0),
  has_lift boolean not null default false
);

create table public.gates (
  id text primary key,
  name text not null,
  path jsonb not null,                 -- [{x, z}, ...], path[0] is the gate
  confirmed boolean not null default false,
  active boolean not null default true
);

create table public.projects (
  n int primary key check (n > 0),
  id text generated always as ('p' || n) stored unique,
  title text not null,
  full_title text not null,
  one_liner text not null default '',
  building_id text not null references public.buildings (id) on update cascade,
  room text not null default '',
  floor int not null default 0 check (floor >= 0),
  room_confirmed boolean not null default false,
  step_free boolean not null default true,
  mascot_url text,
  poster_url text,
  updated_at timestamptz not null default now()
);

create table public.project_clusters (
  project_n int not null references public.projects (n) on delete cascade,
  cluster_id text not null references public.clusters (id) on delete cascade,
  primary key (project_n, cluster_id)
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  starts_at timestamptz not null,
  duration_min int not null check (duration_min > 0 and duration_min <= 480),
  building_id text not null references public.buildings (id) on update cascade,
  room text not null default '',
  clusters text[] not null default '{}',
  project_n int references public.projects (n) on delete set null,
  cancelled boolean not null default false,
  updated_by uuid,
  updated_at timestamptz not null default now()
);
create index events_starts_at_idx on public.events (starts_at);

create table public.media_zones (
  id text primary key,
  name text not null,
  building_id text not null references public.buildings (id) on update cascade,
  why text not null default '',
  pano_url text,
  pano_kind text check (pano_kind in ('image', 'video')),
  splat_url text
);

-- One row of tunable settings (see Settings in src/lib/domain/types.ts).
create table public.settings (
  id boolean primary key default true check (id),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- team

create table public.team_members (
  email text primary key check (email = lower(email)),
  role text not null check (role in ('admin', 'team')),
  project_n int references public.projects (n) on delete set null,
  display_name text,
  created_at timestamptz not null default now()
);

create or replace function public.current_email() returns text
language sql stable as $$
  select lower(nullif(auth.jwt() ->> 'email', ''))
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where email = current_email() and role = 'admin')
$$;

create or replace function public.team_project() returns int
language sql stable security definer set search_path = public as $$
  select project_n from team_members where email = current_email() and role = 'team'
$$;

-- ---------------------------------------------------------------- visitors

create table public.visitors (
  id uuid primary key default auth.uid(),
  created_at timestamptz not null default now(),
  entry_gate text references public.gates (id) on delete set null,
  prefs jsonb not null default '{}'::jsonb,
  shared boolean not null default false
);

create table public.gate_scans (
  id bigint generated always as identity primary key,
  visitor_id uuid not null references public.visitors (id) on delete cascade,
  gate_id text not null references public.gates (id) on delete cascade,
  scanned_at timestamptz not null default now()
);
create index gate_scans_visitor_idx on public.gate_scans (visitor_id, scanned_at desc);

create table public.journeys (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null references public.visitors (id) on delete cascade,
  created_at timestamptz not null default now(),
  show_date date not null default (now() at time zone 'Asia/Kolkata')::date,
  picks text[] not null check (cardinality(picks) between 1 and 35),
  why jsonb not null default '{}'::jsonb,
  active boolean not null default true
);
create index journeys_date_idx on public.journeys (show_date) where active;
create unique index journeys_one_active_idx on public.journeys (visitor_id) where active;

create table public.badge_tags (
  id uuid primary key default gen_random_uuid(),
  project_n int not null references public.projects (n) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(8), 'hex'),
  label text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.badge_scans (
  visitor_id uuid not null references public.visitors (id) on delete cascade,
  project_n int not null references public.projects (n) on delete cascade,
  tag_id uuid references public.badge_tags (id) on delete set null,
  scanned_at timestamptz not null default now(),
  primary key (visitor_id, project_n)
);

create table public.event_attendance (
  visitor_id uuid not null references public.visitors (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  remind boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (visitor_id, event_id)
);

create table public.push_subscriptions (
  endpoint text primary key,
  visitor_id uuid not null references public.visitors (id) on delete cascade,
  keys jsonb not null,
  created_at timestamptz not null default now()
);

create table public.shares (
  id bigint generated always as identity primary key,
  visitor_id uuid not null references public.visitors (id) on delete cascade,
  project_n int references public.projects (n) on delete cascade,
  channel text not null default 'share-sheet',
  shared_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- row level security

alter table public.clusters enable row level security;
alter table public.buildings enable row level security;
alter table public.gates enable row level security;
alter table public.projects enable row level security;
alter table public.project_clusters enable row level security;
alter table public.events enable row level security;
alter table public.media_zones enable row level security;
alter table public.settings enable row level security;
alter table public.team_members enable row level security;
alter table public.visitors enable row level security;
alter table public.gate_scans enable row level security;
alter table public.journeys enable row level security;
alter table public.badge_tags enable row level security;
alter table public.badge_scans enable row level security;
alter table public.event_attendance enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.shares enable row level security;

-- Catalogue: everyone reads; admins write.
do $$
declare t text;
begin
  foreach t in array array['clusters','buildings','gates','projects','project_clusters','events','media_zones','settings'] loop
    execute format('create policy "%1$s readable" on public.%1$I for select to anon, authenticated using (true)', t);
    execute format('create policy "%1$s admin write" on public.%1$I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Class teams edit their own project's room details and their own events.
create policy "projects team update" on public.projects for update to authenticated
  using (n = public.team_project()) with check (n = public.team_project());
create policy "events team insert" on public.events for insert to authenticated
  with check (project_n is not null and project_n = public.team_project());
create policy "events team update" on public.events for update to authenticated
  using (project_n = public.team_project()) with check (project_n = public.team_project());

-- A team may only change where its project is and how it is described, not its title or number.
create or replace function public.guard_team_project_update() returns trigger
language plpgsql as $$
begin
  if public.is_admin() or auth.uid() is null then
    new.updated_at := now();
    return new;
  end if;
  if new.n <> old.n or new.title <> old.title or new.full_title <> old.full_title
     or new.mascot_url is distinct from old.mascot_url or new.poster_url is distinct from old.poster_url then
    raise exception 'Teams can only change building, room, floor, step-free access and the one-liner';
  end if;
  new.room_confirmed := true;
  new.updated_at := now();
  return new;
end $$;
create trigger projects_team_guard before update on public.projects
  for each row execute function public.guard_team_project_update();

create or replace function public.touch_event() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
create trigger events_touch before insert or update on public.events
  for each row execute function public.touch_event();

-- Team list: admins manage it; members can see their own row.
create policy "team self read" on public.team_members for select to authenticated
  using (email = public.current_email() or public.is_admin());
create policy "team admin write" on public.team_members for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Visitors: own rows only.
create policy "visitor self" on public.visitors for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "gate scans self read" on public.gate_scans for select to authenticated using (visitor_id = auth.uid());
create policy "journeys self" on public.journeys for all to authenticated
  using (visitor_id = auth.uid()) with check (visitor_id = auth.uid());
create policy "badge scans self read" on public.badge_scans for select to authenticated using (visitor_id = auth.uid());
create policy "attendance self" on public.event_attendance for all to authenticated
  using (visitor_id = auth.uid()) with check (visitor_id = auth.uid());
create policy "push self" on public.push_subscriptions for all to authenticated
  using (visitor_id = auth.uid()) with check (visitor_id = auth.uid());
create policy "shares self" on public.shares for all to authenticated
  using (visitor_id = auth.uid()) with check (visitor_id = auth.uid());
-- badge_tags: no client policies (only admins via the function below, and the service role).
create policy "badge tags admin" on public.badge_tags for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- Admins can read every visitor table for reports.
create policy "admin read gate scans" on public.gate_scans for select to authenticated using (public.is_admin());
create policy "admin read journeys" on public.journeys for select to authenticated using (public.is_admin());
create policy "admin read badge scans" on public.badge_scans for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------- functions called by the app

create or replace function public.ensure_visitor() returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  insert into visitors (id) values (uid) on conflict (id) do nothing;
  return uid;
end $$;

-- Gate QR / NFC: log the scan with the server's time.
create or replace function public.log_gate_scan(p_gate text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := ensure_visitor();
begin
  if not exists (select 1 from gates where id = p_gate and active) then
    raise exception 'unknown gate %', p_gate;
  end if;
  -- Ignore repeat taps on the same gate within a minute.
  if exists (select 1 from gate_scans where visitor_id = uid and gate_id = p_gate
             and scanned_at > now() - interval '1 minute') then
    return;
  end if;
  insert into gate_scans (visitor_id, gate_id) values (uid, p_gate);
  update visitors set entry_gate = coalesce(entry_gate, p_gate) where id = uid;
end $$;

-- Badge tag tap. Returns a status the app shows to the visitor:
--   collected | already | too_soon_after_gate | too_fast | invalid
create or replace function public.collect_badge(p_token text)
returns table (status text, project_n int, wait_seconds int)
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := ensure_visitor();
  tag badge_tags%rowtype;
  cfg jsonb := (select data from settings where id);
  min_gate int := coalesce((cfg ->> 'minMinutesGateToBadge')::int, 0);
  min_gap int := coalesce((cfg ->> 'minSecondsBetweenBadges')::int, 0);
  last_gate timestamptz;
  last_badge timestamptz;
  first_badge_today boolean;
begin
  select * into tag from badge_tags where token = p_token and active;
  if not found then
    return query select 'invalid'::text, null::int, 0;
    return;
  end if;
  if exists (select 1 from badge_scans b where b.visitor_id = uid and b.project_n = tag.project_n) then
    return query select 'already'::text, tag.project_n, 0;
    return;
  end if;
  select max(scanned_at) into last_badge from badge_scans b where b.visitor_id = uid;
  if last_badge is not null and last_badge > now() - make_interval(secs => min_gap) then
    return query select 'too_fast'::text, tag.project_n,
      ceil(extract(epoch from last_badge + make_interval(secs => min_gap) - now()))::int;
    return;
  end if;
  select max(scanned_at) into last_gate from gate_scans g where g.visitor_id = uid;
  first_badge_today := last_badge is null or last_badge < last_gate;
  if first_badge_today and last_gate is not null and last_gate > now() - make_interval(mins => min_gate) then
    return query select 'too_soon_after_gate'::text, tag.project_n,
      ceil(extract(epoch from last_gate + make_interval(mins => min_gate) - now()))::int;
    return;
  end if;
  insert into badge_scans (visitor_id, project_n, tag_id) values (uid, tag.project_n, tag.id);
  return query select 'collected'::text, tag.project_n, 0;
end $$;

-- Footfall balance input: how many active journeys hold each project on a show date. No visitor data leaves.
create or replace function public.journey_exposure(p_date date default (now() at time zone 'Asia/Kolkata')::date)
returns table (project_id text, journeys bigint)
language sql stable security definer set search_path = public as $$
  select pick, count(*) from journeys, unnest(picks) as pick
  where show_date = p_date and active
  group by pick
$$;

-- Save a new journey, retiring the visitor's previous one.
create or replace function public.save_journey(p_picks text[], p_why jsonb, p_prefs jsonb)
returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := ensure_visitor(); jid uuid;
begin
  if exists (select 1 from unnest(p_picks) x where x not in (select id from projects)) then
    raise exception 'unknown project in picks';
  end if;
  update journeys set active = false where visitor_id = uid and active;
  insert into journeys (visitor_id, picks, why) values (uid, p_picks, coalesce(p_why, '{}'::jsonb)) returning id into jid;
  update visitors set prefs = coalesce(p_prefs, prefs) where id = uid;
  return jid;
end $$;

-- Organiser report: per project counts for a date range. Admins only.
create or replace function public.project_report(p_from date, p_to date)
returns table (n int, title text, journeys bigint, badges bigint, shares bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'admins only'; end if;
  return query
  select p.n, p.title,
    (select count(*) from journeys j where j.active and j.show_date between p_from and p_to and p.id = any (j.picks)),
    (select count(*) from badge_scans b where b.project_n = p.n
       and (b.scanned_at at time zone 'Asia/Kolkata')::date between p_from and p_to),
    (select count(*) from shares s where s.project_n = p.n
       and (s.shared_at at time zone 'Asia/Kolkata')::date between p_from and p_to)
  from projects p order by p.n;
end $$;

create or replace function public.gate_report(p_from date, p_to date)
returns table (gate_id text, scans bigint, visitors bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'admins only'; end if;
  return query
  select g.gate_id, count(*), count(distinct g.visitor_id) from gate_scans g
  where (g.scanned_at at time zone 'Asia/Kolkata')::date between p_from and p_to
  group by g.gate_id order by g.gate_id;
end $$;

revoke all on function public.collect_badge(text) from public, anon;
revoke all on function public.log_gate_scan(text) from public, anon;
revoke all on function public.save_journey(text[], jsonb, jsonb) from public, anon;
revoke all on function public.ensure_visitor() from public, anon;
revoke all on function public.project_report(date, date) from public, anon;
revoke all on function public.gate_report(date, date) from public, anon;
grant execute on function public.collect_badge(text), public.log_gate_scan(text), public.save_journey(text[], jsonb, jsonb),
  public.ensure_visitor(), public.project_report(date, date), public.gate_report(date, date) to authenticated;
grant execute on function public.journey_exposure(date) to anon, authenticated;

-- Live updates for the visitor app and the admin.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.events, public.projects, public.gates, public.settings;
  end if;
end $$;

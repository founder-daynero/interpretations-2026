-- Help requests: a visitor taps Help, the crew's Help desk screen (/admin/help) rings, and the visitor's
-- phone shows a big 3-digit code and colour so the crew can find them in a crowd at the Rooh reception.
-- Run once in Supabase → SQL Editor. Safe to run again. One transaction: all or nothing.
--
-- The crew sign in at /crew with a shared crew code (no accounts): the code unlocks the Help desk on
-- that phone until the end of the show. Team members signed in to /admin can use it too.
--
-- Visitors never read or write the table directly. They go through request_help() and cancel_help(),
-- which only touch their own request. The team (anyone in team_members) reads the open requests and marks
-- them handled through help_queue() and handle_help().

begin;

create table if not exists public.help_requests (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null references public.visitors (id) on delete cascade,
  -- Shown big on the visitor's phone and on the crew's screen: three digits and a colour.
  code text not null check (code ~ '^[0-9]{3}$'),
  colour text not null check (colour in ('pink', 'green', 'purple', 'yellow', 'blue')),
  -- The name on the visitor's Google or email sign-in, if they signed in. Most visitors won't have one.
  name text check (char_length(name) <= 80),
  exhibition text check (exhibition in ('interim', 'intersections', 'interlude')),
  -- The screen they asked from, such as /map or /projects/12.
  page text not null default '' check (char_length(page) <= 200),
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by text
);
create index if not exists help_requests_open_idx on public.help_requests (created_at) where handled_at is null;

alter table public.help_requests enable row level security;
revoke all on public.help_requests from anon, authenticated;

create or replace function public.is_team() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where email = current_email())
$$;

-- The visitor's request: their open one if they already asked in the last 30 minutes (same code, so a
-- second tap doesn't make a second alert), otherwise a new one with a code no open request is using.
create or replace function public.request_help(p_page text default '', p_exhibition text default null)
returns table (code text, colour text, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := ensure_visitor();
  r help_requests;
  v_code text;
  v_colour text;
  v_name text := left(nullif(trim(coalesce(
    auth.jwt() -> 'user_metadata' ->> 'full_name', auth.jwt() -> 'user_metadata' ->> 'name', '')), ''), 80);
  tries int := 0;
begin
  perform 1 from visitors where id = uid for update;

  select * into r from help_requests h
  where h.visitor_id = uid and h.handled_at is null and h.created_at > now() - interval '30 minutes'
  order by h.created_at desc limit 1;
  if found then
    update help_requests set page = left(coalesce(p_page, ''), 200) where id = r.id;
    return query select r.code, r.colour, r.created_at;
    return;
  end if;

  if (select count(*) from help_requests h
      where h.visitor_id = uid and h.created_at > now() - interval '1 day') >= 10 then
    raise exception 'too many help requests today';
  end if;

  loop
    v_code := lpad((100 + floor(random() * 900))::int::text, 3, '0');
    exit when not exists (select 1 from help_requests h
                          where h.code = v_code and h.created_at > now() - interval '12 hours');
    tries := tries + 1;
    exit when tries > 50;
  end loop;
  v_colour := (array['pink', 'green', 'purple', 'yellow', 'blue'])[1 + floor(random() * 5)::int];

  insert into help_requests (visitor_id, code, colour, name, exhibition, page)
  values (uid, v_code, v_colour, v_name,
          case when p_exhibition in ('interim', 'intersections', 'interlude') then p_exhibition end,
          left(coalesce(p_page, ''), 200))
  returning * into r;
  return query select r.code, r.colour, r.created_at;
end $$;

-- "I don't need help any more": closes the visitor's own open request.
create or replace function public.cancel_help() returns void
language plpgsql security definer set search_path = public as $$
begin
  update help_requests set handled_at = now(), handled_by = 'visitor (cancelled)'
  where visitor_id = auth.uid() and handled_at is null;
end $$;

-- Whether a crew member has picked up the visitor's latest request.
create or replace function public.my_help() returns table (code text, handled boolean)
language sql stable security definer set search_path = public as $$
  select h.code, h.handled_at is not null from help_requests h
  where h.visitor_id = auth.uid() and h.created_at > now() - interval '30 minutes'
  order by h.created_at desc limit 1
$$;

-- ---------------------------------------------------------------- crew code

-- The crew code, stored only as its SHA-256. Set or change it in the SQL editor:
--   insert into public.crew_access (id, code_hash) values (true, encode(sha256(convert_to('THE-CODE', 'UTF8')), 'hex'))
--   on conflict (id) do update set code_hash = excluded.code_hash;
-- Changing it signs every crew phone out.
create table if not exists public.crew_access (
  id boolean primary key default true check (id),
  code_hash text not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.crew_sessions (
  visitor_id uuid primary key references public.visitors (id) on delete cascade,
  code_hash text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create table if not exists public.crew_attempts (
  id bigint generated always as identity primary key,
  visitor_id uuid not null,
  at timestamptz not null default now()
);
alter table public.crew_access enable row level security;
alter table public.crew_sessions enable row level security;
alter table public.crew_attempts enable row level security;
revoke all on public.crew_access, public.crew_sessions, public.crew_attempts from anon, authenticated;

-- A crew phone: unlocked with the current code, not expired.
create or replace function public.is_crew() returns boolean
language sql stable security definer set search_path = public as $$
  select is_team() or exists (
    select 1 from crew_sessions s join crew_access a on a.code_hash = s.code_hash
    where s.visitor_id = auth.uid() and s.expires_at > now())
$$;

-- Unlocks this phone's session for the Help desk. Five wrong tries in 15 minutes locks it out for a while.
create or replace function public.crew_unlock(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := ensure_visitor();
  v_hash text := encode(sha256(convert_to(upper(trim(coalesce(p_code, ''))), 'UTF8')), 'hex');
  v_real text;
begin
  if (select count(*) from crew_attempts where visitor_id = uid and at > now() - interval '15 minutes') >= 5 then
    raise exception 'too many tries, wait 15 minutes';
  end if;
  select code_hash into v_real from crew_access where id;
  if v_real is null or v_real <> v_hash then
    insert into crew_attempts (visitor_id) values (uid);
    return false;
  end if;
  insert into crew_sessions (visitor_id, code_hash, expires_at)
  values (uid, v_hash, timestamptz '2026-12-20 00:00+05:30')
  on conflict (visitor_id) do update set code_hash = excluded.code_hash, created_at = now(), expires_at = excluded.expires_at;
  return true;
end $$;

create or replace function public.crew_lock() returns void
language sql security definer set search_path = public as $$
  delete from crew_sessions where visitor_id = auth.uid()
$$;

-- ---------------------------------------------------------------- the crew's side

-- The crew's queue: open requests, oldest first, and the last hour's handled ones.
create or replace function public.help_queue()
returns table (id uuid, code text, colour text, name text, exhibition text, page text,
               created_at timestamptz, handled_at timestamptz, handled_by text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_crew() then raise exception 'crew only'; end if;
  return query
    select h.id, h.code, h.colour, h.name, h.exhibition, h.page, h.created_at, h.handled_at, h.handled_by
    from help_requests h
    where h.handled_at is null or h.handled_at > now() - interval '1 hour'
    order by h.handled_at is not null, h.created_at
    limit 100;
end $$;

create or replace function public.handle_help(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_crew() then raise exception 'crew only'; end if;
  update help_requests set handled_at = now(), handled_by = coalesce(current_email(), 'crew')
  where id = p_id and handled_at is null;
end $$;

revoke all on function public.is_team(), public.is_crew(), public.request_help(text, text), public.cancel_help(),
  public.my_help(), public.help_queue(), public.handle_help(uuid), public.crew_unlock(text), public.crew_lock()
  from public, anon;
grant execute on function public.is_crew(), public.request_help(text, text), public.cancel_help(), public.my_help(),
  public.help_queue(), public.handle_help(uuid), public.crew_unlock(text), public.crew_lock() to authenticated;

commit;

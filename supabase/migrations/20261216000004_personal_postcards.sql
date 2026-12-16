-- Personal postcards. A visitor's postcard shows only the projects they actually saw: the ones they
-- marked as done, plus every badge they collected by scanning a mascot QR code or tapping an NFC tag.
-- Marking a project as done lives on the phone, so the postcard button sends that list along with the
-- show the visitor came for and the journeys they love. The server adds the badge scans it already has.
--
-- Safe to run on any database, whether or not the earlier postcard migrations ran: it creates what is
-- missing and leaves the rest.

create table if not exists public.postcards (
  visitor_id uuid primary key references public.visitors (id) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(12), 'hex')
);

-- Left over from the emailed postcards, if they were ever set up.
drop function if exists public.set_postcard(text);
drop function if exists public.my_postcard();
drop index if exists public.postcards_unsent_idx;
alter table public.postcards drop column if exists email;
alter table public.postcards drop column if exists sent_at;
alter table public.postcards drop column if exists send_error;
do $$ begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'postcards' and column_name = 'consented_at') then
    alter table public.postcards rename column consented_at to created_at;
  end if;
end $$;

alter table public.postcards add column if not exists created_at timestamptz not null default now();
alter table public.postcards add column if not exists updated_at timestamptz not null default now();
-- Project ids the visitor marked as done or collected, in the order they saw them.
alter table public.postcards add column if not exists seen text[] not null default '{}';
alter table public.postcards add column if not exists exhibition text;
-- Journey (cluster) ids the visitor said they love or like.
alter table public.postcards add column if not exists interests text[] not null default '{}';
-- First name from a Google or Apple sign-in, to sign the postcard. Null for guests.
alter table public.postcards add column if not exists name text;

alter table public.postcards enable row level security;
drop policy if exists "postcard self read" on public.postcards;
drop policy if exists "admin read postcards" on public.postcards;
create policy "postcard self read" on public.postcards for select to authenticated using (visitor_id = auth.uid());
create policy "admin read postcards" on public.postcards for select to authenticated using (public.is_admin());

revoke all on public.postcards from public, anon, authenticated;
grant select on public.postcards to authenticated;

-- Saves what the visitor has seen and returns the token of their postcard page, made on first use.
create or replace function public.my_postcard(
  p_seen text[] default '{}',
  p_exhibition text default null,
  p_interests text[] default '{}'
) returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := public.ensure_visitor();
  v_seen text[] := (coalesce(p_seen, '{}'))[1:300];
  v_interests text[] := (coalesce(p_interests, '{}'))[1:20];
  ex text := case when p_exhibition in ('interim', 'intersections', 'interlude') then p_exhibition end;
  who text := nullif(split_part(trim(coalesce(
    auth.jwt() -> 'user_metadata' ->> 'full_name',
    auth.jwt() -> 'user_metadata' ->> 'name', '')), ' ', 1), '');
  t text;
begin
  insert into postcards (visitor_id, seen, exhibition, interests, name)
  values (uid, v_seen, ex, v_interests, left(who, 40))
  on conflict (visitor_id) do update
    set seen = excluded.seen, exhibition = excluded.exhibition, interests = excluded.interests,
        name = coalesce(excluded.name, postcards.name), updated_at = now()
  returning token into t;
  return t;
end $$;

revoke all on function public.my_postcard(text[], text, text[]) from public, anon;
grant execute on function public.my_postcard(text[], text, text[]) to authenticated;

-- The postcard page is built on the server with the service role key.
grant usage on schema public to service_role;
grant select on all tables in schema public to service_role;

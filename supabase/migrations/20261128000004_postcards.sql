-- Journey postcards: visitors who sign in with email or Google get a postcard of their journey and
-- badge sash by email after the show. Only the visitor's own row is readable; writes go through
-- set_postcard(), and the sender (server, service role) marks rows as sent.
create table public.postcards (
  visitor_id uuid primary key references public.visitors (id) on delete cascade,
  email text not null check (length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  token text not null unique default encode(extensions.gen_random_bytes(12), 'hex'),
  consented_at timestamptz not null default now(),
  sent_at timestamptz,
  send_error text
);
create index postcards_unsent_idx on public.postcards (consented_at) where sent_at is null;

alter table public.postcards enable row level security;
create policy "postcard self read" on public.postcards for select to authenticated using (visitor_id = auth.uid());
create policy "admin read postcards" on public.postcards for select to authenticated using (public.is_admin());

revoke all on public.postcards from public, anon, authenticated;
grant select on public.postcards to authenticated;

-- Save (or with '' remove) the postcard address. With null, uses the signed-in account's email
-- (Google). Returns the saved address, or null when there is none.
create or replace function public.set_postcard(p_email text default null) returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := public.ensure_visitor();
  e text := lower(trim(coalesce(p_email, auth.jwt() ->> 'email', '')));
begin
  if e = '' then
    delete from postcards where visitor_id = uid;
    return null;
  end if;
  insert into postcards (visitor_id, email) values (uid, e)
  on conflict (visitor_id) do update set email = excluded.email, consented_at = now(), send_error = null;
  return e;
end $$;

revoke all on function public.set_postcard(text) from public, anon;
grant execute on function public.set_postcard(text) to authenticated;

-- The postcard sender runs on the server with the service role key. Newer Supabase projects don't
-- grant it table access automatically.
grant usage on schema public to service_role;
grant select on all tables in schema public to service_role;
grant update (sent_at, send_error) on public.postcards to service_role;

-- Journey postcards are no longer emailed. Every visitor can open their postcard on the site and
-- share it themselves, so the table no longer keeps an email address or a send status: a row just
-- holds the secret token of the visitor's postcard page, made the first time they open it.

drop function if exists public.set_postcard(text);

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

-- The token of the visitor's own postcard page, made on first use.
create or replace function public.my_postcard() returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := public.ensure_visitor();
  t text;
begin
  insert into postcards (visitor_id) values (uid) on conflict (visitor_id) do nothing;
  select token into t from postcards where visitor_id = uid;
  return t;
end $$;

revoke all on function public.my_postcard() from public, anon;
grant execute on function public.my_postcard() to authenticated;

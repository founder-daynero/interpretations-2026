-- Push reminders for live events. push_subscriptions (in the first schema) holds each phone's Web Push
-- subscription; this table records which reminders went out, so the sender, run every few minutes,
-- never sends the same event twice to the same phone. Only the service role (the sender) uses it.
create table if not exists public.push_sent (
  event_id uuid not null references public.events (id) on delete cascade,
  endpoint text not null references public.push_subscriptions (endpoint) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (event_id, endpoint)
);
alter table public.push_sent enable row level security;
revoke all on public.push_sent from anon, authenticated;

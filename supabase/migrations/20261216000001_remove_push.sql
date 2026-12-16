-- Native Web Push reminders were replaced by notifications shown inside the site (see
-- docs/notifications.md), so the subscriptions and the sent log are no longer used.
-- The reminder scheduler (pg_cron job 'event-reminders') is stopped too, if it was set up.
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'event-reminders';
  end if;
end $$;

drop table if exists public.push_sent;
drop table if exists public.push_subscriptions;

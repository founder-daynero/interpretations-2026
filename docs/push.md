# Live-event push reminders

A visitor who adds a live event on the Events tab is asked to allow notifications. The phone subscribes
with Web Push, and about 10 minutes before each event they added it gets a reminder, even with the site
closed. Tapping it opens the map on the event's building. Without the setup below the guide still shows
an in-page reminder while the site is open, and every event has Add to calendar.

iPhones (iOS 16.4 and later) only allow push for a site added to the Home Screen: the Events tab tells
iPhone visitors to tap Share, then Add to Home Screen. Android and desktop browsers work straight away.

## Setup (once)

1. Make a key pair: `npx web-push generate-vapid-keys`.
2. On Vercel (Settings, Environment Variables, Production and Preview) add
   `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (public key), `VAPID_PRIVATE_KEY` (private key) and
   `VAPID_SUBJECT` (`mailto:` an organiser's address). `CRON_SECRET` is already used by the postcards.
   Redeploy.
3. Run `supabase/migrations/20261214000002_push_reminders.sql` in the Supabase SQL editor (or
   `supabase db push`).
4. Call the sender every 5 minutes. Vercel's free plan only runs cron jobs once a day, so use Supabase:
   Database, Extensions, turn on `pg_cron` and `pg_net`, then in the SQL editor (put in your site and
   the CRON_SECRET value):

   ```sql
   select cron.schedule('event-reminders', '*/5 * * * *', $$
     select net.http_get(
       url := 'https://<site>/api/push/send',
       headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>')
     );
   $$);
   ```

   To stop it after the show: `select cron.unschedule('event-reminders');`

## Testing

Add an event that starts in 10 to 15 minutes (Admin, Events), add it on the Events tab on a phone, allow
notifications, then open `https://<site>/api/push/send` with the bearer header (for example
`curl -H "Authorization: Bearer $CRON_SECRET" https://<site>/api/push/send`). The JSON reply says how
many reminders went out. Each phone gets one reminder per event, however often the sender runs.

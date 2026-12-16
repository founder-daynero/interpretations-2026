# In-site notifications

Visitors get notifications inside the guide itself. There is no Web Push, no permission prompt, no
service worker and no scheduler, so nothing needs setting up on the server.

- **Reminders.** About 10 minutes before each live event a visitor added on the Events tab, a yellow
  banner appears with a Directions link. Someone who opens the guide later than that, but before the
  event starts, still gets it ("starts in 4 min").
- **Changes.** When an organiser cancels an event, or changes its time or room in Admin, Events,
  everyone who added it sees a banner straight away. The catalogue already updates live through
  Supabase Realtime, and the guide compares it with what the visitor last saw.
- **The bell.** The bell in the header counts unread notices and lists them all. Notices are kept in the
  browser (localStorage), so a reload never repeats one.

Notifications only arrive while the guide is open in a tab. Every added event also has Add to calendar,
which gives a reminder from the phone's own calendar with the site closed.

The code: `src/lib/visitor/notifications.ts` works out what is due (tested in
`tests/unit/notifications.test.ts`), and `src/components/Notifications.tsx` has the bell, the list and
the banner.

## Removing the old push setup

The previous version sent push reminders. On an existing Supabase project run
`supabase/migrations/20261216000001_remove_push.sql` once in the SQL editor: it stops the
`event-reminders` cron job, if there is one, and drops the `push_sent` and `push_subscriptions` tables.
The `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` environment variables can
be deleted from the host. Phones that had the old service worker drop it on their next visit.

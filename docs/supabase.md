# Supabase setup

The schema lives in `supabase/migrations`. Once the Supabase GitHub integration is connected, migrations
apply to the project automatically when a PR merges to `main`.

## One-time dashboard settings

| Where (Supabase dashboard)                    | Setting                                                                | Why                                                                                       |
| --------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Authentication → Sign In / Providers          | **Allow anonymous sign-ins**: on                                       | Every visitor gets an anonymous session, so badges are stored without asking for an email |
| Authentication → Sign In / Providers          | **Allow manual linking**: on                                           | Lets a visitor attach Google to their anonymous session and keep their badges             |
| Authentication → Rate Limits                  | **Anonymous sign-ins per hour**: raise from 30 to at least 3,000       | Campus Wi-Fi and mobile networks put hundreds of phones behind one IP address             |
| Authentication → URL Configuration            | Site URL = production URL; add `https://*-<vercel-team>.vercel.app/**` | Magic links and Google sign-in must return to the site and to preview deployments         |
| Authentication → Sign In / Providers → Google | Client ID and secret from Google Cloud (OAuth client, type Web)        | Optional Google sign-in. Email magic links work without this                              |

## Google and Apple sign-in (optional)

Email sign-in always works. The Google and Apple buttons only appear when the provider is listed in
`NEXT_PUBLIC_AUTH_PROVIDERS` on Vercel (for example `google,apple`), followed by a redeploy. Both use
the same callback URL: `https://<project-ref>.supabase.co/auth/v1/callback` (shown on each provider's
page in Supabase).

**Google** (free)

1. Google Cloud Console → APIs & Services → OAuth consent screen: app name, support email, the site's
   domain. Publish it (status "In production").
2. Credentials → Create credentials → OAuth client ID → type **Web application**. Authorised redirect
   URI: the callback URL above.
3. Copy the client ID and secret into Supabase → Authentication → Sign In / Providers → Google, and
   turn it on.

**Apple** (needs the paid Apple Developer Program)

1. developer.apple.com → Certificates, IDs & Profiles → Identifiers: an **App ID** with Sign in with
   Apple ticked, then a **Services ID** (this is the client ID) with Sign in with Apple configured:
   domain = the Supabase project domain, return URL = the callback URL above.
2. Keys → a new key with Sign in with Apple; download the `.p8` file (it downloads once).
3. Supabase → Sign In / Providers → Apple: the Services ID, plus the secret generated from the Team
   ID, Key ID and `.p8` (Supabase's page links a generator). The secret expires every 6 months.

Apple can hide a person's email behind a relay address, so team members who need admin access should
sign in with email or Google; the team list matches on email.

## Making the first admin

Team members sign in with email. Admin rights come from the `team_members` table. In the SQL editor:

```sql
insert into public.team_members (email, role) values ('you@example.com', 'admin');
```

After that, admins add class team accounts from the admin pages (`role = 'team'` with a project number).

## Security model

- Catalogue tables (clusters, buildings, gates, projects, events, media zones, settings) are public to read.
  Only admins write them, except that a class team can edit its own project's building, room, floor,
  step-free flag and one-liner, and add or edit its own events.
- Visitor tables only return the visitor's own rows.
- Badge tag tokens are never readable by visitors. Badges are only written by `collect_badge(token)`,
  which checks the token, refuses repeat taps, and enforces the minimum gaps in `settings`
  (`minMinutesGateToBadge`, `minSecondsBetweenBadges`).
- `journey_exposure()` returns per-project journey counts (no visitor data) for footfall balancing.

NTAG213 tags hold a fixed URL, so a token cannot be truly one-time. The timing rules, placing tags at
the back of each exhibit, and rotating a token from the admin if a photo of a tag circulates cover this.

## Tests

`pnpm test:db` applies every migration to a throwaway Postgres database (with a small stand-in for
Supabase's `auth` schema) and runs `tests/db/rls.test.sql`. CI runs it on every PR.

## Changing seed data

`supabase/migrations/20261128000002_seed.sql` is generated from `src/lib/domain/seed.ts` by
`pnpm db:seed-sql`. It only inserts missing rows, so it never overwrites edits made in the admin.
After the first deploy, change data in the admin, not in the seed.

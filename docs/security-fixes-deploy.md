# Deploying the High and Medium security fixes

Companion to the audit report (`docs/security-audit.md` on PR 55). This branch fixes H-1 (repo side),
H-2, M-1, M-2, M-4, M-5 (code side) and M-6. M-3 (direct journey writes) waits for the live database
dump below. Low and Info items are left for after the show.

## 1. Where the Supabase keys are read

| Key                                 | Env variable                                                               | Read in                                              | Used by                                                                                                                                                      |
| ----------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| anon / publishable (public)         | `NEXT_PUBLIC_SUPABASE_ANON_KEY`, or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `src/lib/env.ts:5-6`                                 | `src/lib/supabase/browser.ts` (every visitor's browser), `src/lib/supabase/server.ts` (`supabaseServer`, `supabasePublic`), `src/proxy.ts` (session refresh) |
| service_role / secret (server only) | `SUPABASE_SERVICE_ROLE_KEY`                                                | `src/lib/supabase/server.ts:35-36` (`supabaseAdmin`) | `src/lib/postcard/data.ts` only: opening `/postcard/<token>` and its picture                                                                                 |

The public key is **baked into the JavaScript at build time** (`NEXT_PUBLIC_`; the `Dockerfile` passes it as a
build `ARG`), so changing it needs a rebuild. The secret key is read at runtime, so it needs a restart.
The `Dockerfile` only forwards `NEXT_PUBLIC_SUPABASE_ANON_KEY`, so put a new `sb_publishable_` value in
**that** variable name on the college server. `env.ts` accepts either key format in it.

**Which keys you are on: legacy.** The anon key in the live site's JavaScript is a JWT
(`eyJhbGciOiJI****_WwU`, payload `"role":"anon"`), and the leaked service key was also a JWT
(`eyJh****VZ_E`). Both are the legacy JWT-based keys, signed with the project's legacy JWT secret.

That matters because a leaked legacy `service_role` key is a JWT. Turning off legacy API keys stops it as an
`apikey`, but the full fix is to revoke the legacy JWT secret that signed it. That has to be done in the order
below, or every visitor is signed out, and anonymous visitors would lose their badges with their session.

## 2. Zero-downtime key rotation checklist

Do steps A to D now. They sign nobody out and can be undone. Do E after the show unless you see abuse
(Supabase → Logs → API, requests with the `service_role` role you didn't make).

**A. Make the new keys**

1. Supabase → Project Settings → API Keys → **Publishable and secret API keys** tab.
2. Copy the `default` publishable key (`sb_publishable_…`), creating it if there is none.
3. **Create new secret key**, name it `server-2026-12`, copy it (`sb_secret_…`). Store it only in the hosting
   panel's secret settings, never in the project folder.

**B. Switch the app to the new keys** (legacy keys keep working meanwhile, so nothing breaks)

1. College server (Ryel ONE AppEngine) environment:
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = the `sb_publishable_…` key
   - `SUPABASE_SERVICE_ROLE_KEY` = the `sb_secret_…` key
   - `NEXT_PUBLIC_SITE_URL` = `https://interpretations2026.srishtimanipalinstitute.in` (it still names the old
     `apps.ryelone.net` host)
2. Vercel → interpretations-2026 → Settings → Environment Variables: the same three, for Production and
   Preview (the PR previews run there with the same database).
3. Rebuild and redeploy both (the public key is build-time).

**C. Check the new keys work** on the live domain, in a private window:

1. The welcome flow builds a plan (anonymous sign-in and `save_journey` work).
2. Scan a badge QR code (`collect_badge`).
3. Open a real postcard from "See my postcard" (this is the only use of the secret key).
4. Team login at `/admin/login` and the Tags page loads.
5. DevTools → Network: requests to `kcmfjucebpjtjuqdofep.supabase.co` send `apikey: sb_publishable_…`.

**D. Turn off the legacy API keys**

1. Wait until phones that had the site open before the redeploy have reloaded (their old tabs still hold the
   old anon key in memory). A few hours, or overnight, is safe.
2. Project Settings → API Keys → **Legacy API keys** tab → **Disable JWT-based API keys**. This is reversible:
   if something you missed breaks, re-enable, fix it, disable again.
3. Check: `curl "https://kcmfjucebpjtjuqdofep.supabase.co/rest/v1/projects?limit=1" -H "apikey: <old anon key>"`
   returns 401, and the live site still works.

**E. Revoke the legacy JWT secret** (after the show, or immediately if the key is being abused)

1. Project Settings → **JWT Keys** → **Migrate JWT secret**. This adds a new signing key on standby; no one is
   signed out.
2. **Rotate keys**. New sessions get tokens from the new key; current tokens stay valid until they expire.
   Sessions continue through their refresh tokens, so visitors (and their badges) stay signed in. This app
   doesn't verify JWTs itself (it calls `supabase.auth.getUser()`), so nothing in the code needs changing.
3. Wait at least the access-token lifetime plus 15 minutes (Auth settings, default 1 hour, so 1 h 15 min).
4. Move the legacy secret to **Previously used**, then **Revoked**. The leaked `service_role` JWT is now dead
   everywhere. Legacy keys must already be disabled (step D) before Supabase lets you revoke.

Never use "Generate a new JWT secret" on the legacy tab during the show: it signs every visitor out at once.

## 3. Supabase limits to raise before opening

Campus Wi-Fi puts hundreds of phones behind one public IP, and Supabase counts most auth limits **per IP**.
Every visitor gets an anonymous session on their first page load.

Authentication → Rate Limits (defaults from the Supabase auth rate limits page):

| Limit                                      | Default                                         | Set to                                                              | Why                                                                                                        |
| ------------------------------------------ | ----------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Anonymous sign-ins                         | 30 per hour per IP                              | **3,000 per hour** (or the highest the dashboard allows)            | One per new visitor. At 30, visitor 31 on the campus Wi-Fi in an hour can't collect badges or save a plan. |
| Token refreshes                            | 150 per 5 min per IP                            | **1,800 per 5 min**                                                 | Every open phone refreshes its session about once an hour, and whenever the site is reopened.              |
| Sign-ups and sign-ins (email link, Google) | 30 per 5 min per IP                             | **300 per 5 min**                                                   | Visitors saving their scrapbook with Google or email.                                                      |
| Token verifications                        | 30 per 5 min per IP                             | **300 per 5 min**                                                   | Email link clicks.                                                                                         |
| Emails sent                                | 2 per hour per project with the built-in sender | Set up **custom SMTP** (Authentication → Emails → SMTP), then raise | Without it, only 2 email sign-in links an hour go out for the whole site. Google sign-in is unaffected.    |

Also check: Authentication → Sign In / Providers → **Allow anonymous sign-ins** on, **Confirm email** on
(the admin check relies on confirmed emails), and URL Configuration → **Site URL** = the live domain and
**Redirect URLs** include `https://interpretations2026.srishtimanipalinstitute.in/auth/callback**` (and no
bare `*`). Google Cloud → OAuth client: the Supabase callback URL is authorised.

**Live updates and Realtime.** Free plan: 200 concurrent Realtime connections; Pro: 10,000 (Supabase
Realtime limits page). The organisation is on **Free** and already over a usage limit, so the default is now
**no Realtime at all**: open pages check `/catalog-version` (a fingerprint of the catalogue, served from this
site's 30-second cache, so it never reaches the database) about once a minute while the page is on screen,
and refresh only when it changed. The team dashboard already tells organisers "Visitors see it within a
minute." Hidden pages don't check; a page that comes back after a minute or more checks straight away.

To go back to Realtime (changes within seconds), build with `NEXT_PUBLIC_LIVE_UPDATES=realtime`. In that mode
a page holds its channel only while on screen, lets go 8 seconds after it is hidden (so a glance at a
notification doesn't reconnect), closes the websocket itself when no channel is left, and waits for a leave
to finish before joining again. Tested in Chromium: a 3-second hide keeps the connection; a 12-second hide
leaves the channel and closes the socket at 8 s; showing the page again reopens it; rapid hide and show
cycles never reuse a leaving channel. Only use it on Pro.

The "exceeding usage limits" warning is worth reading in Organization → Usage: on Free the usual cause for
this site is **storage egress** (5 GB), since the 360° walk videos are served from Supabase storage
(the courtyard clips alone are about 37 MB each). Realtime was not the main cost.

## 4. Manual steps during deployment

1. **Project folder**: done. Both `.env` copies were deleted from `hosting/`, and `.gitignore` now refuses
   `hosting/**/.env*`, `hosting/**/*.env` and `hosting/**/*env*.txt`.
2. **Hosting env** (college server and Vercel): set `NEXT_PUBLIC_SITE_URL` to the live domain, and make sure
   `NEXT_PUBLIC_SUPABASE_URL` is present **at build time**: the Content-Security-Policy reads it when the site
   is built. The Docker build (`REQUIRE_SUPABASE_ENV=1`) and Vercel production builds now fail with a clear
   error if it is missing, instead of shipping a demo-mode site. The `Dockerfile` already passes
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SITE_URL` as build `ARG`s.
3. If 360° clips, posters or mascots are ever served from a host other than Supabase storage, set
   `NEXT_PUBLIC_MEDIA_BASE` to that host before building, or the CSP blocks them. Today all 35 media URLs in the
   database are on Supabase storage.
4. **Reverse proxy** on the college server: if it adds its own security headers, remove duplicates so the
   app's are the only ones (two different CSP headers both apply and can block more than intended).
5. **After deploy**, check: `curl -sI https://interpretations2026.srishtimanipalinstitute.in/` shows
   `content-security-policy`, `strict-transport-security`, `x-frame-options: DENY`,
   `x-content-type-options: nosniff`, `referrer-policy`, `permissions-policy`, and no `x-powered-by`. Then
   `curl -s https://interpretations2026.srishtimanipalinstitute.in/postcard/000000000000000000000000 | grep og:image`
   shows the live domain, and `curl -sI "https://interpretations2026.srishtimanipalinstitute.in/auth/callback?next=/%5Cevil.example"`
   redirects to the live domain.
6. Rotate keys (section 2) and raise limits (section 3).
7. Run `supabase/migrations/20261217000001_lock_down_journeys.sql` in the SQL editor, then its checks (section 5).
   It works with the code already live and with this branch, so it can go before or after the deploy.

## 5. Journey lock-down (M-3)

Written against the live dump of 17 December (Postgres 17.12). `supabase/migrations/20261217000001_lock_down_journeys.sql`
is one transaction; paste it into the SQL editor and run it. Then run the checks at the bottom of the file
(commented out; every row should say `true`). It is safe to run twice.

What the dump showed and what the SQL changes:

| Live                                                                                                                                                | After                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `"journeys self"` FOR ALL: visitors insert, edit and delete their journeys directly                                                                 | `"journeys self read"`: SELECT own rows only. `"admin read journeys"` unchanged. INSERT, UPDATE, DELETE and TRUNCATE revoked from anon and authenticated.                                                                                                                                                                                        |
| `save_journey` keeps repeated picks (the same project 35 times counts 35 times in footfall), no size limit, a new row on every call                 | Picks deduplicated in order; empty, over 35, or unknown projects refused; `why` and `prefs` must be JSON objects under 16 KB; a save within 10 s of the last, or after 50 saves that day, updates the active journey in place; saves for one visitor are serialised (row lock), so two quick saves can't collide on the one-active-journey index |
| `save_journey`, `collect_badge`, `log_gate_scan`, `ensure_visitor`, `project_report`, `gate_report` executable by anon                              | Authenticated only. `journey_exposure` stays open to anon: the plan screen reads footfall before a visitor's session starts (`src/lib/visitor/sync.ts` `fetchExposure`).                                                                                                                                                                         |
| `"shares self"` FOR ALL, unlimited rows                                                                                                             | Read and insert own rows only; at most 50 share records per visitor (extra ones are skipped quietly, the share itself still happens)                                                                                                                                                                                                             |
| anon holds every privilege on every visitor and staff table; TRUNCATE (which skips row level security) granted to anon and authenticated everywhere | anon loses all privileges on visitor and staff tables (it keeps reading the catalogue); TRUNCATE, TRIGGER and REFERENCES revoked from anon and authenticated on every public table                                                                                                                                                               |

Left alone on purpose: `is_admin`, `team_project` and `current_email` stay callable (they only describe the
caller); `visitors` and `event_attendance` keep their own-row policies (the app writes them directly); the
leftover `push_subscriptions` and `push_sent` tables (drop them with `remove-push.sql` after the show).

Tested: on a local Postgres 16 with the repo migrations plus 18 new database tests (direct insert, edit and
delete refused; duplicates dropped and counted once; in-place updates; empty, oversized and unknown picks
refused; the 50-share cap), and on a copy built like the live database (only the first two migrations, the
hand-run postcards SQL, then every privilege granted to anon and authenticated, as the dump shows), applied
twice, with every post-run check true.

## 6. Read-only database dump

`supabase/checks/live-schema-dump.sql` is one `SELECT` that changes nothing (it was tested inside a
`READ ONLY` transaction). It returns one cell, `live_schema`, with: every public table's RLS state; the columns,
constraints, indexes, active policies, role grants and triggers of the visitor, journey, footfall and staff
tables; the app's database functions with their security settings, who may call them and their source; the
migrations the database has recorded; and row counts. No visitor data.

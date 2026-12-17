# Interpretations 2026: security and bug audit

Audited 17 December 2026 against `main` at `9328599` (PR 52 merged), open PR 53 (badges for every visitor),
the live site at https://interpretations2026.srishtimanipalinstitute.in, the SQL in `supabase/migrations/`
and the hand-run SQL in the project folder (`interpretations-setup/`).

This pass is **report only**. No code, database or deployment was changed. Secrets are masked.

## How it was tested

| Check                                                     | Result                                                                                                                                                                                           |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm typecheck` (tsc)                                    | Pass, 0 errors                                                                                                                                                                                   |
| `pnpm lint` (eslint)                                      | Pass, 0 warnings                                                                                                                                                                                 |
| `pnpm test` (vitest)                                      | 86 of 86 passed                                                                                                                                                                                  |
| `pnpm build` (production)                                 | Pass                                                                                                                                                                                             |
| `pnpm audit`                                              | 8 advisories (2 critical, 2 high, 3 moderate, 1 low), all in dev-only packages (see M-6)                                                                                                         |
| Secret scan of all 238 commits in git history             | No service-role key or `sb_secret_` key ever committed                                                                                                                                           |
| Live JS bundle scan (1.5 MB, home page chunks)            | Only the anon key (JWT `role: anon`). No service-role key, no source maps (`.js.map` returns 404)                                                                                                |
| Live exposed paths                                        | `/.env`, `/.env.local`, `/.git/HEAD`, `robots.txt`, `sitemap.xml` all 404                                                                                                                        |
| Live headers (`curl -sIL`)                                | See H-2                                                                                                                                                                                          |
| Read-only database probes with the public anon key        | `team_members`, `badge_tags`, `visitors`, `journeys`, `badge_scans`, `gate_scans`, `shares` return `[]`; `postcards` returns "permission denied"; no storage buckets listed. RLS holds for anon. |
| Live Supabase auth settings (`/auth/v1/settings`, public) | Anonymous sign-in on, Google on, email on, `mailer_autoconfirm: false` (email must be confirmed)                                                                                                 |

Not done, on purpose: no writes to the live database, no anonymous sign-ins created on the live
project, no brute forcing, no mobile-device runs (see Unverified Blind Spots).

---

## 1. Client-handoff readiness verdict

**HOLD (fix High first).**

The core security model is sound: every table has row level security, anonymous visitors can't read
anyone else's data, badge tokens are 64-bit random values that clients can never list, admin pages are
checked on the server and again by the database, and no secret is in the code, the git history or the
live JavaScript. What holds handoff back is two High items: a live copy of the Supabase
**service-role key** (full database bypass) sits in plain text in the shared project folder, and the live
site sends **no security headers at all**, which leaves the team dashboard open to clickjacking. There is
also a confirmed **open redirect** on the sign-in return page and **broken link previews** for every shared
postcard (they point at `localhost:3000`). All of these are small fixes; none needs a redesign.

---

## 2. Master findings table

| ID   | Type                    | Severity | File / Route / Header                                                                             | Issue summary                                                                                                                                                    |
| ---- | ----------------------- | -------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H-1  | Security                | **High** | `/mnt/project-files/hosting/interpretations-2026.env` and `interpretations-2026-env.txt`, line 13 | Live service-role key stored in plain text in the shared project folder (two copies)                                                                             |
| H-2  | Security                | **High** | Live response headers; `next.config.ts`                                                           | No CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy or Permissions-Policy; `x-powered-by: Next.js` sent                                       |
| M-1  | Security                | Medium   | `src/app/auth/callback/route.ts:13`                                                               | Open redirect: `?next=/\evil.example` passes the check and sends the visitor off-site (reproduced live)                                                          |
| M-2  | Security                | Medium   | `src/lib/origin.ts:7`                                                                             | Redirect host taken from a client-supplied `X-Forwarded-Host` header (reproduced live)                                                                           |
| M-3  | Security                | Medium   | `supabase/migrations/20261128000001_schema.sql:270-271, 277-278`                                  | Visitors can write `journeys` and `shares` rows directly, so footfall balancing and share reports can be skewed with scripted anonymous accounts                 |
| M-4  | Bug                     | Medium   | `src/app/layout.tsx:28`; `src/app/postcard/[token]/page.tsx:16`                                   | No `metadataBase`: every postcard's `og:image` is `http://localhost:3000/...` (confirmed live), so shared postcards have no preview picture                      |
| M-5  | Perf / Ops              | Medium   | `src/lib/visitor/catalog-context.tsx:56`; `src/components/VisitorSync.tsx:19`                     | Every visitor opens a Realtime websocket and creates an anonymous Supabase user on first load; plan limits on both are unverified for opening day                |
| M-6  | Security (supply chain) | Medium   | `package.json` (vitest 4.0.15, eslint → cross-spawn)                                              | 2 critical and 2 high advisories in dev-only dependencies; not shipped to visitors, but run in CI and on dev machines                                            |
| L-1  | Security                | Low      | `supabase/migrations/20261128000001_schema.sql:108-121`                                           | Admin and team rights keyed on the JWT `email` claim alone; safe only while email confirmation stays on                                                          |
| L-2  | Security                | Low      | `supabase/migrations/20261128000001_schema.sql:317-354`                                           | A badge QR photographed and posted online can be collected from anywhere; the gate-time check is skipped for visitors who never scanned a gate                   |
| L-3  | Security                | Low      | `src/app/admin/login/LoginForm.tsx:41`                                                            | Team login's email link can create a new Supabase account for any address (no `shouldCreateUser: false`)                                                         |
| L-4  | Security                | Low      | `src/app/postcard/[token]/card/route.tsx:19-27`                                                   | Mascot URL starting with `/` is joined to a disk path without a traversal check (admin-only input)                                                               |
| L-5  | Security                | Low      | `src/lib/admin/reports.ts:40-43`                                                                  | CSV export doesn't neutralise cells starting with `=`, `+`, `-`, `@` (spreadsheet formula injection, admin-controlled text)                                      |
| L-6  | Security                | Low      | `src/lib/admin/auth.ts:16`                                                                        | If the Supabase env vars are missing at runtime, every visitor to `/admin` is treated as an admin (demo mode); writes are blocked but the dashboard opens        |
| L-7  | Bug                     | Low      | `src/lib/visitor/sync.ts:31-36, 77-80, 85-89`                                                     | Silent failures: RPC errors become `null`, which the badge page shows as "Couldn't reach the badge server"; attendance and share writes never check their errors |
| L-8  | Bug                     | Low      | `src/lib/visitor/sync.ts:79`                                                                      | Attending an event before any journey is saved can fail: no `visitors` row exists yet (foreign key), and the error is swallowed                                  |
| L-9  | Bug                     | Low      | `src/components/NfcScan.tsx:32-45`                                                                | NFC scan is never aborted on unmount or timeout; the button stays on "Hold your phone to the tag…" forever if no tag is read                                     |
| L-10 | Bug                     | Low      | `src/app/` (no `error.tsx`, `global-error.tsx`, `not-found.tsx`)                                  | A render crash shows Next's bare "Application error" screen; 404s use the unbranded default page                                                                 |
| L-11 | Config                  | Low      | `/mnt/project-files/hosting/*.env`, line 7                                                        | `NEXT_PUBLIC_SITE_URL` still points at the old `interpretations2026.apps.ryelone.net` host                                                                       |
| L-12 | Config                  | Low      | Live database (read-only probe)                                                                   | Live database has drifted from the repo: `push_subscriptions` still exists and anon still holds `SELECT` on visitor tables (RLS still returns nothing)           |
| I-1  | Info                    | Info     | `src/app/admin/login/LoginForm.tsx:37`                                                            | Login errors print the Supabase project ref (public anyway, but noisy for visitors)                                                                              |
| I-2  | Info                    | Info     | Live `cache-control: s-maxage=30, stale-while-revalidate=31535970`                                | Any CDN put in front later could serve year-old pages if revalidation fails                                                                                      |
| I-3  | Info                    | Info     | `/mnt/project-files/hosting/*.env` lines 19-21                                                    | Sentry DSN and PostHog key are empty, so there is no error monitoring or analytics on show day                                                                   |
| I-4  | Info                    | Info     | `src/lib/env.ts:28-30`                                                                            | `rememberReturn` writes the path into a cookie without encoding (only same-site paths reach it)                                                                  |

What I checked and found **clean**: admin pages and server actions are gated on the server (`requireStaff`/
`requireAdmin`, `run()` in `src/app/admin/actions.ts`) and again by RLS; `/admin/reports/csv` returns 403
without a session (tested live); `badge_tags` is unreadable to clients; badge tokens are 8 random bytes,
postcard tokens 12; `collect_badge`, `save_journey`, `my_postcard` and the report functions are `security
definer` with a fixed `search_path` and are revoked from `anon`; the QR scanner only accepts our own hosts
and `/t/` or `/g/` paths (`src/lib/visitor/scan.ts`); the two `dangerouslySetInnerHTML` uses render
generated SVG from validated numbers and colours; every `useEffect` with a timer, listener or subscription
has a cleanup; layouts use `min-h-dvh`, not `100vh`; no `console.log` in source (only `console.warn` on errors).

---

## 3. In-depth technical breakdown

### H-1: Service-role key in plain text in the shared project folder

- **Location:** `/mnt/project-files/hosting/interpretations-2026.env` line 13 and
  `/mnt/project-files/hosting/interpretations-2026-env.txt` line 13:
  `SUPABASE_SERVICE_ROLE_KEY=eyJh****VZ_E`.
- **Root cause:** The server's production `.env` was written into the project's shared file folder so it
  could be pasted into the hosting panel, and two copies were left there.
- **Exploit scenario:** The service-role key skips every RLS policy. Anyone who reads that folder (a
  collaborator added later, a synced device, a leaked export) can read every visitor row, rewrite projects,
  add themselves to `team_members` as `admin`, or delete everything, through the plain REST API.
- **Best fix:**
  1. Copy the key into the hosting panel (it is already there if the site works), then delete both files
     from the project folder.
  2. Rotate the key in Supabase → Project Settings → API keys (create a new secret key, update the
     server's `SUPABASE_SERVICE_ROLE_KEY`, then revoke the old one). Rotation is the only way to be sure,
     because the file has existed since 16 December.
  3. Keep `.env` files out of shared folders; `.gitignore` and `.dockerignore` already exclude them from git
     and the image.
- **Verification:** `ls /mnt/project-files/hosting/` shows no `.env`; the old key returns `401` on
  `curl "$SUPABASE_URL/rest/v1/visitors?limit=1" -H "apikey: <old key>"`; a postcard page still opens.

### H-2: No security headers on the live site

- **Location:** Live response for `/` and `/admin/login` (`curl -sIL`): only `cache-control`,
  `content-type`, `etag`, `vary`, `x-nextjs-*` and `x-powered-by: Next.js`. `next.config.ts` has no
  `headers()` and no `poweredByHeader: false`.
- **Root cause:** The site moved from Vercel to the college server; nothing in the app or the reverse proxy
  adds headers.
- **Exploit scenario:** Clickjacking: an attacker's page frames `/admin/team` invisibly and tricks a
  signed-in organiser into clicking "Remove" or "Save". Without HSTS, the first plain `http://` visit (the
  server does 308 to https, tested) can be intercepted on campus Wi-Fi. Without `nosniff`, user-supplied
  files are sniffed by type.
- **Best fix** (in `next.config.ts`; CSP starts in report-only so it can't break the 3D map, the camera or
  PostHog on show day):
  ```ts
  const securityHeaders = [
    { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
    {
      key: "Content-Security-Policy-Report-Only",
      value: [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https:",
        "media-src 'self' blob: https:",
        "font-src 'self' data:",
        "connect-src 'self' https://kcmfjucebpjtjuqdofep.supabase.co wss://kcmfjucebpjtjuqdofep.supabase.co",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join("; "),
    },
  ];
  // in nextConfig:
  poweredByHeader: false,
  async headers() { return [{ source: "/:path*", headers: securityHeaders }]; },
  ```
  Switch `Content-Security-Policy-Report-Only` to `Content-Security-Policy` once the browser console shows no
  reports on the map, street view, scanner and postcard pages. If the 360° clips or posters come from another
  host, add it to `media-src` / `img-src`.
- **Verification:** `curl -sI https://interpretations2026.srishtimanipalinstitute.in/ | grep -iE
"strict-transport|x-frame|nosniff|referrer|permissions|content-security"` shows all six and no
  `x-powered-by`; the camera scanner and the 3D map still work on a phone.

### M-1: Open redirect on the sign-in return page

- **Location:** `src/app/auth/callback/route.ts:13`.
- **Root cause:** The check is `startsWith("/") && !startsWith("//")`. Browsers and the WHATWG URL parser treat
  `\` as `/` in http(s) URLs, so `/\evil.example` becomes `//evil.example`, a different host.
- **Reproduced live:** `GET /auth/callback?next=/%5Cevil.example` → `307 location: https://evil.example/?auth_error=missing+code`.
- **Exploit scenario:** A phishing link on the real domain ("Sign in to save your scrapbook") lands the visitor
  on a look-alike site that asks for their Google password.
- **Best fix:**
  ```ts
  const safeNext = (p: string | null | undefined) => {
    if (!p || !p.startsWith("/") || p.startsWith("//") || p.includes("\\")) return "/account";
    const u = new URL(p, "http://x");
    return u.host === "x" ? u.pathname + u.search + u.hash : "/account";
  };
  const next = safeNext(searchParams.get("next") ?? request.cookies.get(AUTH_NEXT_COOKIE)?.value);
  ```
- **Verification:** the curl above returns `location: https://interpretations2026.../account?...`; a unit test
  covers `/\evil.example`, `/%5Cevil.example`, `//evil.example`, `https://evil.example` and `/admin`.

### M-2: Redirect host trusts the client's `X-Forwarded-Host`

- **Location:** `src/lib/origin.ts:7`, used by `src/app/auth/callback/route.ts:10` and
  `src/app/admin/(staff)/tags/page.tsx:62`.
- **Root cause:** The college server's reverse proxy passes the client's `X-Forwarded-Host` through, and
  `publicOrigin` believes it.
- **Reproduced live:** `curl -H "X-Forwarded-Host: evil.example" ".../auth/callback?next=/account"` →
  `location: https://evil.example/account?...`.
- **Exploit scenario:** On its own a browser can't set this header, so the direct risk is low. It becomes
  real if any cache sits in front (poisoned redirect served to everyone), and it lets a request make the
  Tags page print QR codes for another host.
- **Best fix:** Only accept known hosts:
  ```ts
  const ALLOWED = new Set(["interpretations2026.srishtimanipalinstitute.in", new URL(SITE_URL || "http://x").host]);
  // after computing host:
  if (!local && !ALLOWED.has(host.toLowerCase())) return SITE_URL || null;
  ```
  And set the proxy to overwrite, not append, `X-Forwarded-Host`.
- **Verification:** the curl above redirects to the live domain.

### M-3: Visitors can write journeys and shares directly

- **Location:** `supabase/migrations/20261128000001_schema.sql:270-271` (`"journeys self" ... for all`) and
  `:277-278` (`"shares self" ... for all`), with `grant select, insert, update, delete on all tables ... to
authenticated` in `20261128000003_grants.sql:11`.
- **Root cause:** `save_journey()` validates picks, but the table policy also lets a visitor `insert` and
  `update` journeys (any `show_date`, any picks, `active` true) and insert unlimited `shares` rows. Every
  visitor is `authenticated` (anonymous sign-in), and anonymous sign-ins are cheap.
- **Exploit scenario:** From the browser console, a script signs in anonymously in a loop and inserts an
  active journey listing the same five projects each time. `journey_exposure()` then reports those projects as
  crowded, and the footfall balancer (`fairnessLambda`) steers every real visitor away from them. The same loop
  on `shares` inflates the organiser report.
- **Best fix** (database; run in the SQL editor after review):

  ```sql
  drop policy "journeys self" on public.journeys;
  create policy "journeys self read" on public.journeys for select to authenticated using (visitor_id = auth.uid());
  revoke insert, update, delete on public.journeys from authenticated;   -- writes go through save_journey()

  drop policy "shares self" on public.shares;
  create policy "shares self read" on public.shares for select to authenticated using (visitor_id = auth.uid());
  create policy "shares self insert" on public.shares for insert to authenticated
    with check (visitor_id = auth.uid()
      and (select count(*) from public.shares s where s.visitor_id = auth.uid()) < 50);
  ```

  Also cap `save_journey` to the visitor's own pace (`cardinality(p_picks) <= 12`) and, if abuse shows up,
  turn on Supabase's CAPTCHA for anonymous sign-ins.

- **Verification:** as an anonymous user, `db.from("journeys").insert({...})` returns `42501`; the guide's
  "Build my journey" still saves (it uses `save_journey`); the badge share button still records a share.

### M-4: Postcard link previews point at localhost

- **Location:** `src/app/layout.tsx:28` (no `metadataBase`), `src/app/postcard/[token]/page.tsx:16`
  (relative `openGraph.images`).
- **Root cause:** Without `metadataBase`, Next resolves relative OG URLs against `VERCEL_URL`, or
  `http://localhost:<port>` off Vercel. The site now runs on the college server.
- **Reproduced live:** `/postcard/000000000000000000000000` has
  `<meta property="og:image" content="http://localhost:3000/postcard/.../card"/>`. The picture itself
  serves fine (200, image/png).
- **Failure scenario:** A visitor shares their postcard on WhatsApp or Instagram; the preview is blank.
- **Best fix:** `metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://interpretations2026.srishtimanipalinstitute.in")`
  in `src/app/layout.tsx`, and set `NEXT_PUBLIC_SITE_URL` to the live domain (see L-11). Add a home-page
  `openGraph` image while there; the home page has none.
- **Verification:** `curl -s <live>/postcard/000000000000000000000000 | grep og:image` shows the live domain;
  paste the link into WhatsApp and see the card.

### M-5: Every visitor opens a Realtime socket and an anonymous user

- **Location:** `src/lib/visitor/catalog-context.tsx:56` (Realtime channel on every visitor page),
  `src/components/VisitorSync.tsx:19` → `src/lib/visitor/sync.ts:12-27` (anonymous sign-in on first load).
- **Root cause:** Both are by design, but they scale with the crowd. Supabase caps concurrent Realtime
  connections by plan (low hundreds on the smaller plans) and anonymous sign-ins per IP per hour (30 by
  default). Campus Wi-Fi puts hundreds of phones behind one IP.
- **Failure scenario:** On opening day the 31st visitor in an hour on campus Wi-Fi gets a failed anonymous
  sign-in; every badge tap then says "Couldn't reach the badge server" (see L-7). Past the Realtime cap, new
  phones silently stop getting live room and event changes.
- **Best fix:** Confirm in the dashboard that Authentication → Rate Limits → anonymous sign-ins is at least
  3,000/hour (as `docs/supabase.md` asks) and check the plan's Realtime connection cap. If the cap is low,
  subscribe only on `/live` and the plan screen, or replace Realtime with a 60-second `router.refresh()`.
- **Verification:** Supabase → Reports → Realtime peak connections, and Auth logs for `429` on
  `/auth/v1/signup` during the first morning.

### M-6: Vulnerable dev dependencies

- **Location:** `package.json` devDependencies: `vitest 4.0.15` (critical GHSA for the UI server, plus 3
  moderate path-traversal and mock-injection advisories in `vitest`/`@vitest/mocker`); `eslint` → `cross-spawn`
  7.0.x (1 critical, 2 high, Windows command injection); `eslint-config-next` → `minimatch` 11.0.9 (low).
- **Root cause:** Pinned versions predate the fixes. None of these packages is in the production bundle or
  image (`pnpm prune --prod` in the Dockerfile).
- **Exploit scenario:** A developer on Windows running lint or `vitest --ui` on a hostile branch.
- **Best fix:** `pnpm up vitest@^4.1.12 && pnpm up -r cross-spawn minimatch` (or `pnpm.overrides`:
  `"cross-spawn": ">=7.1.1"`, `"minimatch": ">=11.0.10"`).
- **Verification:** `pnpm audit` reports 0; `pnpm test` and `pnpm lint` still pass.

### L-1: Staff rights keyed on the JWT email claim

- **Location:** `supabase/migrations/20261128000001_schema.sql:108-121`; mirrored in `src/lib/admin/auth.ts:20-24`.
- **Root cause:** `is_admin()` matches `auth.jwt() ->> 'email'` against `team_members`. It doesn't check that
  the address was confirmed or that the user isn't anonymous.
- **Exploit scenario:** Today the live project has `mailer_autoconfirm: false`, so signing up as an
  organiser's address without the inbox doesn't work. If anyone ever turns "Confirm email" off (for example
  to make testing easier), signing up as `organiser@...` immediately grants admin.
- **Best fix:**
  ```sql
  create or replace function public.current_email() returns text
  language sql stable security definer set search_path = public, auth as $$
    select lower(u.email) from auth.users u
    where u.id = auth.uid() and u.email_confirmed_at is not null and not coalesce(u.is_anonymous, false)
  $$;
  ```
- **Verification:** an unconfirmed user with a team email gets `false` from `select public.is_admin()`; real
  organisers still open `/admin`.

### L-2: Badge QR codes work from anywhere

- **Location:** `supabase/migrations/20261128000001_schema.sql:317-354` (`collect_badge`), esp. line 346.
- **Root cause:** A badge token is a static secret printed on paper. `collect_badge` checks timing, not
  presence, and the "look around first" rule only applies after a gate scan.
- **Exploit scenario:** Someone posts photos of all the mascot QR codes; anyone collects every badge from
  home, one per `minSecondsBetweenBadges`.
- **Best fix:** Accept as a known limit for a free scrapbook, or require a recent gate scan for any badge
  (`if last_gate is null or last_gate < now() - interval '12 hours' then return 'too_soon_after_gate'`), and
  use Admin → Tags → "New token" on any code seen online.
- **Verification:** a fresh anonymous visitor with no gate scan gets `too_soon_after_gate`.

### L-3: Team login can create accounts

- **Location:** `src/app/admin/login/LoginForm.tsx:41-44`.
- **Root cause:** `signInWithOtp` defaults to `shouldCreateUser: true`.
- **Exploit scenario:** Anyone can use the team login to create Supabase users and send sign-in emails to any
  address (spam through your sender, uses email quota). They get no staff rights.
- **Best fix:** add `shouldCreateUser: false` to the options (visitor sign-in already does this).
- **Verification:** an unknown address gets "Signups not allowed for otp"; organisers still get a link.

### L-4: Path join on mascot URLs in the postcard image

- **Location:** `src/app/postcard/[token]/card/route.tsx:19-27`.
- **Root cause:** `path.join(cwd, "public", src)` for any `src` starting with `/`; `/../../etc/passwd`
  escapes `public/`. Only organisers can set `mascot_url`.
- **Best fix:** `const file = path.resolve(root, "." + src); if (!file.startsWith(root + path.sep)) return BLANK;`.
- **Verification:** a mascot URL of `/../package.json` renders the blank circle.

### L-5: CSV formula injection

- **Location:** `src/lib/admin/reports.ts:40-43`.
- **Best fix:** prefix `'` when the cell starts with `=`, `+`, `-`, `@`, tab or CR.
- **Verification:** a project titled `=HYPERLINK("x")` exports as text in Excel.

### L-6: Demo mode makes everyone an admin when env vars are missing

- **Location:** `src/lib/admin/auth.ts:16`.
- **Root cause:** Without `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY` the app assumes a local demo.
- **Failure scenario:** A redeploy that loses the env vars opens the dashboard (read-only seed data) to anyone.
- **Best fix:** `if (!HAS_SUPABASE) return process.env.NODE_ENV === "production" ? null : {...demo}`.
- **Verification:** a production build without the vars redirects `/admin` to `/admin/login`.

### L-7: Silent failure swallowing in visitor sync

- **Location:** `src/lib/visitor/sync.ts:31-36` (`rpc` returns `null` on any error), `:77-80`
  (`setAttendance`), `:85-89` (`recordShare`).
- **Root cause:** Errors are logged with `console.warn` and turned into `null`, so the badge page can't tell
  "offline" from "rate-limited" or "permission denied".
- **Best fix:** return `{ error }` from `rpc` and show "The badge server is busy, try again in a minute" for
  `429`/`5xx`; check `error` on the two table writes and retry once.
- **Verification:** with the network throttled to offline in DevTools, a tap says offline; with a forced RPC
  error it says busy.

### L-8: Attending an event can fail before a journey exists

- **Location:** `src/lib/visitor/sync.ts:79`.
- **Root cause:** `event_attendance.visitor_id` references `visitors`, but `setAttendance` doesn't call
  `ensure_visitor()` (only RPCs and `recordShare` do). A visitor who opens Events before building a journey
  has no `visitors` row, so the upsert fails with a foreign-key error that nobody sees. Their plan on the
  phone still looks right; the organiser's attendance data is missing them.
- **Best fix:** `await rpc("ensure_visitor", {})` before the upsert, as `recordShare` does.
- **Verification:** fresh browser → Events → Attend → row appears in `event_attendance`.

### L-9: NFC scan never stops

- **Location:** `src/components/NfcScan.tsx:32-45`.
- **Root cause:** The `AbortController` lives inside the click handler; nothing aborts it on unmount or after
  a timeout, and state never leaves `"scanning"` unless a tag is read.
- **Best fix:** keep the controller in a ref, abort it in a `useEffect` cleanup and after 30 seconds, then reset
  the state to `"idle"`.
- **Verification:** on Android Chrome, start a scan, leave the page, come back: the button reads "Scan badge tag".

### L-10: No error boundary or branded 404

- **Location:** `src/app/` has no `error.tsx`, `global-error.tsx` or `not-found.tsx`.
- **Best fix:** add `src/app/(visitor)/error.tsx` with a "Something went wrong, back to my plan" button and
  `Sentry.captureException`, plus a branded `not-found.tsx`.
- **Verification:** `/projects/9999` shows the branded page; throwing in a component shows the recovery screen.

### L-11: Stale site URL in the production env file

- **Location:** `/mnt/project-files/hosting/interpretations-2026.env` line 7: `NEXT_PUBLIC_SITE_URL` is the old
  `interpretations2026.apps.ryelone.net` host.
- **Effect:** the QR scanner still accepts codes for the old host (`src/lib/visitor/scan.ts:31`), and it is
  the value M-4's fix needs.
- **Best fix:** set it to `https://interpretations2026.srishtimanipalinstitute.in` on the server and rebuild
  (it is baked in at build time, see `Dockerfile` ARGs).

### L-12: Live database drift

- **Evidence:** read-only probes with the anon key: `push_subscriptions` still exists (dropped by
  `20261216000001_remove_push.sql`), and `visitors`, `team_members`, `journeys` answer `[]` rather than
  "permission denied", so anon still holds `SELECT` that `20261128000003_grants.sql` revokes.
- **Effect:** none today (RLS still filters to nothing), but the database isn't what the repo describes, so
  M-3's and L-1's fixes must be checked against the live policies before running.
- **Best fix:** run `fix-permissions.sql` and `remove-push.sql` from the project folder, then compare
  `select * from pg_policies where schemaname = 'public'` with the migrations.

### Info items

- **I-1** `LoginForm.tsx:37` appends `project kcmfjucebpjtjuqdofep` to error messages; the ref is public, but
  drop it before handoff.
- **I-2** `stale-while-revalidate=31535970` is Next's default for ISR; harmless without a CDN.
- **I-3** Sentry and PostHog are configured in code but switched off in the env file. Turn Sentry on before
  the show so L-7-type failures are visible.
- **I-4** encode the path in `rememberReturn` (`encodeURIComponent`).

---

## 4. Prioritized action plan

**1. Must-fix before client payment or handoff (Critical and High)**

- H-1 Delete the two `.env` copies from the project folder and rotate the service-role key.
- H-2 Add the security headers (CSP report-only first) and drop `x-powered-by`.
- Before opening: verify the anonymous sign-in rate limit and Realtime cap (M-5, a dashboard check).

**2. Strongly recommended polish (Medium)**

- M-1 Fix the open redirect in `/auth/callback`.
- M-2 Allow-list the redirect host.
- M-3 Lock `journeys` and `shares` to RPC-only writes (SQL file for you to run).
- M-4 Add `metadataBase` and set the live site URL, so postcard previews work.
- M-5 Reduce Realtime and anonymous sign-ins if the plan limits are low.
- M-6 Upgrade vitest and override cross-spawn and minimatch.

**3. Nice-to-have hardening (Low and Info)**

- L-1 to L-12 and I-1 to I-4.

---

## Unverified Blind Spots

These could not be inspected from this session and need a manual check before handoff:

- **Live RLS policies and grants.** The Supabase connector can't reach project `kcmfjucebpjtjuqdofep`. I
  read the repo migrations and the hand-run SQL in the project folder, and probed as `anon` (read-only). I
  could not see policies that exist only in the database, or test as a signed-in visitor or team member
  without creating users on the live project. Run `select * from pg_policies where schemaname='public'` and
  `select grantee, table_name, privilege_type from information_schema.role_table_grants where table_schema='public'`.
- **Supabase dashboard settings:** anonymous sign-in rate limit, Redirect URLs allow list (must include the
  new domain's `/auth/callback` and not `*`), Site URL, CAPTCHA, "Confirm email", "Secure email change",
  manual linking, SMTP sender, and the plan's Realtime connection cap.
- **Google OAuth client:** authorised redirect URIs and JavaScript origins in Google Cloud for the new domain.
- **Production env on the college server:** I only saw the copy in the project folder, which may differ.
- **Reverse proxy config** on the college server (whether it strips client `X-Forwarded-*` headers, TLS
  settings, request size limits).
- **Real mobile rendering:** no iOS Safari or Android Chrome device run; camera, NFC and the 3D map were
  checked in code only. The repo's Playwright suite (106 tests per PR 53) covers mobile emulation, not real
  devices.
- **Browser console and network errors on the live site:** pages were fetched with curl, not walked in a
  browser on this pass.
- **Load:** behaviour with hundreds of concurrent visitors (Realtime, anonymous sign-ins, the postcard image
  renderer, 37 MB courtyard videos) was not tested.
- **Open PR 53 and PR 54:** reviewed for diff scope only; they change client UI, not security boundaries.

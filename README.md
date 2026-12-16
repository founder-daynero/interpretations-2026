# Interpretations 2026

Website and backend for **Interpretations 2026**, the SMI Interim exhibition (18 and 19 December 2026).
A phone-first web app: visitors scan a gate QR or NFC tag, pick their interests, get a fair
7-project journey, follow it on a 3D campus map, and collect a badge at the back of each project.
Class teams manage live events and rooms from a small admin.

Stack: Next.js 16 (App Router) · Supabase (Postgres, auth, realtime) · Vercel · react-three-fiber.

Key dates: build ready **11 Dec** · dry run at the 7th Semester show **12 and 13 Dec** · exhibition **18 and 19 Dec**.

## Getting started

```bash
corepack enable            # pnpm 10, pinned in package.json
pnpm install
cp .env.example .env.local # optional: without Supabase keys the app runs on seed data
pnpm dev
```

| Command          | What it does                                                    |
| ---------------- | --------------------------------------------------------------- |
| `pnpm dev`       | Local dev server on http://localhost:3000                       |
| `pnpm test`      | Unit tests (Vitest) for the domain logic                        |
| `pnpm e2e`       | Playwright on a phone and a desktop viewport (run `pnpm build`) |
| `pnpm lint`      | ESLint                                                          |
| `pnpm typecheck` | Generates Next route types, then `tsc`                          |
| `pnpm format`    | Prettier                                                        |

## Layout

```
src/lib/domain/   Framework-free logic: types, seed data, curation, routing, fairness, badges
src/app/          Next.js routes (visitor app, admin, API)
tests/unit/       Vitest
tests/e2e/        Playwright
```

### Domain logic (src/lib/domain)

- **seed.ts**: the 8 clusters and 35 projects from the sign-up book; buildings (RTA, RAQS, RAS, RANG,
  ROOH, RAAH, RIZQ) and gates traced from last year's ground floor plan. Building and room assignments
  and events are **sample data** until organisers confirm them; once Supabase is linked they are edited
  in the admin.
- **curation.ts**: picks 7 projects from the interests the visitor picks. Interest is divided by the square root of
  a project's cluster count, clusters are balanced by size, a footfall term steers visitors away from
  projects already in many journeys, a variety term spreads picks, and the 7th stop is a Discovery pick.
- **routing.ts**: orders stops as a short walk (nearest neighbour + 2-opt), fits attended events in
  time, and drops the weakest stop if the day runs past closing.
- **campus.ts**: walking times via building doors on the courtyard. `settings.metresPerUnit` rescales
  every time once one real site measurement is known; upper floors add `minutesPerFloor`.
- **fairness.ts**: simulates visitors to check every project lands within 30% of the average.
  With the default balance strength (1.5) the 1,000-visitor simulation keeps all 35 within about 22%.

## Open inputs (kept as editable data)

- One real site measurement (sets `metresPerUnit`)
- Which projects are on upper floors, plus stairs and lifts per building
- Whether the North and West entrances exist (seeded as unconfirmed gates)
- Final rooms for all 35 projects

## Design and sign-in

- Restyling and Figma handover: [docs/design.md](docs/design.md)
- Journey postcards (opened and shared on the site): [docs/postcards.md](docs/postcards.md)
- Google and Apple sign-in setup: [docs/supabase.md](docs/supabase.md#google-and-apple-sign-in-optional)

## Contributing

Work lands through small pull requests. CI runs format, lint, types, unit tests and Playwright on
every PR, and the team reviews it. Never commit secrets: `.env*` files are ignored except
`.env.example`.

## Static demo

`pnpm demo:build` writes the visitor guide to `demo-dist/` as plain files that any static host can serve, for a
link you can share before the show. It's built from the current branch, so it always matches the app. It runs
on the seed catalog with no database, starts a fresh visit on every load, and leaves out the parts that need a
server: the admin, sign-in callbacks, badge taps and postcards. Set `DEMO_BASE_PATH=/some/folder` when it will
be served from a subfolder. To try it locally: `npx serve demo-dist`.

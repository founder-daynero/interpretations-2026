# Monitoring and analytics

Both are off until their keys are set in Vercel (Project → Settings → Environment Variables).

## Sentry (errors)

| Variable                       | Where to find it                                  |
| ------------------------------ | ------------------------------------------------- |
| `NEXT_PUBLIC_SENTRY_DSN`       | Sentry → Project settings → Client keys (DSN)     |
| `SENTRY_ORG`, `SENTRY_PROJECT` | Sentry organisation and project slugs             |
| `SENTRY_AUTH_TOKEN`            | Sentry → Settings → Auth tokens (for source maps) |

Browser errors go through `/monitoring` on our own domain so ad blockers don't drop them. Session
replay is off and only 10% of page loads are traced, which keeps the free plan within limits for two
show days.

## PostHog (product analytics)

| Variable                   | Value                                                    |
| -------------------------- | -------------------------------------------------------- |
| `NEXT_PUBLIC_POSTHOG_KEY`  | PostHog → Project settings → Project API key             |
| `NEXT_PUBLIC_POSTHOG_HOST` | `https://us.i.posthog.com` or `https://eu.i.posthog.com` |

Events are anonymous (no names, emails or free text), autocapture and session recording are off, and
Do Not Track is respected. Data goes through `/ingest` on our own domain.

| Event           | Properties               | Answers                                       |
| --------------- | ------------------------ | --------------------------------------------- |
| `$pageview`     | path                     | Which screens people use                      |
| `gate_scanned`  | gate                     | Footfall per entrance (also in admin reports) |
| `journey_built` | likes, skips, favourites | Onboarding completion (target 70%)            |
| `badge_tap`     | status, project          | Badges per visitor, refused taps              |
| `event_attend`  | attending                | Live event interest                           |
| `poster_shared` | project, channel         | Shares (target 300)                           |

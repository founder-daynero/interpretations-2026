/**
 * Browser monitoring and analytics. Both are off until their keys are set:
 *   NEXT_PUBLIC_SENTRY_DSN    errors and slow pages (Sentry)
 *   NEXT_PUBLIC_POSTHOG_KEY   anonymous product analytics (PostHog), sent through /ingest
 */
import * as Sentry from "@sentry/nextjs";
import posthog from "posthog-js";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
  });
}

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
if (key) {
  posthog.init(key, {
    api_host: "/ingest",
    ui_host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.includes("eu.")
      ? "https://eu.posthog.com"
      : "https://us.posthog.com",
    defaults: "2025-05-24",
    person_profiles: "identified_only",
    autocapture: false,
    capture_pageview: "history_change",
    disable_session_recording: true,
    respect_dnt: true,
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;

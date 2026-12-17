import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";
const posthogAssets = posthogHost.replace(".i.posthog.com", "-assets.i.posthog.com");

/** The origin of a URL from the environment, or null if it isn't set or isn't a URL. */
const originOf = (url: string | undefined) => {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
};

// Every origin the browser talks to. Supabase serves the API, auth, Realtime (wss://), the 360°
// walk videos and the posters and mascots in storage. PostHog and Sentry go through this site
// (/ingest and /monitoring), and next/font serves the fonts from this site too.
const supabase = originOf(process.env.NEXT_PUBLIC_SUPABASE_URL);
const media = originOf(process.env.NEXT_PUBLIC_MEDIA_BASE);
const supabaseWs = supabase?.replace(/^http/, "ws") ?? null;
const dev = process.env.NODE_ENV !== "production";
const list = (...xs: (string | null | false)[]) => xs.filter(Boolean).join(" ");

const csp = [
  "default-src 'self'",
  // Next's inline bootstrap scripts and the splash script need 'unsafe-inline' (a nonce would make every
  // page render per request). Dev mode also needs eval for React's debugging tools.
  `script-src ${list("'self'", "'unsafe-inline'", dev && "'unsafe-eval'")}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src ${list("'self'", "data:", "blob:", supabase, media)}`,
  `media-src ${list("'self'", "blob:", supabase, media)}`,
  "font-src 'self' data:",
  `connect-src ${list("'self'", supabase, supabaseWs, media, dev && "ws:")}`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The badge scanner uses the camera; nothing uses the microphone or location.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // PostHog through our own domain so ad blockers on visitors' phones don't drop show-day data.
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: `${posthogAssets}/static/:path*` },
      { source: "/ingest/:path*", destination: `${posthogHost}/:path*` },
    ];
  },
  skipTrailingSlashRedirect: true,
};

// Source maps upload only when SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT are set (on Vercel).
const withSentry = withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  tunnelRoute: "/monitoring",
});

/**
 * The live builds (the college server's Docker image sets REQUIRE_SUPABASE_ENV=1, and Vercel production)
 * must know the Supabase URL: the Content-Security-Policy above is built from it, and without it the site
 * would silently run as the demo. Tests and local demo builds don't set it and still build.
 */
export default function config(phase: string) {
  const live = process.env.REQUIRE_SUPABASE_ENV === "1" || process.env.VERCEL_ENV === "production";
  if (phase === PHASE_PRODUCTION_BUILD && live && !supabase)
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set (or not a URL) for this production build.");
  return withSentry;
}

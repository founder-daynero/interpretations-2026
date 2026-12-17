import { LIVE_HOST, SITE_URL } from "@/lib/env";

// Local development only. 0.0.0.0 is left out on purpose: it is the container's internal address on the
// college server, so a request that arrives with it falls back to the live site.
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
// This project's Vercel preview addresses (team scope founder-7126s-projects), believed only on Vercel.
const PREVIEW = /^interpretations-2026-[a-z0-9-]*-founder-7126s-projects\.vercel\.app$/;

function siteHost(): string | null {
  try {
    return SITE_URL ? new URL(SITE_URL).host.toLowerCase() : null;
  } catch {
    return null;
  }
}

/** True for a host this app is really served from. Anything else in a Host header is a forgery. */
export function isOwnHost(host: string): boolean {
  const h = host.toLowerCase();
  return h === LIVE_HOST || h === siteHost() || LOCAL.test(h) || (process.env.VERCEL === "1" && PREVIEW.test(h));
}

/**
 * The public address the visitor used, read from the request headers. Behind a reverse proxy
 * (the college server) `request.nextUrl.origin` in a route handler can be the app's internal
 * address (0.0.0.0:3000), so redirects built from it send visitors nowhere.
 *
 * A client can send its own X-Forwarded-Host, so only our own hosts are believed; any other host
 * gives the live site's address instead, and a redirect can never be pointed at another site.
 */
export function publicOrigin(h: Headers): string | null {
  const host = (h.get("x-forwarded-host") ?? h.get("host"))?.split(",")[0].trim();
  if (!host) return null;
  if (!isOwnHost(host)) return `https://${LIVE_HOST}`;
  const forwarded = h.get("x-forwarded-proto")?.split(",")[0].trim();
  const local = LOCAL.test(host);
  const proto = forwarded === "http" || forwarded === "https" ? forwarded : local ? "http" : "https";
  return `${proto}://${host}`;
}

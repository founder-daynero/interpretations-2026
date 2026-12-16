/**
 * The public address the visitor used, read from the request headers. Behind a reverse proxy
 * (the college server) `request.nextUrl.origin` in a route handler can be the app's internal
 * address (0.0.0.0:3000), so redirects built from it send visitors nowhere.
 */
export function publicOrigin(h: Headers): string | null {
  const host = (h.get("x-forwarded-host") ?? h.get("host"))?.split(",")[0].trim();
  if (!host) return null;
  const forwarded = h.get("x-forwarded-proto")?.split(",")[0].trim();
  const local = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:|$)/.test(host);
  return `${forwarded ?? (local ? "http" : "https")}://${host}`;
}

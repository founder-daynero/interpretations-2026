/** Public configuration. Without Supabase values the app runs in demo mode on the seed data. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
// Either the legacy anon JWT or the newer sb_publishable_ key works. Supabase's Connect panel and
// the Vercel integration use either name, so accept both (an empty value counts as unset).
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
export const HAS_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/**
 * The live site, where the printed QR codes and NFC tags point. Link previews (og:image) always use
 * it, so a shared postcard shows its picture whatever NEXT_PUBLIC_SITE_URL the build was given.
 */
export const LIVE_ORIGIN = "https://interpretations2026.srishtimanipalinstitute.in";
export const LIVE_HOST = new URL(LIVE_ORIGIN).host;

/** Absolute site URL used in NFC tag links and QR codes. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "")
).replace(/\/$/, "");

/** Cookie remembering where an emailed sign-in link should return to, if the link loses its ?next=. */
export const AUTH_NEXT_COOKIE = "auth_next";

/**
 * Social sign-in providers switched on in Supabase, as a comma-separated list ("google,apple").
 * Buttons only appear for providers listed here, so nothing breaks before they're set up.
 */
export const AUTH_PROVIDERS = (process.env.NEXT_PUBLIC_AUTH_PROVIDERS ?? "")
  .split(",")
  .map((p) => p.trim().toLowerCase())
  .filter((p): p is "google" | "apple" => p === "google" || p === "apple");

/** Remember where a sign-in that leaves the site (email link, Google, Apple) should return to. */
export function rememberReturn(path: string) {
  document.cookie = `${AUTH_NEXT_COOKIE}=${path}; path=/; max-age=3600; samesite=lax`;
}

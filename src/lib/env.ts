/** Public configuration. Without Supabase values the app runs in demo mode on the seed data. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
// Either the legacy anon JWT or the newer sb_publishable_ key works. Supabase's Connect panel and
// the Vercel integration use either name, so accept both (an empty value counts as unset).
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
export const HAS_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Absolute site URL used in NFC tag links and QR codes. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "")
).replace(/\/$/, "");

/** Cookie remembering where an emailed sign-in link should return to, if the link loses its ?next=. */
export const AUTH_NEXT_COOKIE = "auth_next";

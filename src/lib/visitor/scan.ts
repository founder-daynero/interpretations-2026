import { SITE_URL } from "@/lib/env";

/** The college server, where the printed tags point. */
const LIVE_HOST = "interpretations2026.srishtimanipalinstitute.in";

/**
 * Turns the text of a scanned QR code into a path on this site, or null if it isn't one of our tags.
 * Badge tags are /t/<token> and gate signs are /g/<gate>. Only links to this site are accepted: the
 * page you are on, the configured site URL, the college server, or this project's Vercel previews
 * (where admins may have printed codes from). Anything else, such as a link to another website, is
 * refused, so a stray sticker can never send a visitor off the site.
 */
export function tagPath(text: string, here?: string): string | null {
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.host.toLowerCase();
  const hosts = [LIVE_HOST, here?.toLowerCase(), siteHost()].filter(Boolean);
  const preview = /^interpretations-2026[a-z0-9-]*\.vercel\.app$/.test(host);
  if (!hosts.includes(host) && !preview) return null;
  const m = /^\/(t|g)\/([A-Za-z0-9_-]{1,64})\/?$/.exec(url.pathname);
  return m ? `/${m[1]}/${m[2]}` : null;
}

function siteHost(): string | undefined {
  try {
    return SITE_URL ? new URL(SITE_URL).host.toLowerCase() : undefined;
  } catch {
    return undefined;
  }
}

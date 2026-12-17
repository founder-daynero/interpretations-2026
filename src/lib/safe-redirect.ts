/**
 * Where a sign-in may send the visitor back to: a path on this site, never another site. Anything else
 * becomes `fallback`. Browsers read `\` as `/`, so `/\evil.example` would otherwise leave the site, and
 * a percent-encoded backslash or a control character could slip past a plain prefix check.
 */
export function safeNext(candidate: string | null | undefined, origin: string, fallback = "/"): string {
  if (!candidate) return fallback;
  let decoded = candidate;
  try {
    decoded = decodeURIComponent(candidate);
  } catch {
    return fallback;
  }
  for (const s of [candidate, decoded]) {
    if (!s.startsWith("/") || s.startsWith("//") || s.includes("\\") || /[\u0000-\u001f\u007f]/.test(s))
      return fallback;
  }
  let base: URL;
  let url: URL;
  try {
    base = new URL(origin);
    url = new URL(candidate, base);
  } catch {
    return fallback;
  }
  if (url.origin !== base.origin) return fallback;
  return url.pathname + url.search + url.hash;
}

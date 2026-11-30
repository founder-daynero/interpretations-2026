/**
 * The postcard email: a big image of the postcard (journey and badge sash), the journey as text for
 * mail apps that block images, and a link to the online version. Plain tables and inline styles,
 * because that is what email clients render reliably.
 */
import { POSTCARD_COPY as T } from "@/lib/copy";
import { BRAND } from "@/lib/theme";
import type { PostcardData } from "./types";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function postcardUrls(siteUrl: string, token: string) {
  const base = siteUrl.replace(/\/$/, "");
  return { page: `${base}/postcard/${token}`, image: `${base}/postcard/${token}/card` };
}

export function buildPostcardEmail(d: PostcardData, siteUrl: string): { subject: string; html: string; text: string } {
  const url = postcardUrls(siteUrl, d.token);
  const intro = T.intro(d.badges.length, d.stops.length);
  const stopRows = d.stops
    .map(
      (s, i) => `<tr>
  <td style="padding:6px 10px 6px 0;font:700 16px Arial,sans-serif;color:${BRAND.black};vertical-align:top">${i + 1}</td>
  <td style="padding:6px 0;font:16px Arial,sans-serif;color:${BRAND.ink}"><b>${esc(s.title)}</b><br><span style="color:#55556a;font-size:14px">${esc(s.building)}${s.collected ? " &middot; badge collected" : ""}</span></td>
</tr>`,
    )
    .join("\n");
  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#f3f3f3">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f3f3"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:${BRAND.paper};border-radius:2px;overflow:hidden">
<tr><td><a href="${url.page}"><img src="${url.image}" width="600" alt="Your Interpretations 2026 postcard: ${d.badges.length} badges" style="display:block;width:100%;height:auto;border:0"></a></td></tr>
<tr><td style="padding:24px">
  <h1 style="margin:0 0 8px;font:400 28px Impact,'Arial Narrow',Arial,sans-serif;text-transform:uppercase;color:${BRAND.ink}">${esc(T.heading)}</h1>
  <p style="margin:0 0 16px;font:16px/1.5 Arial,sans-serif;color:${BRAND.ink}">${esc(intro)}</p>
  ${d.stops.length ? `<h2 style="margin:0 0 4px;font:700 18px Arial,sans-serif;color:${BRAND.ink}">${esc(T.journeyHeading)}</h2>\n  <table role="presentation" cellpadding="0" cellspacing="0">${stopRows}</table>` : ""}
  <p style="margin:24px 0 0"><a href="${url.page}" style="display:inline-block;padding:12px 20px;border-radius:2px;background:${BRAND.yellow};color:${BRAND.black};text-transform:uppercase;letter-spacing:1px;font:700 16px Arial,sans-serif;text-decoration:none">${esc(T.viewOnline)}</a></p>
</td></tr>
<tr><td style="padding:0 24px 24px;font:13px/1.5 Arial,sans-serif;color:#55556a">${esc(T.footer)}</td></tr>
</table></td></tr></table>
</body></html>`;
  const text = [
    T.heading,
    "",
    intro,
    "",
    ...(d.stops.length
      ? [
          `${T.journeyHeading}:`,
          ...d.stops.map((s, i) => `${i + 1}. ${s.title} (${s.building})${s.collected ? ", badge collected" : ""}`),
          "",
        ]
      : []),
    `${T.viewOnline}: ${url.page}`,
    "",
    T.footer,
  ].join("\n");
  return { subject: T.subject, html, text };
}

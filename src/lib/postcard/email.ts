/**
 * The postcard email: a sticker-style note with the visitor's mascots, their postcard, the journey as ticked
 * stops, and buttons to open the interactive postcard or pass it on (WhatsApp, a story-sized picture, a link).
 *
 * Email apps don't run scripts, so the "interactive" part is the postcard page it links to: each mascot here
 * opens that page on its own badge. Plain tables and inline styles, because that is what email clients render
 * reliably; the small bob animation in <style> only plays in mail apps that allow it (Apple Mail, iOS Mail).
 */
import { POSTCARD_COPY as T } from "@/lib/copy";
import { ACCENTS, BRAND } from "@/lib/theme";
import type { PostcardData } from "./types";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function postcardUrls(siteUrl: string, token: string) {
  const base = siteUrl.replace(/\/$/, "");
  const page = `${base}/postcard/${token}`;
  return {
    page,
    image: `${base}/postcard/${token}/card`,
    story: `${base}/postcard/${token}/card?format=story`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${T.shareText} ${page}`)}`,
  };
}

/** A mascot picture email apps will show: site files made absolute; generated placeholders (data: URLs) left out. */
function mascotImage(src: string, base: string): string | null {
  if (src.startsWith("data:")) return null;
  return src.startsWith("/") ? `${base}${src}` : src;
}

const SANS = "'Helvetica Neue',Helvetica,Arial,sans-serif";
const DISPLAY = "Impact,'Arial Narrow Bold','Arial Narrow',Arial,sans-serif";
const PINK = ACCENTS.pink;
const CREAM = "#fff9d6";

export function buildPostcardEmail(d: PostcardData, siteUrl: string): { subject: string; html: string; text: string } {
  const base = siteUrl.replace(/\/$/, "");
  const url = postcardUrls(base, d.token);
  const intro = T.intro(d.badges.length, d.stops.length);
  const seen = d.stops.filter((s) => s.collected).length;

  // The mascot parade: up to 6 in a row, each a sticker that opens the postcard on its badge.
  const parade = d.badges.slice(0, 6);
  const tilt = ["-6deg", "5deg", "-3deg", "7deg", "-5deg", "4deg"];
  const mascots = parade
    .map((b, i) => {
      const img = mascotImage(b.image, base);
      const inner = img
        ? `<img src="${esc(img)}" width="64" height="64" alt="${esc(b.title)} mascot" style="display:block;width:64px;height:64px;border:0">`
        : `<span style="display:block;width:64px;height:64px;text-align:center;border-radius:50%;background:${PINK};font:400 26px ${DISPLAY};line-height:64px;color:#ffffff">#${b.n}</span>`;
      return `<td align="center" style="padding:0 4px"><a href="${url.page}#badge-${b.n}" class="bob" style="display:inline-block;padding:6px;background:#ffffff;border:3px solid ${BRAND.black};border-radius:50%;transform:rotate(${tilt[i % tilt.length]});animation-delay:${i * 0.15}s;text-decoration:none">${inner}</a></td>`;
    })
    .join("");

  // The journey itself is on the postcard picture (and in the plain-text part for mail apps that block images).
  const chip = (n: number, label: string, bg: string, fg: string) =>
    `<td align="center" style="padding:0 4px"><div style="padding:10px 8px;border:2px solid ${BRAND.black};border-radius:16px;background:${bg};color:${fg}"><div style="font:400 30px/1 ${DISPLAY}">${n}</div><div style="font:700 12px ${SANS};letter-spacing:1px;text-transform:uppercase;margin-top:4px">${label}</div></div></td>`;

  const button = (href: string, label: string, bg: string, fg: string) =>
    `<a href="${href}" style="display:block;margin:0 0 10px;padding:14px 18px;border:3px solid ${BRAND.black};border-radius:999px;background:${bg};color:${fg};font:700 16px ${SANS};text-align:center;text-decoration:none">${label}</a>`;

  const html = `<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light">
<style>
@keyframes bob { 0%,100% { transform: translateY(0) rotate(-4deg) } 50% { transform: translateY(-6px) rotate(4deg) } }
.bob { animation: bob 2.4s ease-in-out infinite }
@media (prefers-reduced-motion: reduce) { .bob { animation: none } }
</style></head>
<body style="margin:0;padding:0;background:${BRAND.yellow}">
<div style="display:none;max-height:0;overflow:hidden">${esc(T.preheader(d.badges.length))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.yellow}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">

<tr><td align="center" style="padding:0 0 14px"><span style="display:inline-block;padding:6px 14px;border:2px solid ${BRAND.black};border-radius:999px;background:#ffffff;font:700 13px ${SANS};letter-spacing:2px;text-transform:uppercase;color:${BRAND.black}">&#128140; ${esc(T.kicker)}</span></td></tr>

<tr><td style="background:${CREAM};border:3px solid ${BRAND.black};border-radius:28px;padding:28px 24px">
  <h1 style="margin:0;text-align:center;font:400 44px/1 ${DISPLAY};text-transform:uppercase;color:${BRAND.black}">${esc(T.cheer(d.badges.length))}</h1>
  <p style="margin:12px 0 0;text-align:center;font:17px/1.5 ${SANS};color:${BRAND.ink}">${esc(intro)}</p>
  ${
    parade.length
      ? `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:22px auto 4px"><tr>${mascots}</tr></table>
  <p style="margin:6px 0 0;text-align:center;font:13px ${SANS};color:#5a5a66">${esc(T.tapMascot)}</p>`
      : ""
  }
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0 0"><tr>
    ${chip(d.badges.length, d.badges.length === 1 ? "badge" : "badges", PINK, "#ffffff")}
    ${chip(d.stops.length, d.stops.length === 1 ? "stop" : "stops", "#ffffff", BRAND.black)}
    ${chip(seen, "ticked off", BRAND.yellow, BRAND.black)}
  </tr></table>
</td></tr>

<tr><td style="padding:18px 0 0"><a href="${url.page}" style="display:block;text-decoration:none"><img src="${url.image}" width="600" alt="Your Interpretations 2026 postcard: ${d.badges.length} badges" style="display:block;width:100%;height:auto;border:3px solid ${BRAND.black};border-radius:20px"></a>
<p style="margin:8px 0 0;text-align:center;font:700 14px ${SANS};color:${BRAND.black}">${esc(T.tapPostcard)}</p></td></tr>

<tr><td style="padding:18px 0 0"><div style="background:${BRAND.black};border:3px solid ${BRAND.black};border-radius:28px;padding:22px 24px">
  <h2 style="margin:0 0 4px;font:400 28px/1 ${DISPLAY};text-transform:uppercase;color:${BRAND.yellow}">${esc(T.shareHeading)}</h2>
  <p style="margin:0 0 16px;font:15px/1.5 ${SANS};color:#ffffff">${esc(T.shareIntro)}</p>
  ${button(url.page, `&#10024; ${esc(T.viewOnline)}`, BRAND.yellow, BRAND.black)}
  ${button(url.whatsapp, esc(T.shareWhatsapp), "#ffffff", BRAND.black)}
  ${button(url.story, esc(T.shareStory), PINK, "#ffffff")}
</div></td></tr>

<tr><td style="padding:18px 8px 0;text-align:center;font:13px/1.5 ${SANS};color:${BRAND.black}">${esc(T.footer)}</td></tr>
</table></td></tr></table>
</body></html>`;
  const text = [
    T.cheer(d.badges.length),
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
    `${T.shareStory}: ${url.story}`,
    "",
    T.footer,
  ].join("\n");
  return { subject: T.subject, html, text };
}

import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { POSTCARD_COPY as T } from "@/lib/copy";
import { loadPostcard } from "@/lib/postcard/data";
import { postcardFonts } from "@/lib/postcard/fonts";
import { ACCENTS, BRAND } from "@/lib/theme";
import type { PostcardData } from "@/lib/postcard/types";
import { LOGO_ON_DARK, SMI_LOGO } from "@/lib/postcard/brand-images";

export const dynamic = "force-dynamic";

const W = 1200;

/** A blank circle, for a mascot whose picture can't be read, so one missing file never breaks the card. */
const BLANK = `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>').toString("base64")}`;

/** A site-relative picture as a data: URL, read from the public folder on disk. */
async function inline(src: string): Promise<string> {
  if (!src.startsWith("/")) return src;
  const file = path.join(process.cwd(), "public", src);
  try {
    return `data:image/png;base64,${(await readFile(file)).toString("base64")}`;
  } catch {
    return BLANK;
  }
}
const H = 1500;

/**
 * The postcard as a PNG (for saving or sharing, and as the link preview): a header with the visitor's
 * name and show, a sash of the mascots of every project they saw, and the list of where they went. Layout uses only what the image renderer supports
 * (flexbox, inline styles).
 */
export async function GET(req: Request, ctx: RouteContext<"/postcard/[token]/card">) {
  const { token } = await ctx.params;
  const [d, fonts] = await Promise.all([loadPostcard(token), postcardFonts()]);
  if (!d) return new Response("Not found", { status: 404 });
  // Drawn mascots are site files (/mascots/card/<n>.png), inlined here: the image renderer can't fetch
  // from the site's own address, and on the college server that address isn't reachable from inside.
  const images = new Map(
    await Promise.all(d.badges.slice(0, 27).map(async (b): Promise<[number, string]> => [b.n, await inline(b.image)])),
  );

  if (new URL(req.url).searchParams.get("format") === "story")
    return storyImage(d, (n) => images.get(n) || BLANK, fonts);

  // Up to three rows of mascots fit on the sash.
  const sash = d.badges.slice(0, 27);
  const perRow = Math.min(Math.max(sash.length, 1), 9);
  const size = Math.min(150, Math.floor(1300 / perRow) - 24);
  const rows: (typeof sash)[] = [];
  for (let i = 0; i < sash.length; i += perRow) rows.push(sash.slice(i, i + perRow));

  return new ImageResponse(
    (
      <div
        style={{
          width: W,
          height: H,
          display: "flex",
          flexDirection: "column",
          background: BRAND.black,
          color: "#fff",
          fontFamily: "Barlow, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ display: "flex", background: "#fff", padding: "22px 72px", height: 124 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={SMI_LOGO.src} width={428} height={80} alt="" />
        </div>
        <div
          style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "48px 72px 0" }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 30, letterSpacing: 6, color: BRAND.yellow, fontWeight: 700 }}>
              {d.name ? `${d.name.toUpperCase()}'S POSTCARD FROM` : "GREETINGS FROM"}
            </div>
            <div style={{ fontSize: 26, marginTop: 14, opacity: 0.85, maxWidth: 560 }}>
              {`SMI ${d.exhibition ?? "Interpretations"} · ${d.date}`}
            </div>
            <div style={{ fontSize: 26, marginTop: 10, opacity: 0.85, maxWidth: 560 }}>
              {`${d.stops.length} project${d.stops.length === 1 ? "" : "s"} · ${d.buildings} building${d.buildings === 1 ? "" : "s"}${d.topJourney ? ` · mostly ${d.topJourney}` : ""}`}
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_ON_DARK.src} width={420} height={192} alt="Interpretations 2026" />
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 18,
            marginTop: 72,
            marginLeft: -100,
            width: W + 200,
            padding: "34px 0",
            background: BRAND.coral,
            transform: "rotate(-7deg)",
          }}
        >
          <div style={{ fontSize: 26, fontWeight: 700, color: BRAND.ink, letterSpacing: 4 }}>
            {`${T.sashLabel.toUpperCase()} · ${d.badges.length} MASCOT${d.badges.length === 1 ? "" : "S"}${d.collected ? ` · ${d.collected} MET IN PERSON` : ""}`}
          </div>
          {rows.length === 0 ? (
            <div style={{ fontSize: 30, color: BRAND.ink }}>Still blank: see a project to fill it</div>
          ) : (
            rows.map((row, i) => (
              <div key={i} style={{ display: "flex", gap: 24 }}>
                {row.map((b) => (
                  <div
                    key={b.n}
                    style={{
                      width: size,
                      height: size,
                      borderRadius: size,
                      background: "#fff",
                      border: `6px solid ${BRAND.ink}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      overflow: "hidden",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={images.get(b.n) || BLANK} width={size - 16} height={size - 16} alt="" />
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", padding: "90px 72px 0", gap: 14 }}>
          <div style={{ fontSize: 56, fontFamily: "Anton", textTransform: "uppercase" }}>{T.journeyHeading}</div>
          {d.stops.slice(0, 6).map((s, i) => (
            <div key={s.n} style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 30 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: s.collected ? BRAND.yellow : "transparent",
                  color: s.collected ? BRAND.black : "#fff",
                  border: `3px solid ${s.collected ? BRAND.yellow : "#fff"}`,
                  fontWeight: 700,
                }}
              >
                {i + 1}
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ fontWeight: 700, textTransform: "uppercase" }}>{s.title}</div>
                <div style={{ fontSize: 22, opacity: 0.8 }}>
                  {`${s.building}${s.collected ? " · met the mascot" : ""}`}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 72, bottom: 56, fontSize: 24, opacity: 0.75 }}>
          {`${d.stops.length > 6 ? `And ${d.stops.length - 6} more. ` : ""}Thanks for coming. See you at the next one.`}
        </div>
      </div>
    ),
    { width: W, height: H, fonts, headers: { "Cache-Control": "public, max-age=60" } },
  );
}

const SW = 1080;
const SH = 1920;

/**
 * The story-sized picture (1080 by 1920, for Instagram or WhatsApp status): the mascots scattered like
 * stickers on yellow, with a count and the show's name. Shares well without any reading.
 */
function storyImage(
  d: PostcardData,
  image: (n: number, fallback: string) => string,
  fonts: Awaited<ReturnType<typeof postcardFonts>>,
) {
  const shown = d.badges.slice(0, 12);
  const cols = shown.length <= 4 ? 2 : 3;
  const size = cols === 2 ? 360 : 280;
  const tilt = [-8, 6, -4, 9, -6, 5, -9, 4, -5, 7, -3, 8];
  const rows: (typeof shown)[] = [];
  for (let i = 0; i < shown.length; i += cols) rows.push(shown.slice(i, i + cols));
  const count = d.badges.length;
  return new ImageResponse(
    (
      <div
        style={{
          width: SW,
          height: SH,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          background: BRAND.yellow,
          color: BRAND.black,
          fontFamily: "Barlow, sans-serif",
          padding: "110px 70px 90px",
        }}
      >
        <div
          style={{
            display: "flex",
            padding: "12px 30px",
            border: `5px solid ${BRAND.black}`,
            borderRadius: 999,
            background: "#fff",
            fontSize: 34,
            fontWeight: 700,
            letterSpacing: 4,
          }}
        >
          GREETINGS FROM
        </div>
        {/* The logo is drawn for a dark ground, so it sits on a black tag. */}
        <div
          style={{
            display: "flex",
            marginTop: 34,
            padding: "26px 40px",
            background: BRAND.black,
            borderRadius: 34,
            transform: "rotate(-3deg)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_ON_DARK.src} width={560} height={257} alt="" />
        </div>
        <div
          style={{
            display: "flex",
            fontFamily: "Anton",
            fontSize: 96,
            lineHeight: 1,
            marginTop: 40,
            textTransform: "uppercase",
            textAlign: "center",
          }}
        >
          {count === 0 ? "I was there!" : `I saw ${count} project${count === 1 ? "" : "s"}!`}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 34,
            flex: 1,
            paddingBottom: 30,
          }}
        >
          {rows.map((row, i) => (
            <div key={i} style={{ display: "flex", gap: 30, justifyContent: "center" }}>
              {row.map((b, j) => (
                <div
                  key={b.n}
                  style={{
                    width: size,
                    height: size,
                    borderRadius: size,
                    background: "#fff",
                    border: `8px solid ${BRAND.black}`,
                    boxShadow: `10px 10px 0 ${ACCENTS.pink}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transform: `rotate(${tilt[(i * cols + j) % tilt.length]}deg)`,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image(b.n, b.image)} width={size - 40} height={size - 40} alt="" />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            padding: "22px 40px",
            background: BRAND.black,
            color: "#fff",
            borderRadius: 30,
          }}
        >
          <div style={{ fontSize: 34, fontWeight: 700 }}>
            {`${d.name ? `${d.name} at ` : ""}SMI ${d.exhibition ?? "Interpretations"} · ${d.date}`}
          </div>
          <div style={{ fontSize: 28, marginTop: 6, color: BRAND.yellow }}>#SMIInterpretations</div>
        </div>
      </div>
    ),
    { width: SW, height: SH, fonts, headers: { "Cache-Control": "public, max-age=60" } },
  );
}

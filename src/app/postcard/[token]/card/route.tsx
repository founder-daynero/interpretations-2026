import { ImageResponse } from "next/og";
import { POSTCARD_COPY as T } from "@/lib/copy";
import { loadPostcard } from "@/lib/postcard/data";
import { postcardFonts } from "@/lib/postcard/fonts";
import { BRAND } from "@/lib/theme";
import { LOGO_ON_DARK, SMI_LOGO } from "@/lib/postcard/brand-images";

export const dynamic = "force-dynamic";

const W = 1200;
const H = 1500;

/**
 * The postcard as a PNG (used in the email and for saving or sharing): a header, the badge sash
 * across the middle, and the journey's stops. Layout uses only what the image renderer supports
 * (flexbox, inline styles).
 */
export async function GET(req: Request, ctx: RouteContext<"/postcard/[token]/card">) {
  const { token } = await ctx.params;
  const [d, fonts] = await Promise.all([loadPostcard(token), postcardFonts()]);
  if (!d) return new Response("Not found", { status: 404 });
  // Drawn mascots are site files (/mascots/card/<n>.png). Fetched here and inlined, because the image
  // renderer refuses to fetch from the site's own address.
  const images = new Map(
    await Promise.all(
      d.badges.map(async (b): Promise<[number, string]> => {
        if (!b.image.startsWith("/")) return [b.n, b.image];
        const r = await fetch(new URL(b.image, req.url)).catch(() => null);
        if (!r?.ok) return [b.n, ""];
        return [b.n, `data:image/png;base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`];
      }),
    ),
  );

  const perRow = Math.min(Math.max(d.badges.length, 1), 9);
  const size = Math.min(150, Math.floor(1300 / perRow) - 24);
  const rows: (typeof d.badges)[] = [];
  for (let i = 0; i < d.badges.length; i += perRow) rows.push(d.badges.slice(i, i + perRow));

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
            <div style={{ fontSize: 30, letterSpacing: 6, color: BRAND.yellow, fontWeight: 700 }}>GREETINGS FROM</div>
            <div style={{ fontSize: 26, marginTop: 14, opacity: 0.85, maxWidth: 560 }}>
              {`SMI Interim Exhibition · ${d.date}${d.gate ? ` · in through the ${d.gate}` : ""}`}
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
            marginTop: 40,
            marginLeft: -100,
            width: W + 200,
            padding: "34px 0",
            background: BRAND.coral,
            transform: "rotate(-7deg)",
          }}
        >
          <div style={{ fontSize: 26, fontWeight: 700, color: BRAND.ink, letterSpacing: 4 }}>
            {`${T.sashLabel.toUpperCase()} · ${d.badges.length} BADGE${d.badges.length === 1 ? "" : "S"}`}
          </div>
          {rows.length === 0 ? (
            <div style={{ fontSize: 30, color: BRAND.ink }}>Room for badges next time</div>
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
                    <img src={images.get(b.n) || b.image} width={size - 16} height={size - 16} alt="" />
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", padding: "90px 72px 0", gap: 14 }}>
          <div style={{ fontSize: 56, fontFamily: "Anton", textTransform: "uppercase" }}>{T.journeyHeading}</div>
          {d.stops.slice(0, 9).map((s, i) => (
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
                  {`${s.building}${s.collected ? " · badge collected" : ""}`}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 72, bottom: 56, fontSize: 24, opacity: 0.75 }}>
          Thanks for coming. See you at the next one.
        </div>
      </div>
    ),
    { width: W, height: H, fonts, headers: { "Cache-Control": "public, max-age=3600" } },
  );
}

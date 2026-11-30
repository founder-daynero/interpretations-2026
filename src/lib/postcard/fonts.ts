import "server-only";

type Font = { name: string; data: ArrayBuffer; weight: 400 | 700 | 800; style: "normal" };

/** Fetches a Google font as TrueType for the image renderer. */
async function google(family: string, weight: 400 | 700 | 800): Promise<Font | null> {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`, {
        cache: "force-cache",
        signal: AbortSignal.timeout(3000),
      })
    ).text();
    const url = /src: url\((.+?)\) format\('(?:truetype|opentype)'\)/.exec(css)?.[1];
    if (!url) return null;
    const data = await (await fetch(url, { cache: "force-cache", signal: AbortSignal.timeout(5000) })).arrayBuffer();
    return { name: family, data, weight, style: "normal" };
  } catch {
    return null;
  }
}

let fonts: Promise<Font[]> | null = null;

/**
 * The site's fonts (Anton for headings, Barlow for text, as in src/app/layout.tsx). If Google Fonts
 * can't be reached the postcard still renders in the built-in font.
 */
export function postcardFonts(): Promise<Font[]> {
  fonts ??= Promise.all([google("Anton", 400), google("Barlow", 400), google("Barlow", 700)]).then((list) => {
    const ok = list.filter((f): f is Font => f !== null);
    if (ok.length < list.length) fonts = null; // try again next time
    return ok;
  });
  return fonts;
}

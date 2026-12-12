/**
 * Brand colours for code that draws pixels itself (share posters, the 3D map, mascots), which can't
 * read CSS variables. Keep these in step with the tokens in src/app/globals.css. See docs/design.md.
 *
 * From the Interpretations 2026 Visual Identity Guidelines: the Interpretations palette is yellow,
 * black and white. The key names are kept from the first draft so existing code reads the same:
 * `blue` is the primary (black) and `coral` is the highlight (yellow).
 */
export const BRAND = {
  yellow: "#fbed21",
  black: "#000000",
  white: "#ffffff",
  blue: "#000000",
  coral: "#fbed21",
  ink: "#000000",
  paper: "#ffffff",
  /** Fallback cluster tint when a project has no cluster colour. */
  tint: "#fbed21",
} as const;

/** Colours from the sister-show palettes (Interim, Intersections) used for cluster tints. */
export const ACCENTS = {
  pink: "#e52e82",
  teal: "#278d73",
  gold: "#e6c328",
  cyan: "#3bc0ce",
  navy: "#0f1238",
} as const;

/**
 * One colour per discipline cluster, the same on the project tiles, the filters and the map pins. Only
 * brand colours: each hue from the Interpretations, Interim and Intersections guides is used solid
 * for one cluster and as a 45% tint (mixed with white) for a related one, plus black, grey and white.
 * Black and white swatches always get an outline so they show on both themes.
 */
export const CLUSTER_COLOURS = {
  interaction: BRAND.yellow,
  code: "#fdf79b",
  sound: ACCENTS.cyan,
  perf: "#a7e3e9",
  graphic: ACCENTS.pink,
  print: "#f3a1c7",
  fab: ACCENTS.teal,
  material: "#9eccc0",
  ai: ACCENTS.navy,
  research: "#9394a5",
  space: ACCENTS.gold,
  archive: BRAND.white,
  film: BRAND.black,
  writing: "#8c8c8c",
} as const;

/** The brand colour for a cluster id; yellow for anything unknown. */
export const clusterColour = (id: string): string => (CLUSTER_COLOURS as Record<string, string>)[id] ?? BRAND.tint;

/** The badge ring on collected badges: the brand yellow and black, in hard stripes. */
export const SHEEN = "repeating-conic-gradient(from 0deg,#fbed21 0deg 18deg,#000000 18deg 24deg)";

/** Browser UI colour (address bar on phones). */
export const THEME_COLOR = BRAND.black;

/** Black or white text, whichever reads better on the given background colour. */
export function inkOn(hex: string): string {
  const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#111111" : "#ffffff";
}

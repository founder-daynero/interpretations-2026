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

/** The badge ring on collected badges: the brand yellow and black, in hard stripes. */
export const SHEEN = "repeating-conic-gradient(from 0deg,#fbed21 0deg 18deg,#000000 18deg 24deg)";

/** Browser UI colour (address bar on phones). */
export const THEME_COLOR = BRAND.black;

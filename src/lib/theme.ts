/**
 * Brand colours for code that draws pixels itself (share posters, the 3D map, mascots), which can't
 * read CSS variables. Keep these in step with the tokens in src/app/globals.css. See docs/design.md.
 */
export const BRAND = {
  blue: "#2f2bff",
  coral: "#ff5b3a",
  ink: "#121218",
  paper: "#ffffff",
  /** Fallback cluster tint when a project has no cluster colour. */
  tint: "#c9c7ff",
} as const;

/** The holographic badge sheen used on collected badges. */
export const SHEEN = "conic-gradient(from 30deg,#ff5b3a,#ffd23f,#3ee6c1,#2f2bff,#d14bff,#ff5b3a)";

/** Browser UI colour (address bar on phones). */
export const THEME_COLOR = BRAND.blue;

/**
 * Interpretations 2026 is three shows on one campus. Each has its own sub-brand in the Visual
 * Identity Guidelines: a name set in Abolition, a theme, and a palette. The welcome flow asks which
 * one the visitor came for, and the route is built from that show's projects.
 */
export type ExhibitionId = "interim" | "intersections" | "interlude";

export interface Exhibition {
  id: ExhibitionId;
  name: string;
  /** Who is showing, as the save-the-date puts it. */
  cohort: string;
  /** The show's theme line from its poster. */
  theme: string;
  /** Where on campus it is, one line per group of buildings, as the organisers gave it. */
  where: string[];
  /** The buildings it uses, by map id (RAS is Rasa), lit softly on the map for its visitors. */
  buildings: string[];
  /** Card colours from the show's palette page: background, the name, and the small lines. */
  bg: string;
  name_ink: string;
  ink: string;
  /**
   * The show's poster texture with its theme lettering, cropped from the poster page of the
   * guidelines (pattern, type and colours untouched), and the blend the guidelines give it.
   * Interlude's poster sits on black, so it is screened onto the purple card.
   */
  texture: string;
  texture_blend: "normal" | "screen";
  /**
   * The show's poster artwork for the top of its own screen, from the vector files the branding team
   * sent: the theme lettering in its own colour, and the show's line or pattern texture, each with the
   * blend that lays it on the show colour.
   */
  hero: {
    /** Who is showing, line by line, as the show's poster sets it under the name. */
    cohort_lines: string[];
    letters: string;
    /** Paints the lettering solid in this colour, as on the show's poster (else the file's own colour). */
    letters_color?: string;
    letters_blend: "multiply" | "normal";
    letters_opacity: number;
    pattern: string;
    /** Paints a one-colour line texture in this colour, laid over the lettering as on the poster. */
    pattern_color?: string;
    pattern_blend: "screen" | "normal" | "soft-light" | "multiply";
    pattern_opacity: number;
  };
  /**
   * The show's concept note, one string per paragraph, shown after the visitor picks the show and
   * before Guest or Learner. Wording is the organisers'; only the paragraph breaks are ours.
   */
  concept: string[];
  /** True while the note is stand-in copy waiting for the organisers' text. */
  concept_placeholder?: boolean;
}

export const EXHIBITIONS: Exhibition[] = [
  {
    id: "interim",
    name: "Interim",
    cohort: "Year II & III",
    theme: "Out of one’s place",
    where: ["Rooh & Rta: ground floor", "Raqs & Rasa: ground, 1st, 4th & 5th floors"],
    buildings: ["ROOH", "RTA", "RAQS", "RAS"],
    bg: "#E52E82",
    name_ink: "#FFFFFF",
    ink: "#0F1238",
    texture: "/brand/textures/interim.webp",
    texture_blend: "normal",
    hero: {
      // Colours sampled from the Interim poster in the guidelines: crimson lettering, plum lines over it.
      cohort_lines: ["B.Des Year II and III"],
      letters: "/brand/hero/interim-letters.webp",
      letters_color: "#C6063E",
      letters_blend: "normal",
      letters_opacity: 1,
      pattern: "/brand/hero/interim-pattern.webp",
      pattern_color: "#6E0F45",
      pattern_blend: "normal",
      pattern_opacity: 0.55,
    },
    concept: [
      "Interim 2026 comes in a moment when around us, the ground is shifting in various ways. Economic uncertainty weighs over jobs and livelihoods, and a failing monsoon under a strengthening El Niño reminds us how fragile our relationship with land, water and weather has become. In 2026, we also celebrate 30 years of Srishti.",
      "Interim 2026 invited artists and designers to respond to this moment through the lens of their own practice, with a focus on the tension in the title “Out of One’s Place”. We are interested in practices that resist homogeneity and make room for difference and diversity, that grow out of community and collective action, that look at how people adapt to uncertain times, and that treat identity and freedom of expression as things to be practiced with deep conviction.",
      "We are interested in languages of memory: how we remember, what we choose to keep, and who gets to tell the story. The projects on offer this time hope to build dialogues between people, disciplines, generations, and ways of knowing.",
    ],
  },
  {
    id: "intersections",
    name: "Intersections",
    cohort: "FSP, BVOC, PGDP",
    theme: "Journeys across land and water",
    where: ["Rta & Rang: ground floor"],
    buildings: ["RANG", "RTA"],
    bg: "#278D73",
    name_ink: "#E6C328",
    ink: "#FFFFFF",
    texture: "/brand/textures/intersections.webp",
    texture_blend: "normal",
    hero: {
      // The poster's own spelling has "Bacher"; set here as Bachelor.
      cohort_lines: ["Foundation Studies Program (FSP)", "Bachelor of Vocation (BVOC)", "PGDP"],
      letters: "/brand/hero/intersections-letters.webp",
      letters_color: "#187E66",
      letters_blend: "normal",
      letters_opacity: 1,
      pattern: "/brand/hero/intersections-pattern.webp",
      pattern_blend: "normal",
      pattern_opacity: 0.9,
    },
    // Stand-in copy until the organisers send Intersections' note.
    concept: [
      "Intersections 2026 follows journeys across land and water: the routes people, materials and stories take, and what changes along the way.",
      "Students from FSP, BVOC and PGDP show work made in the field and in the studio, at the points where their paths cross.",
    ],
    concept_placeholder: true,
  },
  {
    id: "interlude",
    name: "Interlude",
    cohort: "PG, Masters Year 1",
    theme: "Liminality: the in-between",
    where: ["Rooh & Rta"],
    buildings: ["ROOH", "RTA"],
    bg: "#4B1BD1",
    name_ink: "#FBED21",
    ink: "#FFFFFF",
    texture: "/brand/textures/interlude.webp",
    texture_blend: "screen",
    hero: {
      cohort_lines: ["Master Year I"],
      letters: "/brand/hero/interlude-letters.webp",
      letters_color: "#4E3CA2",
      letters_blend: "normal",
      letters_opacity: 1,
      pattern: "/brand/hero/interlude-pattern.webp",
      pattern_blend: "screen",
      pattern_opacity: 0.8,
    },
    concept: [
      "2026 focuses on the idea of “Liminality: the in-between”, both as a broader concept and in the specific domains offered. Liminality refers to a place, process, or thing that is at a threshold and undergoing a transformation. In this place (or state), things can be said to be in transition, ambiguous, and “in-between”. In-between past and future. In-between the known and the unknown. It is an interstitial state between the old and the new.",
      "This threshold state is often perceived as a place of profound uncertainty and mystery. It can also be considered a state of open-endedness and creative power.",
      "Three mentors are guiding students in three different subthemes on liminality: psychological liminality, artistic liminality, and liminality and void.",
    ],
  },
];

export const EXHIBITION_BY_ID = new Map(EXHIBITIONS.map((e) => [e.id, e]));

export const isExhibition = (x: unknown): x is ExhibitionId =>
  typeof x === "string" && EXHIBITION_BY_ID.has(x as ExhibitionId);

/** A project with no exhibition set is one of the original 35, which are all Interim. */
export const exhibitionOf = (p: { exhibition?: ExhibitionId | null }): ExhibitionId => p.exhibition ?? "interim";

/**
 * The projects a visitor sees and their route is drawn from: only the chosen show's, never another
 * show's. A show with no projects in the catalog (Intersections has no curated route) gets none, and
 * the app tells its visitors where the show is instead (see `openRoute`).
 */
export function projectsFor<P extends { exhibition?: ExhibitionId | null }>(
  projects: P[],
  exhibition: ExhibitionId | null,
): P[] {
  if (!exhibition) return projects;
  return projects.filter((p) => exhibitionOf(p) === exhibition);
}

/**
 * Only Interim sorts its projects into journeys ("Choose your journey"). Interlude and Intersections
 * have no such categories, so their visitors skip that screen and never see journey filters.
 */
export const hasJourneys = (exhibition: ExhibitionId | null | undefined): boolean =>
  !exhibition || exhibition === "interim";

/**
 * A show with no curated route: visitors walk it at their own pace, and the plan, map and projects
 * screens say where it is instead of listing stops.
 */
export const OPEN_ROUTE: Partial<Record<ExhibitionId, { title: string; body: string }>> = {
  intersections: {
    title: "Walk the ground floor of Rta and Rang",
    body: "Intersections has no curated map. The show runs along the ground floor of Rta and Rang: walk through at your own pace and stop wherever you like.",
  },
};
export const openRoute = (exhibition: ExhibitionId | null | undefined) =>
  exhibition ? OPEN_ROUTE[exhibition] : undefined;

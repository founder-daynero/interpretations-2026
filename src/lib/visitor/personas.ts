/** Who's visiting: the first question of the welcome flow. It shapes the wording of the next steps. */

export type VisitorGroup = "parent" | "student" | "industry";
export type PersonaId =
  | "srishti-parent"
  | "prospective-parent"
  | "srishti-student"
  | "mahe-student"
  | "prospective-student"
  | "industry";

export interface Persona {
  label: string;
  group: VisitorGroup;
  /** Line under "Follow your curiosity". */
  intro: string;
  /** Question above the interest cards. */
  q: string;
}

export const PERSONAS: Record<PersonaId, Persona> = {
  "srishti-parent": {
    label: "Srishti parent",
    group: "parent",
    intro: "See what your ward and their batch have been making.",
    q: "What draws you in?",
  },
  "prospective-parent": {
    label: "Future Srishti parent",
    group: "parent",
    intro: "See how learning happens at Srishti, one project at a time.",
    q: "What would you like to see?",
  },
  "srishti-student": {
    label: "Srishti student",
    group: "student",
    intro: "You know the campus. Let’s find where the exhibits are.",
    q: "What draws you in?",
  },
  "mahe-student": {
    label: "MAHE student",
    group: "student",
    intro: "New to this campus? We’ll show you the way.",
    q: "What draws you in?",
  },
  "prospective-student": {
    label: "Future Srishti student",
    group: "student",
    intro: "Get a feel for what you could make here.",
    q: "What would you love to make?",
  },
  industry: {
    label: "Industry professional",
    group: "industry",
    intro: "Scouting for talent or ideas? Start with the fields you care about.",
    q: "Which fields are you scouting?",
  },
};

export const isPersona = (x: unknown): x is PersonaId => typeof x === "string" && x in PERSONAS;

/** How long the visitor has: the number of stops in their journey. */
export const PACES = [
  { stops: 3, title: "A quick look", line: "About 30 minutes · 3 projects" },
  { stops: 5, title: "A little exploring", line: "About an hour · 5 projects" },
  { stops: 7, title: "Time to wander", line: "About 90 minutes · 7 projects" },
] as const;

/** Who's visiting: the first question of the welcome flow. It shapes the wording of the next steps. */

/** The welcome screen offers two: Guest (families, friends, industry) and Learner (students). */
export type VisitorGroup = "guest" | "learner";
export type PersonaId =
  | "srishti-parent"
  | "prospective-parent"
  | "srishti-student"
  | "mahe-student"
  | "prospective-student"
  | "industry"
  | "guest";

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
    group: "guest",
    intro: "See what your ward and their batch have been making.",
    q: "What draws you in?",
  },
  "prospective-parent": {
    label: "Future Srishti parent",
    group: "guest",
    intro: "See how learning happens at Srishti, one project at a time.",
    q: "What would you like to see?",
  },
  "srishti-student": {
    label: "Srishti student",
    group: "learner",
    intro: "You know the campus. Let’s find where the exhibits are.",
    q: "What draws you in?",
  },
  "mahe-student": {
    label: "MAHE student",
    group: "learner",
    intro: "New to this campus? We’ll show you the way.",
    q: "What draws you in?",
  },
  "prospective-student": {
    label: "Future Srishti student",
    group: "learner",
    intro: "Get a feel for what you could make here.",
    q: "What would you love to make?",
  },
  guest: {
    label: "Guest",
    group: "guest",
    intro: "See what Srishti’s students have been making, one project at a time.",
    q: "What would you like to see?",
  },
  industry: {
    label: "Industry professional",
    group: "guest",
    intro: "Scouting for talent or ideas? Start with the fields you care about.",
    q: "Which fields are you scouting?",
  },
};

export const isPersona = (x: unknown): x is PersonaId => typeof x === "string" && x in PERSONAS;

/** How long the visitor has: the number of stops in their journey. */
export const PACES = [
  { stops: 3, title: "A quick look", line: "About 30 minutes" },
  { stops: 5, title: "A little exploring", line: "About an hour" },
  { stops: 7, title: "Time to wander", line: "About 90 minutes" },
] as const;

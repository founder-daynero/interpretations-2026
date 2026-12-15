/**
 * The visitor's own state. Lives in the browser (localStorage) so the app keeps working on weak
 * campus Wi-Fi, and is mirrored to Supabase when it is configured (see sync.ts).
 */
import type { PickReason } from "@/lib/domain/curation";
import type { Preferences } from "@/lib/domain/types";
import type { PersonaId } from "./personas";
import type { ExhibitionId } from "@/lib/domain/exhibitions";
import { FRESH_START } from "./flow";

export interface VisitorState {
  version: 1;
  gate: string | null;
  prefs: Preferences;
  /** Journey picks in pick order (project ids). */
  picks: string[];
  why: Record<string, PickReason | { kind: "event"; eventId: string }>;
  /** Projects whose badge was collected, oldest first. */
  collected: string[];
  /** Projects the visitor marked as done by hand (seen without a badge tap), oldest first. */
  done: string[];
  /** Event ids the visitor is attending. */
  attending: string[];
  /** Picks swapped in for an event: eventId -> { out, in }. Undone if the visitor leaves the event. */
  swaps: Record<string, { out: string; in: string }>;
  /** Short messages about route changes, newest first. */
  notes: string[];
  shared: boolean;
  onboarded: boolean;
  /** Where the journey postcard goes after the show, or null for guests. */
  postcardEmail: string | null;
  /** True once the visitor said not to send the postcard, so signing in later doesn't queue it again. */
  postcardDeclined: boolean;
  /** True once the visitor chose email, Google or guest on the welcome screen. */
  signinDone: boolean;
  /**
   * A building the visitor said they are in ("I'm here" on the map). Overrides the last badge
   * until the next badge tap or gate scan, which clear it.
   */
  here: string | null;
  /** Who's visiting, from the first question of the welcome flow; null until answered or skipped. */
  persona: PersonaId | null;
  /** Which show the visitor came for (Interim, Intersections or Interlude); null until picked or skipped. */
  exhibition: ExhibitionId | null;
  /**
   * Badge collecting is opt-in: null follows the default (on for students, or once a badge is tapped),
   * true or false is the visitor's own choice.
   */
  badges: boolean | null;
}

export const EMPTY_STATE: VisitorState = {
  version: 1,
  gate: null,
  prefs: {},
  picks: [],
  why: {},
  collected: [],
  done: [],
  attending: [],
  swaps: {},
  notes: [],
  shared: false,
  onboarded: false,
  postcardEmail: null,
  postcardDeclined: false,
  signinDone: false,
  here: null,
  persona: null,
  exhibition: null,
  badges: null,
};

const KEY = "interp26-visitor";

export function loadState(): VisitorState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<VisitorState>;
    return parsed.version === 1 ? { ...EMPTY_STATE, ...parsed } : EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
}

export function saveState(s: VisitorState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Private mode or storage full: the app still works for this session.
  }
}

/** Tiny external store so any component can read and update the visitor state. */
type Listener = () => void;
let current: VisitorState = EMPTY_STATE;
let hydrated = false;
const listeners = new Set<Listener>();

export const visitorStore = {
  get: () => current,
  getServer: () => EMPTY_STATE,
  hydrated: () => hydrated,
  hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (FRESH_START) {
      try {
        localStorage.removeItem(KEY);
      } catch {
        // Storage blocked: nothing saved, nothing to forget.
      }
    }
    current = loadState();
    listeners.forEach((l) => l());
  },
  set(update: (s: VisitorState) => VisitorState) {
    current = update(current);
    saveState(current);
    listeners.forEach((l) => l());
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

"use client";
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { buildingPoint, door, gatePoint, projectPosition, type Placed } from "@/lib/domain/campus";
import { clusterWeights, interestScore, JOURNEY_LENGTH, pickJourney } from "@/lib/domain/curation";
import { planRoute, type Plan } from "@/lib/domain/routing";
import { earnedSpecials, points } from "@/lib/domain/badges";
import { projectsFor } from "@/lib/domain/exhibitions";
import type { CampusEvent, Preferences } from "@/lib/domain/types";
import { useCatalog, type ClientCatalog } from "./catalog-context";
import { eventStartMinutes, eventsOnDay, planDay, useShowClock } from "./clock";
import { visitorStore, type VisitorState } from "./state";
import { PERSONAS } from "./personas";
import { track } from "@/lib/analytics";
import { fetchExposure, logGateScan, saveJourney, setAttendance } from "./sync";

export function useVisitor(): VisitorState {
  useEffect(() => visitorStore.hydrate(), []);
  return useSyncExternalStore(visitorStore.subscribe, visitorStore.get, visitorStore.getServer);
}

/** True once the browser state has loaded (avoids flashing the empty state). */
export function useHydrated(): boolean {
  useVisitor();
  return useSyncExternalStore(visitorStore.subscribe, visitorStore.hydrated, () => false);
}

/** Where the visitor is now, and how we know: shown as the "You are here" marker on the maps. */
export interface Here extends Placed {
  /** Short description, e.g. "at Project 12: Soft Machines" or "at the North gate". */
  label: string;
  source: "chosen" | "badge" | "gate" | "unknown";
}

export function whereNow(c: ClientCatalog, s: VisitorState): Here {
  const chosen = s.here ? c.buildings.find((b) => b.id === s.here) : undefined;
  if (chosen) {
    // Stand at the building's courtyard door, where a route in or out starts anyway.
    return { ...buildingPoint(chosen.id, c.buildings), ...door(chosen), label: `in ${chosen.name}`, source: "chosen" };
  }
  const last = s.collected.at(-1);
  const p = last ? c.byId.get(last) : undefined;
  if (p) return { ...projectPosition(p, c), label: `at Project ${p.n}: ${p.title}`, source: "badge" };
  const g = c.gates.find((x) => x.id === s.gate);
  if (g) return { ...gatePoint(g), label: `at the ${g.name}`, source: "gate" };
  const guess = c.gates.find((x) => x.active) ?? c.gates[0];
  return guess
    ? { ...gatePoint(guess), label: `near the ${guess.name}`, source: "unknown" }
    : { x: 0, z: 0, buildingId: null, floor: 0, label: "in the courtyard", source: "unknown" };
}

export function useDayEvents(): CampusEvent[] {
  const c = useCatalog();
  return useMemo(() => eventsOnDay(c.events, planDay(c.events, c.settings), c.settings), [c]);
}

export function usePlan(): { plan: Plan; now: number; live: boolean; from: Here } {
  const c = useCatalog();
  const s = useVisitor();
  const { now, live } = useShowClock(c.settings, c.events);
  const dayEvents = useDayEvents();
  return useMemo(() => {
    const from = whereNow(c, s);
    const cw = clusterWeights(c.projects, c.clusters);
    const remaining = s.picks
      .filter((id) => !s.collected.includes(id))
      .map((id) => c.byId.get(id))
      .filter((p) => p !== undefined);
    const events = dayEvents.filter((e) => s.attending.includes(e.id) && !e.cancelled);
    const score = Object.fromEntries(remaining.map((p) => [p.id, interestScore(p, s.prefs, cw)]));
    const plan = planRoute({
      catalog: c,
      remaining,
      events,
      from,
      now,
      eventStart: (e) => eventStartMinutes(e, c.settings),
      score,
    });
    return { plan, now, live, from };
  }, [c, s, now, live, dayEvents]);
}

/**
 * The digital scrapbook (mascot badges) is for students: on when a student says yes on the scrapbook
 * page of the welcome, or for anyone who taps a mascot anyway. Everyone else gets the plain guide.
 */
export function badgesOn(s: VisitorState): boolean {
  // The scrapbook is Interim's: Interlude and Intersections visitors never collect badges.
  if (s.exhibition && s.exhibition !== "interim") return false;
  if (s.badges !== null) return s.badges;
  return (s.persona !== null && PERSONAS[s.persona]?.group === "learner") || s.collected.length > 0;
}
export function useBadgesOn(): boolean {
  return badgesOn(useVisitor());
}

export function useProgress() {
  const c = useCatalog();
  const s = useVisitor();
  return useMemo(() => {
    const progress = { collected: s.collected, picks: s.picks, attendedEvents: s.attending.length, shared: s.shared };
    const ids = c.projects.map((p) => p.id);
    return {
      points: points(progress, ids),
      specials: earnedSpecials(progress, ids),
      visitedPicks: s.picks.filter((id) => s.collected.includes(id)).length,
    };
  }, [c, s]);
}

export function useActions() {
  const c = useCatalog();

  const setBadges = useCallback((on: boolean) => {
    visitorStore.set((s) => ({ ...s, badges: on }));
  }, []);

  const setGate = useCallback((gate: string, log = true) => {
    visitorStore.set((s) => ({ ...s, gate, here: null }));
    if (log) {
      void logGateScan(gate);
      track({ name: "gate_scanned", gate });
    }
  }, []);

  const buildJourney = useCallback(
    /**
     * `count` is the number of stops (the visitor's pace, 7 by default). `first` is a project that must
     * be in the journey, such as a parent's child's project; the rest are picked around it.
     */
    async (prefs: Preferences, opts: { count?: number; first?: string } = {}) => {
      const exposure = await fetchExposure();
      const s = visitorStore.get();
      const seed = s.gate ?? "visitor";
      const first = opts.first ? c.byId.get(opts.first) : undefined;
      const count = opts.count ?? JOURNEY_LENGTH;
      const picks = pickJourney(projectsFor(c.projects, s.exhibition), prefs, {
        clusters: c.clusters,
        exposure,
        lambda: c.settings.fairnessLambda,
        seed: seed + JSON.stringify(prefs) + Date.now(),
        exclude: first ? [...s.collected, first.id] : s.collected,
        count: first ? count - 1 : count,
      });
      if (first) {
        picks.ids.unshift(first.id);
        picks.why[first.id] = { kind: "match", clusters: first.clusters };
      }
      visitorStore.set((st) => ({
        ...st,
        prefs,
        picks: picks.ids,
        why: picks.why,
        swaps: {},
        notes: [],
        onboarded: true,
      }));
      void saveJourney(picks.ids, picks.why, prefs);
      const v = Object.values(prefs);
      track({
        name: "journey_built",
        likes: v.filter((x) => x === "like").length,
        skips: v.filter((x) => x === "skip").length,
        favourites: v.filter((x) => x === "love").length,
      });
    },
    [c],
  );

  /** Attend or leave an event. Attending may swap the weakest stop for a matching project next to the event. */
  const toggleAttend = useCallback(
    (eventId: string) => {
      const e = c.eventById.get(eventId);
      if (!e) return;
      const cw = clusterWeights(c.projects, c.clusters);
      visitorStore.set((s) => {
        const on = s.attending.includes(eventId);
        if (on) {
          const swap = s.swaps[eventId];
          const swaps = { ...s.swaps };
          delete swaps[eventId];
          let picks = s.picks;
          const notes = [...s.notes];
          if (swap && !s.collected.includes(swap.in)) {
            picks = picks.map((x) => (x === swap.in ? swap.out : x));
            notes.unshift(`You left ${e.title}, so ${c.byId.get(swap.out)?.title} is back in your journey.`);
          }
          return { ...s, attending: s.attending.filter((x) => x !== eventId), swaps, picks, notes: notes.slice(0, 3) };
        }
        const notes = [...s.notes];
        let picks = s.picks;
        let why = s.why;
        const swaps = { ...s.swaps };
        const rel = (id: string) => {
          const p = c.byId.get(id);
          return p ? interestScore(p, s.prefs, cw) : 0;
        };
        const candidate = c.projects
          .filter((p) => p.buildingId === e.buildingId && !s.picks.includes(p.id) && !s.collected.includes(p.id))
          .map((p) => ({
            p,
            score: p.clusters.filter((k) => e.clusters.includes(k)).length + interestScore(p, s.prefs, cw),
          }))
          .sort((a, b) => b.score - a.score)[0];
        const worst = s.picks.filter((id) => !s.collected.includes(id)).sort((a, b) => rel(a) - rel(b))[0];
        if (candidate && worst && candidate.score > rel(worst) && candidate.score > 0) {
          picks = picks.map((x) => (x === worst ? candidate.p.id : x));
          why = { ...why, [candidate.p.id]: { kind: "event", eventId } };
          swaps[eventId] = { out: worst, in: candidate.p.id };
          notes.unshift(
            `Swapped ${c.byId.get(worst)?.title} for ${candidate.p.title}: it's in the same building as ${e.title} and shares its topics.`,
          );
        }
        return { ...s, attending: [...s.attending, eventId], picks, why, swaps, notes: notes.slice(0, 3) };
      });
      const attending = visitorStore.get().attending.includes(eventId);
      void setAttendance(eventId, attending);
      track({ name: "event_attend", attending });
    },
    [c],
  );

  const markCollected = useCallback((projectId: string) => {
    visitorStore.set((s) =>
      s.collected.includes(projectId)
        ? { ...s, here: null }
        : { ...s, collected: [...s.collected, projectId], here: null },
    );
  }, []);

  /** "I'm here": the visitor says which building they are in, or null to go back to the last badge. */
  const setHere = useCallback((buildingId: string | null) => visitorStore.set((s) => ({ ...s, here: buildingId })), []);

  const markShared = useCallback(() => visitorStore.set((s) => ({ ...s, shared: true })), []);

  const reset = useCallback(
    () => visitorStore.set((s) => ({ ...s, picks: [], why: {}, swaps: {}, notes: [], onboarded: false })),
    [],
  );

  return { setGate, buildJourney, toggleAttend, markCollected, markShared, setHere, setBadges, reset };
}

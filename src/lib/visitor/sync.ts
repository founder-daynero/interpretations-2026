"use client";
/**
 * Mirrors visitor actions to Supabase. Every visitor gets an anonymous Supabase session the first
 * time they need one; signing in with Google or email later keeps the same user id, so badges stay.
 * In demo mode (no Supabase env) every function resolves without doing anything.
 */
import { supabaseBrowser } from "@/lib/supabase/browser";

let sessionPromise: Promise<string | null> | null = null;

/** Returns the Supabase user id, starting an anonymous session if needed. */
export function ensureSession(): Promise<string | null> {
  const db = supabaseBrowser();
  if (!db) return Promise.resolve(null);
  sessionPromise ??= (async () => {
    const { data } = await db.auth.getSession();
    if (data.session) return data.session.user.id;
    const { data: anon, error } = await db.auth.signInAnonymously();
    if (error) {
      console.warn("anonymous sign-in failed", error.message);
      sessionPromise = null;
      return null;
    }
    return anon.user?.id ?? null;
  })();
  return sessionPromise;
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T | null> {
  const db = supabaseBrowser();
  if (!db || !(await ensureSession())) return null;
  const { data, error } = await db.rpc(fn, args);
  if (error) {
    console.warn(`${fn} failed`, error.message);
    return null;
  }
  return data as T;
}

export const logGateScan = (gate: string) => rpc("log_gate_scan", { p_gate: gate });

export const saveJourney = (picks: string[], why: unknown, prefs: unknown) =>
  rpc<string>("save_journey", { p_picks: picks, p_why: why, p_prefs: prefs });

export type BadgeStatus = "collected" | "already" | "too_soon_after_gate" | "too_fast" | "invalid";
export async function collectBadge(
  token: string,
): Promise<{ status: BadgeStatus; projectN: number | null; waitSeconds: number } | null> {
  const rows = await rpc<{ status: BadgeStatus; project_n: number | null; wait_seconds: number }[]>("collect_badge", {
    p_token: token,
  });
  const row = rows?.[0];
  return row ? { status: row.status, projectN: row.project_n, waitSeconds: row.wait_seconds } : null;
}

/** Live per-project journey counts for footfall balancing. Empty in demo mode. */
export async function fetchExposure(): Promise<Record<string, number>> {
  const db = supabaseBrowser();
  if (!db) return {};
  const { data, error } = await db.rpc("journey_exposure");
  if (error || !data) return {};
  return Object.fromEntries(
    (data as { project_id: string; journeys: number }[]).map((r) => [r.project_id, Number(r.journeys)]),
  );
}

/** Badges already stored for this user (for example after signing in on a new phone). */
export async function fetchCollected(): Promise<number[]> {
  const db = supabaseBrowser();
  if (!db || !(await ensureSession())) return [];
  const { data } = await db.from("badge_scans").select("project_n").order("scanned_at");
  return (data ?? []).map((r: { project_n: number }) => r.project_n);
}

export async function setAttendance(eventId: string, attending: boolean): Promise<void> {
  const db = supabaseBrowser();
  const uid = db && (await ensureSession());
  if (!db || !uid) return;
  if (attending) await db.from("event_attendance").upsert({ visitor_id: uid, event_id: eventId });
  else await db.from("event_attendance").delete().eq("event_id", eventId).eq("visitor_id", uid);
}

export async function recordShare(projectN: number, channel: string): Promise<void> {
  const db = supabaseBrowser();
  const uid = db && (await ensureSession());
  if (!db || !uid) return;
  await rpc("ensure_visitor", {});
  await db.from("shares").insert({ visitor_id: uid, project_n: projectN, channel });
  await db.from("visitors").update({ shared: true }).eq("id", uid);
}

/**
 * Saves what goes on the visitor's postcard (the projects they saw, the show they came for and the journeys
 * they love) and resolves to the secret token of their postcard page. Null in demo mode or offline.
 */
export const myPostcard = (seen: string[], exhibition: string | null, interests: string[]) =>
  rpc<string>("my_postcard", { p_seen: seen, p_exhibition: exhibition, p_interests: interests });

/** The visitor's help request: the code and colour the crew look for. Null offline or in demo mode. */
export type HelpColour = "pink" | "green" | "purple" | "yellow" | "blue";
export async function requestHelp(page: string, exhibition: string | null) {
  const rows = await rpc<{ code: string; colour: HelpColour; created_at: string }[]>("request_help", {
    p_page: page.slice(0, 200),
    p_exhibition: exhibition,
  });
  return rows?.[0] ?? null;
}
export const cancelHelp = () => rpc("cancel_help", {});
/** Whether a crew member has picked up the visitor's request. */
export async function myHelp() {
  const rows = await rpc<{ code: string; handled: boolean }[]>("my_help", {});
  return rows?.[0] ?? null;
}

import "server-only";
import { getCatalog } from "@/lib/catalog";
import { BTS_PROJECT_ID } from "@/lib/domain/badges";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { PostcardData } from "./types";
import { composePostcard } from "./compose";

const TOKEN = /^[0-9a-f]{24}$/;

/** Long date in the show's time zone, e.g. "18 December 2026". */
export const showDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

/** Loads a postcard by its secret token. Null if the token is unknown or the server key isn't set. */
export async function loadPostcard(token: string): Promise<PostcardData | null> {
  if (!TOKEN.test(token)) return null;
  // The sample postcard (made-up visit) is served live too, so organisers can preview it.
  if (token === DEMO_TOKEN) return demoPostcard();
  const db = supabaseAdmin();
  if (!db) return null;
  const { data: card } = await db
    .from("postcards")
    .select("visitor_id, token, created_at, seen, exhibition, interests, name")
    .eq("token", token)
    .maybeSingle();
  if (!card) return null;
  return buildPostcard(card);
}

interface PostcardRow {
  visitor_id: string;
  token: string;
  created_at: string;
  seen: string[] | null;
  exhibition: string | null;
  interests: string[] | null;
  name: string | null;
}

/**
 * Only what the visitor saw goes on the postcard: the projects they marked as done (sent from the phone
 * when they open it) and every badge they collected from a mascot QR code or an NFC tag.
 */
export async function buildPostcard(card: PostcardRow): Promise<PostcardData | null> {
  const db = supabaseAdmin();
  if (!db) return null;
  const [c, scans, visitor] = await Promise.all([
    getCatalog(),
    db.from("badge_scans").select("project_n, scanned_at").eq("visitor_id", card.visitor_id).order("scanned_at"),
    db.from("visitors").select("entry_gate, created_at").eq("id", card.visitor_id).maybeSingle(),
  ]);
  const rows = (scans.data ?? []) as { project_n: number; scanned_at: string }[];
  const byN = new Map(c.projects.map((p) => [p.n, p]));
  const tapped = rows.flatMap((r) => byN.get(r.project_n)?.id ?? []);
  const firstScan = rows[0]?.scanned_at;
  const when = firstScan ?? visitor.data?.created_at ?? card.created_at;
  const gate = c.gates.find((g) => g.id === visitor.data?.entry_gate)?.name ?? null;
  return composePostcard(c, {
    token: card.token,
    seen: [...(card.seen ?? []), ...tapped],
    collected: new Set(tapped),
    exhibition: card.exhibition,
    interests: card.interests ?? [],
    name: card.name,
    date: showDate(when),
    gate,
  });
}

/** /postcard/000000000000000000000000 shows a sample postcard with a made-up visit, for previews. */
export const DEMO_TOKEN = "0".repeat(24);

export async function demoPostcard(): Promise<PostcardData> {
  const c = await getCatalog();
  const picks = c.projects.filter((p, i) => i % 5 === 0 && p.id !== BTS_PROJECT_ID).slice(0, 7);
  return composePostcard(c, {
    token: DEMO_TOKEN,
    seen: picks.map((p) => p.id),
    collected: new Set(picks.slice(0, 4).map((p) => p.id)),
    exhibition: "interim",
    interests: c.clusters.slice(0, 2).map((k) => k.id),
    name: "Asha",
    date: "18 December 2026",
    gate: c.gates[0]?.name ?? null,
  });
}

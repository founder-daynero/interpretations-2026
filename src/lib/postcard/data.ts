import "server-only";
import { getCatalog } from "@/lib/catalog";
import { mascotSrc, mascotSvg } from "@/lib/mascot";
import type { Cluster, Project } from "@/lib/domain/types";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { PostcardData } from "./types";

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
  // The sample postcard (made-up journey) is served live too, so organisers can preview and test-send it.
  if (token === DEMO_TOKEN) return demoPostcard();
  const db = supabaseAdmin();
  if (!db) return null;
  const { data: card } = await db
    .from("postcards")
    .select("visitor_id, email, token, consented_at")
    .eq("token", token)
    .maybeSingle();
  if (!card) return null;
  return buildPostcard(card);
}

export async function buildPostcard(card: {
  visitor_id: string;
  email: string;
  token: string;
  consented_at: string;
}): Promise<PostcardData | null> {
  const db = supabaseAdmin();
  if (!db) return null;
  const [c, journey, scans, visitor] = await Promise.all([
    getCatalog(),
    db
      .from("journeys")
      .select("picks, created_at")
      .eq("visitor_id", card.visitor_id)
      .order("active", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    db.from("badge_scans").select("project_n, scanned_at").eq("visitor_id", card.visitor_id).order("scanned_at"),
    db.from("visitors").select("entry_gate, created_at").eq("id", card.visitor_id).maybeSingle(),
  ]);
  const byN = new Map(c.projects.map((p) => [p.n, p]));
  const byId = new Map(c.projects.map((p) => [p.id, p]));
  const building = (id: string) => c.buildings.find((b) => b.id === id)?.name ?? "";
  const collected = new Set((scans.data ?? []).map((r: { project_n: number }) => r.project_n));
  const picks: string[] = journey.data?.picks ?? [];
  const stops = picks.flatMap((id) => {
    const p = byId.get(id);
    return p ? [{ n: p.n, title: p.title, building: building(p.buildingId), collected: collected.has(p.n) }] : [];
  });
  const badges = [...collected].flatMap((n) => {
    const p = byN.get(n);
    if (!p) return [];
    const image = postcardMascot(p, c.clusters);
    return [{ n, title: p.title, image }];
  });
  const firstScan = (scans.data ?? [])[0] as { scanned_at: string } | undefined;
  const when = firstScan?.scanned_at ?? journey.data?.created_at ?? visitor.data?.created_at ?? card.consented_at;
  const gate = c.gates.find((g) => g.id === visitor.data?.entry_gate)?.name ?? null;
  return { token: card.token, email: card.email, date: showDate(when), gate, stops, badges };
}

/** /postcard/000000000000000000000000 shows a sample postcard with a made-up journey, for previews and test sends. */
export const DEMO_TOKEN = "0".repeat(24);

export async function demoPostcard(): Promise<PostcardData> {
  const c = await getCatalog();
  const picks = c.projects.filter((_, i) => i % 5 === 0).slice(0, 7);
  const building = (id: string) => c.buildings.find((b) => b.id === id)?.name ?? "";
  return {
    token: DEMO_TOKEN,
    email: "visitor@example.com",
    date: "18 December 2026",
    gate: c.gates[0]?.name ?? null,
    stops: picks.map((p, i) => ({ n: p.n, title: p.title, building: building(p.buildingId), collected: i < 5 })),
    badges: picks.slice(0, 5).map((p) => ({
      n: p.n,
      title: p.title,
      image: postcardMascot(p, c.clusters),
    })),
  };
}

/**
 * The mascot for the postcard image. Drawn mascots use their PNG copy in public/mascots/card (the image
 * renderer can't read WebP); the card route makes the site-relative path absolute. Projects without a
 * drawn mascot get the generated placeholder.
 */
function postcardMascot(p: Project, clusters: Cluster[]): string {
  if (p.mascotUrl) return p.mascotUrl;
  const drawn = mascotSrc(p);
  if (drawn) return `/mascots/card/${p.n}.png`;
  return `data:image/svg+xml;base64,${Buffer.from(mascotSvg(p, clusters, 120)).toString("base64")}`;
}

import { BTS_PROJECT_ID } from "@/lib/domain/badges";
import { EXHIBITIONS } from "@/lib/domain/exhibitions";
import type { Building, Cluster, Project } from "@/lib/domain/types";
import { mascotSrc, mascotSvg } from "@/lib/mascot";
import type { PostcardData } from "./types";

/** Puts the postcard together from the catalogue and what the visitor saw. Also used for the sample. */
export function composePostcard(
  c: { projects: Project[]; buildings: Building[]; clusters: Cluster[] },
  v: {
    token: string;
    seen: string[];
    collected: Set<string>;
    exhibition: string | null;
    interests: string[];
    name: string | null;
    date: string;
    gate: string | null;
  },
): PostcardData {
  const byId = new Map(c.projects.map((p) => [p.id, p]));
  const seen = [...new Set(v.seen)].flatMap((id) => (id === BTS_PROJECT_ID ? [] : (byId.get(id) ?? [])));
  const building = (id: string) => c.buildings.find((b) => b.id === id)?.name ?? "";
  const clusterName = (id: string) => c.clusters.find((k) => k.id === id)?.name;
  // The journey most of their stops belong to; ties go to the one they saw first.
  const tally = new Map<string, number>();
  for (const p of seen) for (const k of p.clusters) tally.set(k, (tally.get(k) ?? 0) + 1);
  const top = [...tally].sort((a, b) => b[1] - a[1])[0]?.[0];
  return {
    token: v.token,
    name: v.name,
    exhibition: EXHIBITIONS.find((e) => e.id === v.exhibition)?.name ?? null,
    date: v.date,
    gate: v.gate,
    stops: seen.map((p) => ({
      n: p.n,
      title: p.title,
      building: building(p.buildingId),
      collected: v.collected.has(p.id),
    })),
    badges: seen.map((p) => ({ n: p.n, title: p.title, image: postcardMascot(p, c.clusters) })),
    collected: seen.filter((p) => v.collected.has(p.id)).length,
    buildings: new Set(seen.map((p) => p.buildingId)).size,
    topJourney: top ? (clusterName(top) ?? null) : null,
    interests: v.interests.flatMap((id) => clusterName(id) ?? []),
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

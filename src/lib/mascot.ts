/**
 * Placeholder mascots, generated from the project id in its cluster colours, until the branding
 * class delivers the 35 real mascots (projects.mascot_url). Output is a trusted SVG string: it only
 * contains numbers and colours from the catalogue.
 */
import { hash, rng } from "@/lib/domain/random";
import type { Cluster, Project } from "@/lib/domain/types";
import { BRAND } from "@/lib/theme";

const SAFE_COLOR = /^#[0-9a-fA-F]{3,8}$/;

export function mascotSvg(p: Project, clusters: Cluster[], size = 120): string {
  const color = (i: number) => {
    const c = clusters.find((x) => x.id === (p.clusters[i] ?? p.clusters[0]))?.color ?? BRAND.tint;
    return SAFE_COLOR.test(c) ? c : BRAND.tint;
  };
  const r = rng(hash(p.id + "Project " + p.n));
  const c = color(0);
  const c2 = color(1);
  const cx = 60;
  const cy = 66;
  const pts: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = 32 * (0.86 + r() * 0.28);
    pts.push([cx + Math.cos(a) * rr * 1.06, cy + Math.sin(a) * rr * 0.94]);
  }
  const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = "M" + mid(pts[7], pts[0]).join(" ");
  for (let i = 0; i < 8; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % 8];
    d += ` Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${mid(a, b)
      .map((v) => v.toFixed(1))
      .join(" ")}`;
  }
  const ne = 1 + Math.floor(r() * 3);
  const feat = Math.floor(r() * 3);
  let eyes = "";
  for (let i = 0; i < ne; i++) {
    const x = cx + (i - (ne - 1) / 2) * 15;
    const y = cy - 8 + (ne === 3 && i === 1 ? -5 : 0);
    const px = x + (r() - 0.5) * 3;
    eyes += `<circle cx="${x}" cy="${y}" r="7" fill="#fff"/><circle cx="${px.toFixed(1)}" cy="${y + 1}" r="3.6" fill="#121218"/>`;
  }
  const top = Math.min(...pts.map((q) => q[1]));
  const f =
    feat === 0
      ? `<path d="M${cx} ${top + 4} L${cx + 6} ${top - 14}" stroke="#121218" stroke-width="3"/><circle cx="${cx + 6}" cy="${top - 16}" r="6" fill="${c2}" stroke="#121218" stroke-width="2"/>`
      : feat === 1
        ? `<path d="M${cx - 24} ${top + 12} l-6 -20 l18 10Z M${cx + 24} ${top + 12} l6 -20 l-18 10Z" fill="${c2}" stroke="#121218" stroke-width="2" stroke-linejoin="round"/>`
        : `<path d="M${cx} ${top + 4} q-14 -22 6 -24 q4 14 -6 24Z" fill="${c2}" stroke="#121218" stroke-width="2"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true"><ellipse cx="60" cy="106" rx="30" ry="5" fill="#121218" opacity=".15"/>${f}<rect x="${cx - 16}" y="95" width="10" height="10" rx="4" fill="#121218"/><rect x="${cx + 6}" y="95" width="10" height="10" rx="4" fill="#121218"/><path d="${d}Z" fill="${c}" stroke="#121218" stroke-width="2.5"/><ellipse cx="${cx - 14}" cy="${cy - 20}" rx="9" ry="5" fill="#fff" opacity=".45"/>${eyes}<path d="M${cx - 7} ${cy + 10} q7 7 14 0" stroke="#121218" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="${cx - 20}" cy="${cy + 6}" r="4" fill="${c2}" opacity=".8"/><circle cx="${cx + 20}" cy="${cy + 6}" r="4" fill="${c2}" opacity=".8"/></svg>`;
}

/**
 * Projects with a finished mascot from the branding class, served from public/mascots/<n>.webp. The rest
 * keep the generated placeholder until theirs arrives; projects.mascot_url in the admin overrides both.
 */
const DRAWN = new Set([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 27, 29, 30, 31, 32, 33, 35,
]);

export function mascotSrc(project: Project): string | null {
  return project.mascotUrl ?? (DRAWN.has(project.n) ? `/mascots/${project.n}.webp` : null);
}

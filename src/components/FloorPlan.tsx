"use client";
/**
 * One floor of RAQS or RAS, redrawn in the map's colours: sage ground, white floor, ink walls, the pink block
 * outline, grey cores, hatched cut outs, and yellow rooms where something is on. Projects show as pink pins
 * with their number; the visitor's own stops get a yellow ring.
 */
import { useId } from "react";
import { FLOOR_PLANS, type PlanPart } from "@/lib/domain/floorplans";
import type { Project } from "@/lib/domain/types";

const inBox = (x: number, y: number, p: PlanPart) => x >= p.box[0] && x <= p.box[2] && y >= p.box[1] && y <= p.box[3];

// A label too wide for its room breaks over two lines, at the space nearest its middle.
function lines(label: string, width: number, size: number): string[] {
  if (label.length * size * 0.58 <= width - 12 || !label.includes(" ")) return [label];
  const mid = label.length / 2;
  let cut = -1;
  for (let i = 0; i < label.length; i++)
    if (label[i] === " " && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
  return [label.slice(0, cut), label.slice(cut + 1)];
}

export function FloorPlan({
  buildingId,
  floor,
  projects,
  picks = [],
}: {
  buildingId: string;
  floor: number;
  /** The catalogue's projects: a pin shows only while its project is still on this floor of this building. */
  projects: Project[];
  /** Project ids in the visitor's plan, ringed in yellow. */
  picks?: string[];
}) {
  const uid = useId().replace(/:/g, "");
  const plan = FLOOR_PLANS[`${buildingId}-${floor}`];
  if (!plan) return null;
  const [x0, y0, x1, y1] = plan.box;
  const pad = 8;
  const pins = plan.pins
    .map(([n, x, y]) => ({ p: projects.find((q) => q.n === n && !q.exhibition), x, y }))
    .filter(
      (q): q is { p: Project; x: number; y: number } => !!q.p && q.p.buildingId === buildingId && q.p.floor === floor,
    );
  const lit = new Set(plan.alsoInUse ?? []);
  plan.parts.forEach((part, i) => {
    if (part.kind !== "c" && part.kind !== "v" && pins.some((q) => inBox(q.x, q.y, part))) lit.add(i);
  });
  // A pin sits in the middle of its room, below the room's number and name.
  const spot = (x: number, y: number) => {
    const room = plan.parts.find((r) => r.kind !== "c" && r.kind !== "v" && inBox(x, y, r));
    if (!room) return { x, y };
    const [ax, ay, bx, by] = room.box;
    return { x: (ax + bx) / 2, y: Math.min(Math.max((ay + by) / 2, ay + (room.number ? 84 : 48)), by - 20) };
  };
  const names = pins.map((q) => `${q.p.n}. ${q.p.title}`).join(", ");
  return (
    <svg
      viewBox={`${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`}
      className="block h-auto w-full"
      role="img"
      aria-label={`${buildingId}, ${floor === 0 ? "ground floor" : `floor ${floor}`}${names ? `: ${names}` : ""}`}
      data-testid="floor-plan"
    >
      <defs>
        <pattern id={`cut-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#cfdcb9" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="#a9bd8c" strokeWidth="3" />
        </pattern>
        <pattern id={`open-${uid}`} width="9" height="9" patternUnits="userSpaceOnUse">
          <rect width="9" height="9" fill="#ffffff" />
          <circle cx="4.5" cy="4.5" r="1.2" fill="#c9cfbf" />
        </pattern>
      </defs>
      <rect x={x0 - pad} y={y0 - pad} width={x1 - x0 + pad * 2} height={y1 - y0 + pad * 2} fill="#edf0e8" />
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="#f7f7f2" />
      {plan.parts.map((part, i) => {
        const [ax, ay, bx, by] = part.box;
        const w = bx - ax;
        const h = by - ay;
        const fill =
          part.kind === "v"
            ? `url(#cut-${uid})`
            : part.kind === "c"
              ? "#d4d9cc"
              : lit.has(i)
                ? "#fbed21"
                : part.kind === "t"
                  ? `url(#open-${uid})`
                  : "#ffffff";
        return (
          <g key={i}>
            <rect
              x={ax}
              y={ay}
              width={w}
              height={h}
              fill={fill}
              stroke="#111111"
              strokeWidth={part.kind === "v" ? 0 : 2.2}
            />
            {part.number && (
              <text
                x={ax + 8}
                y={ay + 30}
                fontFamily="var(--font-heading), Anton, sans-serif"
                fontSize="24"
                fill="#111111"
              >
                {part.number}
              </text>
            )}
            {part.label && (
              <text
                x={part.kind === "c" ? ax + w / 2 : ax + 8}
                y={part.kind === "c" ? ay + h / 2 + 5 : ay + (part.number ? 52 : 26)}
                textAnchor={part.kind === "c" ? "middle" : "start"}
                fontSize={part.kind === "c" ? 12 : 13}
                fontWeight={600}
                fill={part.kind === "c" ? "#5d5d57" : "#111111"}
              >
                {lines(part.label, w, part.kind === "c" ? 12 : 13).map((line, k, all) => (
                  <tspan
                    key={k}
                    x={part.kind === "c" ? ax + w / 2 : ax + 8}
                    dy={k === 0 ? (part.kind === "c" ? `${-(all.length - 1) * 0.6}em` : 0) : "1.2em"}
                  >
                    {line}
                  </tspan>
                ))}
              </text>
            )}
          </g>
        );
      })}
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="none" stroke="#e52e82" strokeWidth={7} />
      {pins.map(({ p, x, y }) => {
        const at = spot(x, y);
        const mine = picks.includes(p.id);
        return (
          <g key={p.id} transform={`translate(${at.x} ${at.y})`}>
            <title>{`${p.n}. ${p.title}`}</title>
            {mine && <circle r={26} fill="#fbed21" stroke="#111111" strokeWidth={2} />}
            <circle r={19} fill="#e52e82" stroke="#111111" strokeWidth={3} />
            <text textAnchor="middle" y={7} fontWeight={600} fontSize={19} fill="#ffffff">
              {p.n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

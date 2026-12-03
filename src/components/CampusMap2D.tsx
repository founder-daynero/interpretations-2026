"use client";
import type { CSSProperties } from "react";
/**
 * Flat SVG campus plan. Always available: it is the accessible fallback when WebGL is off or the
 * 3D map can't load, and it works with keyboard and screen readers.
 */
import { COURTYARD, LANDMARKS } from "@/lib/domain/seed";
import { projectPosition } from "@/lib/domain/campus";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { usePlan, useVisitor } from "@/lib/visitor/hooks";
import { routeGeometry } from "@/lib/visitor/route-geometry";

const toDeg = (r: number) => (-r * 180) / Math.PI;

/**
 * The campus plan in the v1.11 guide's look: a pale sage plate with white buildings with pink
 * outlines, the route in yellow on a dark green casing so it reads on the light ground, "You are
 * here" in pink. The shared tokens are re-pointed for this drawing only.
 */
export const MAP_COLOURS = {
  "--panel": "#edf0e8",
  "--line": "#d4d9cc",
  "--muted": "#666660",
  "--ink": "#111111",
  "--bg": "#ffffff",
  "--coral": "#fbed21",
  "--ok": "#0f7a45",
  "--here": "#e52e82",
  "--casing": "#18352b",
} as CSSProperties;

export function CampusMap2D({
  showAll = true,
  onSelectProject,
  onSelectBuilding,
  className = "",
}: {
  showAll?: boolean;
  onSelectProject?: (id: string) => void;
  onSelectBuilding?: (id: string) => void;
  className?: string;
}) {
  const c = useCatalog();
  const s = useVisitor();
  const { plan, from } = usePlan();
  const { stops, legs } = routeGeometry(plan, from, c);
  const xs = [...c.buildings.flatMap((b) => [b.x - b.w, b.x + b.w]), ...c.gates.flatMap((g) => g.path.map((p) => p.x))];
  const zs = [...c.buildings.flatMap((b) => [b.z - b.d, b.z + b.d]), ...c.gates.flatMap((g) => g.path.map((p) => p.z))];
  const pad = 9;
  const minX = Math.min(...xs) - pad;
  const minZ = Math.min(...zs) - pad;
  const w = Math.max(...xs) + pad - minX;
  const h = Math.max(...zs) + pad - minZ;
  const pinned = new Set(stops.map((x) => x.id));

  return (
    <svg
      viewBox={`${minX} ${minZ} ${w} ${h}`}
      className={`h-auto w-full ${className}`}
      style={MAP_COLOURS}
      role="img"
      aria-label={`Campus plan. You are ${from.label}. ${stops.length} stops on your route.`}
    >
      <rect x={minX} y={minZ} width={w} height={h} fill="var(--panel)" />
      <ellipse cx={COURTYARD.x} cy={COURTYARD.z} rx={COURTYARD.rx} ry={COURTYARD.rz} fill="var(--line)" />
      <text x={0} y={0.8} textAnchor="middle" fontSize={2.2} fill="var(--muted)">
        Courtyard
      </text>
      {LANDMARKS.map((l) => (
        <g key={l.id} transform={`translate(${l.x} ${l.z}) rotate(${toDeg(l.rotation)})`}>
          <rect x={-l.w / 2} y={-l.d / 2} width={l.w} height={l.d} fill="var(--line)" rx={0.5} />
          <text y={0.6} textAnchor="middle" fontSize={1.6} fill="var(--muted)">
            {l.name}
          </text>
        </g>
      ))}
      {c.gates
        .filter((g) => g.active)
        .map((g) => (
          <g key={g.id}>
            <polyline
              points={g.path.map((p) => `${p.x},${p.z}`).join(" ")}
              fill="none"
              stroke="var(--muted)"
              strokeWidth={0.4}
              strokeDasharray={g.confirmed ? undefined : "1 1"}
            />
            <circle
              cx={g.path[0].x}
              cy={g.path[0].z}
              r={1.2}
              fill={g.id === s.gate ? "var(--coral)" : "var(--muted)"}
            />
            <text x={g.path[0].x} y={g.path[0].z - 1.8} textAnchor="middle" fontSize={1.8} fill="var(--ink)">
              {g.name}
              {g.confirmed ? "" : " (?)"}
            </text>
          </g>
        ))}
      {c.buildings.map((b) => (
        <g
          key={b.id}
          transform={`translate(${b.x} ${b.z}) rotate(${toDeg(b.rotation)})`}
          onClick={() => onSelectBuilding?.(b.id)}
          style={{ cursor: onSelectBuilding ? "pointer" : undefined }}
        >
          <rect
            x={-b.w / 2}
            y={-b.d / 2}
            width={b.w}
            height={b.d}
            fill="#ffffff"
            stroke="var(--here)"
            strokeWidth={0.6}
          />
          <text
            y={-b.d / 2 + 3.2}
            textAnchor="middle"
            fontSize={3}
            fill="#000000"
            style={{ fontFamily: "var(--font-heading), sans-serif" }}
          >
            {b.name}
          </text>
        </g>
      ))}
      {showAll &&
        c.projects
          .filter((p) => !pinned.has(p.id))
          .map((p) => {
            const q = projectPosition(p, c);
            const got = s.collected.includes(p.id);
            return (
              <circle
                key={p.id}
                cx={q.x}
                cy={q.z}
                r={0.9}
                fill={got ? "var(--ok)" : "var(--muted)"}
                opacity={0.6}
                onClick={() => onSelectProject?.(p.id)}
                style={{ cursor: onSelectProject ? "pointer" : undefined }}
              >
                <title>{p.title}</title>
              </circle>
            );
          })}
      {legs.map((leg, i) => (
        <polyline
          key={`casing-${i}`}
          points={leg.map((p) => `${p.x},${p.z}`).join(" ")}
          fill="none"
          stroke="var(--casing)"
          strokeWidth={i === 0 ? 1.6 : 1.2}
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity={i === 0 ? 1 : 0.55}
        />
      ))}
      {legs.map((leg, i) => (
        <polyline
          key={i}
          points={leg.map((p) => `${p.x},${p.z}`).join(" ")}
          fill="none"
          stroke="var(--coral)"
          strokeWidth={i === 0 ? 0.9 : 0.6}
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity={i === 0 ? 1 : 0.55}
        />
      ))}
      {stops.map((st) => (
        <g
          key={st.id}
          onClick={() => st.kind === "project" && onSelectProject?.(st.id)}
          style={{ cursor: onSelectProject ? "pointer" : undefined }}
        >
          <circle
            cx={st.x}
            cy={st.z}
            r={1.9}
            fill={st.index === 1 ? "var(--coral)" : "var(--bg)"}
            stroke="var(--coral)"
            strokeWidth={0.5}
          />
          <text
            x={st.x}
            y={st.z + 0.75}
            textAnchor="middle"
            fontSize={2}
            fontWeight={800}
            fill={st.index === 1 ? "#000000" : "var(--ink)"}
          >
            {st.kind === "event" ? "★" : st.index}
          </text>
          <title>{st.label}</title>
        </g>
      ))}
      <g data-testid="you-are-here">
        <title>{`You are here, ${from.label}`}</title>
        <circle className="here-pulse" cx={from.x} cy={from.z} r={2.6} fill="var(--here)" />
        <circle cx={from.x} cy={from.z} r={1.5} fill="var(--here)" stroke="#ffffff" strokeWidth={0.5} />
        <g transform={`translate(${from.x} ${from.z + 3.6})`}>
          <rect x={-6.4} y={-1.7} width={12.8} height={3.2} fill="var(--here)" />
          <path d="M-0.8 -1.4 L0 -2.4 L0.8 -1.4 Z" fill="var(--here)" />
          <text y={0.65} textAnchor="middle" fontSize={1.8} fontWeight={800} fill="#ffffff">
            You are here
          </text>
        </g>
      </g>
    </svg>
  );
}

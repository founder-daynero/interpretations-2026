"use client";
/**
 * The campus as a plan you can read at a glance: the 2D view beside the 3D campus, and the fallback when
 * WebGL is off. It works with keyboard and screen readers.
 *
 * Depth without 3D: every block is drawn as a stack of floor bands under its roof (brick ground floor,
 * white floors above, as on the 3D model), so the plan reads as buildings rather than flat boxes. Picking
 * a floor lights that band in yellow on every block and fades the stops on other floors; each stop carries
 * its floor in a small badge. Drag to move, pinch or scroll to zoom, or use the buttons.
 *
 * Where the organisers' sheets cover the picked floor (every ground floor; RAQS and RAS on 1, 4 and 5), the
 * block opens up into its rooms: white rooms with ink walls, grey cores, lawn cut outs, and yellow where a
 * project is on. Only this plan does that; the 3D campus stays as it is.
 */
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { COURTYARD, LANDMARKS } from "@/lib/domain/seed";
import { projectPosition } from "@/lib/domain/campus";
import { type FloorLayout, floorLayout } from "@/lib/domain/floorplans";
import type { Point } from "@/lib/domain/types";
import { inkOn } from "@/lib/theme";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { usePlan, useVisitor } from "@/lib/visitor/hooks";
import { routeGeometry } from "@/lib/visitor/route-geometry";
import { type Pointer, pointerIcon } from "@/lib/streetview/pointers";

const toDeg = (r: number) => (-r * 180) / Math.PI;
const floorShort = (f: number) => (f === 0 ? "G" : String(f));
/** Height of one floor band on the plan, in plan units. */
const BAND = 0.75;
const BRICK = "#b65a3c";

/**
 * The plan's look: a pale sage plate, a lawn courtyard, white blocks outlined in pink, the route in yellow
 * on a dark green casing so it reads on the light ground, "You are here" in pink.
 */
export const MAP_COLOURS = {
  "--panel": "#edf0e8",
  "--line": "#d4d9cc",
  "--lawn": "#cfdcb9",
  "--muted": "#666660",
  "--ink": "#111111",
  "--bg": "#ffffff",
  "--coral": "#fbed21",
  "--ok": "#0f7a45",
  "--here": "#e52e82",
  "--casing": "#18352b",
} as CSSProperties;

export interface Box {
  x: number;
  z: number;
  w: number;
  h: number;
}

const pts = (p: Point[]) => p.map((q) => `${q.x},${q.z}`).join(" ");
const isInterim = (p: { exhibition?: string | null }) => !p.exhibition || p.exhibition === "interim";
type Block = { id: string; x: number; z: number; w: number; d: number; rotation: number };
/** A point in a block's own units to the campus, and back. */
const toWorld = (b: Block, lx: number, lz: number) => ({
  x: b.x + lx * Math.cos(b.rotation) + lz * Math.sin(b.rotation),
  z: b.z - lx * Math.sin(b.rotation) + lz * Math.cos(b.rotation),
});
const toLocal = (b: Block, x: number, z: number) => ({
  x: (x - b.x) * Math.cos(b.rotation) - (z - b.z) * Math.sin(b.rotation),
  z: (x - b.x) * Math.sin(b.rotation) + (z - b.z) * Math.cos(b.rotation),
});
const inPart = (q: { x: number; z: number }, box: [number, number, number, number]) =>
  q.x >= box[0] && q.x <= box[2] && q.z >= box[1] && q.z <= box[3];
const fits = (text: string, size: number, room: number) => text.length * size * 0.56 <= room - size * 0.8;

export function CampusMap2D({
  showAll = true,
  onSelectProject,
  onSelectBuilding,
  className = "",
  legs: legsOverride,
  legColours: coloursOverride,
  pointers: signs = [],
  activeLeg,
  floor = null,
  focus,
  interactive = false,
}: {
  showAll?: boolean;
  onSelectProject?: (id: string) => void;
  onSelectBuilding?: (id: string) => void;
  className?: string;
  /** The route to draw, first leg bold (defaults to the plan's legs, door to door). */
  legs?: Point[][];
  /** One colour per leg: the cluster colour of the stop it leads to (defaults to the plan's stops). */
  legColours?: string[];
  /** Signs for the step being read: floor changes, doors, sharp turns. */
  pointers?: Pointer[];
  /** The stretch for the step being read: drawn bold and moving, the rest of the route faded. */
  activeLeg?: Point[];
  /** The picked floor: its band lights up on every block, stops elsewhere fade. Null is every floor. */
  floor?: number | null;
  /** Ease the view to this box; a new key moves it again. */
  focus?: (Box & { key: number }) | null;
  /** Drag, pinch and scroll to move and zoom, with zoom buttons. */
  interactive?: boolean;
}) {
  const c = useCatalog();
  const s = useVisitor();
  const { plan, from } = usePlan();
  const geo = useMemo(() => routeGeometry(plan, from, c), [plan, from, c]);
  const stops = geo.stops;
  const legs = legsOverride ?? geo.legs;
  const legColours = coloursOverride ?? stops.map((st) => st.color);
  const tone = (i: number) => legColours[i] ?? "var(--coral)";
  // A pale line gets a dark edge and a dark line a light one, so white, black and the tints all read.
  const edge = (i: number) =>
    legColours[i] ? (inkOn(legColours[i]) === "#ffffff" ? "#ffffff" : "#0f1238") : "var(--casing)";
  const full = useMemo<Box>(() => {
    const xs = [
      ...c.buildings.flatMap((b) => [b.x - b.w, b.x + b.w]),
      ...c.gates.flatMap((g) => g.path.map((p) => p.x)),
    ];
    const zs = [
      ...c.buildings.flatMap((b) => [b.z - b.d, b.z + b.d]),
      ...c.gates.flatMap((g) => g.path.map((p) => p.z)),
    ];
    const pad = 9;
    const x = Math.min(...xs) - pad;
    const z = Math.min(...zs) - pad;
    return { x, z, w: Math.max(...xs) + pad - x, h: Math.max(...zs) + pad - z };
  }, [c.buildings, c.gates]);
  const pinned = new Set(stops.map((x) => x.id));

  // The picked floor's rooms, block by block, with the ones where a project is on lit, and where each of
  // those projects sits in its room.
  const rooms = useMemo(() => {
    const out = new Map<string, { layout: FloorLayout; lit: Set<number> }>();
    const at = new Map<string, Point>();
    if (floor === null) return { out, at };
    for (const b of c.buildings) {
      const layout = floorLayout(b, floor);
      if (!layout) continue;
      const lit = new Set(layout.alsoInUse);
      for (const p of c.projects) {
        if (p.buildingId !== b.id || p.floor !== floor || !isInterim(p)) continue;
        const pin = layout.pins.get(p.n);
        const q = pin ?? toLocal(b, projectPosition(p, c).x, projectPosition(p, c).z);
        const i = layout.parts.findIndex((part) => part.kind !== "c" && part.kind !== "v" && inPart(q, part.box));
        if (i >= 0) lit.add(i);
        if (pin) at.set(p.id, toWorld(b, pin.x, pin.z));
      }
      out.set(b.id, { layout, lit });
    }
    return { out, at };
  }, [c, floor]);

  // The visible part of the plan. Starts at the whole campus.
  const [view, setView] = useState<Box>(full);
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);
  const svg = useRef<SVGSVGElement>(null);
  const anim = useRef(0);

  /** Ease to a box over ~0.9 s (at once with reduced motion), keeping it inside the campus. */
  const easeTo = (to: Box) => {
    cancelAnimationFrame(anim.current);
    const fromBox = viewRef.current;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    const step = () => {
      const k = reduce ? 1 : Math.min(1, (performance.now() - t0) / 900);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      setView({
        x: fromBox.x + (to.x - fromBox.x) * e,
        z: fromBox.z + (to.z - fromBox.z) * e,
        w: fromBox.w + (to.w - fromBox.w) * e,
        h: fromBox.h + (to.h - fromBox.h) * e,
      });
      if (k < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  };
  /** Fit a box to the plan's shape, never smaller than about a third of the campus. */
  const fit = (b: Box): Box => {
    const ratio = full.w / full.h;
    let w = Math.max(b.w, full.w / 2.6);
    let h = Math.max(b.h, full.h / 2.6);
    if (w / h > ratio) h = w / ratio;
    else w = h * ratio;
    w = Math.min(w, full.w);
    h = Math.min(h, full.h);
    const cx = b.x + b.w / 2;
    const cz = b.z + b.h / 2;
    return {
      x: Math.min(Math.max(cx - w / 2, full.x), full.x + full.w - w),
      z: Math.min(Math.max(cz - h / 2, full.z), full.z + full.h - h),
      w,
      h,
    };
  };
  const focusKey = focus?.key;
  useEffect(() => {
    if (focus) easeTo(fit(focus));
    // Only a new request moves the view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);
  useEffect(() => () => cancelAnimationFrame(anim.current), []);

  // Drag to pan, two fingers or the wheel to zoom.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);
  const toPlan = (clientX: number, clientY: number, v = viewRef.current) => {
    const r = svg.current!.getBoundingClientRect();
    // meet: the plan is scaled to fit and centred.
    const k = Math.min(r.width / v.w, r.height / v.h);
    const ox = (r.width - v.w * k) / 2;
    const oy = (r.height - v.h * k) / 2;
    return { x: v.x + (clientX - r.left - ox) / k, z: v.z + (clientY - r.top - oy) / k, k };
  };
  const zoomAt = (factor: number, cx: number, cz: number) => {
    const v = viewRef.current;
    const w = Math.min(full.w, Math.max(full.w / 6, v.w * factor));
    const h = (w / v.w) * v.h;
    const nx = cx - ((cx - v.x) / v.w) * w;
    const nz = cz - ((cz - v.z) / v.h) * h;
    setView({
      x: Math.min(Math.max(nx, full.x), full.x + full.w - w),
      z: Math.min(Math.max(nz, full.z), full.z + full.h - h),
      w,
      h,
    });
  };
  const handlers = interactive
    ? {
        onPointerDown: (e: React.PointerEvent) => {
          cancelAnimationFrame(anim.current);
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pointers.current.size === 1) moved.current = 0;
        },
        onPointerMove: (e: React.PointerEvent) => {
          const p = pointers.current.get(e.pointerId);
          if (!p) return;
          const v = viewRef.current;
          if (pointers.current.size === 1) {
            const k = toPlan(0, 0).k;
            const dx = (e.clientX - p.x) / k;
            const dz = (e.clientY - p.y) / k;
            moved.current += Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y);
            if (moved.current > 4) {
              if (!svg.current?.hasPointerCapture(e.pointerId)) svg.current?.setPointerCapture(e.pointerId);
              setView({
                ...v,
                x: Math.min(Math.max(v.x - dx, full.x), full.x + full.w - v.w),
                z: Math.min(Math.max(v.z - dz, full.z), full.z + full.h - v.h),
              });
            }
          } else if (pointers.current.size === 2) {
            const [a, b] = [...pointers.current.entries()];
            const other = a[0] === e.pointerId ? b[1] : a[1];
            const before = Math.hypot(p.x - other.x, p.y - other.y);
            const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
            moved.current += 10;
            if (before > 0 && after > 0) {
              const mid = toPlan((e.clientX + other.x) / 2, (e.clientY + other.y) / 2);
              zoomAt(before / after, mid.x, mid.z);
            }
          }
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        },
        onPointerUp: (e: React.PointerEvent) => pointers.current.delete(e.pointerId),
        onPointerCancel: (e: React.PointerEvent) => pointers.current.delete(e.pointerId),
        // A drag isn't a tap on whatever it ended over.
        onClickCapture: (e: React.MouseEvent) => {
          if (moved.current > 4) e.stopPropagation();
        },
        onWheel: (e: React.WheelEvent) => {
          const at = toPlan(e.clientX, e.clientY);
          zoomAt(e.deltaY > 0 ? 1.12 : 1 / 1.12, at.x, at.z);
        },
      }
    : {};

  // Blocks drawn back to front (north first), so a nearer block's floors overlap the one behind.
  const blocks = [
    ...c.buildings.map((b) => ({ ...b, bands: b.upperFloors + 1, building: true })),
    ...LANDMARKS.map((l) => ({ ...l, bands: 1, building: false, upperFloors: 0 })),
  ].sort((a, b) => a.z - b.z);
  const activeKey = activeLeg?.length ? `${activeLeg[0].x},${activeLeg[0].z},${activeLeg.length}` : "";

  const plan2d = (
    <svg
      ref={svg}
      viewBox={`${view.x} ${view.z} ${view.w} ${view.h}`}
      className={`h-auto w-full ${interactive ? "touch-none select-none" : ""} ${className}`}
      style={MAP_COLOURS}
      role="img"
      aria-label={`Campus plan. You are ${from.label}. ${stops.length} stops on your route.${floor !== null ? ` Showing ${floor === 0 ? "the ground floor" : `floor ${floor}`}.` : ""}`}
      {...handlers}
    >
      <style>{`
        .leg-draw { stroke-dasharray: 1; animation: leg-draw .7s cubic-bezier(.2,.7,.2,1) both; }
        .leg-flow { animation: leg-flow 1.4s linear infinite; }
        @keyframes leg-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
        @keyframes leg-flow { to { stroke-dashoffset: -2.8; } }
        .ptr-in { animation: ptr-in .35s .45s cubic-bezier(.2,.7,.2,1) both; transform-box: fill-box; transform-origin: 50% 100%; }
        @keyframes ptr-in { from { opacity: 0; transform: translateY(.6px) scale(.85); } }
        @media (prefers-reduced-motion: reduce) { .ptr-in { animation: none; } }
        @media (prefers-reduced-motion: reduce) { .leg-draw, .leg-flow { animation: none; } }
      `}</style>
      <defs>
        <filter id="block-shadow" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0.9" dy="1.6" stdDeviation="1.1" floodColor="#18352b" floodOpacity="0.28" />
        </filter>
      </defs>
      <rect x={full.x - 200} y={full.z - 200} width={full.w + 400} height={full.h + 400} fill="var(--panel)" />
      <ellipse
        cx={COURTYARD.x}
        cy={COURTYARD.z}
        rx={COURTYARD.rx}
        ry={COURTYARD.rz}
        fill="var(--lawn)"
        stroke="#b7c99d"
        strokeWidth={0.3}
      />
      <text x={0} y={0.8} textAnchor="middle" fontSize={2.2} fill="#55704a">
        Courtyard
      </text>
      {c.gates
        .filter((g) => g.active)
        .map((g) => (
          <g key={g.id}>
            <polyline
              points={pts(g.path)}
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
      {blocks.map((b) => {
        const rect = (fill: string, stroke: string, sw: number) => (
          <rect x={-b.w / 2} y={-b.d / 2} width={b.w} height={b.d} fill={fill} stroke={stroke} strokeWidth={sw} />
        );
        const at = `rotate(${toDeg(b.rotation)})`;
        return (
          <g
            key={b.id}
            onClick={() => b.building && onSelectBuilding?.(b.id)}
            style={{ cursor: b.building && onSelectBuilding ? "pointer" : undefined }}
          >
            {/* The stack, ground floor lowest: each band shows as a sliver under the one above it. */}
            <g filter="url(#block-shadow)">
              {Array.from({ length: b.bands }, (_, i) => {
                const f = i;
                const lit = floor === f && b.building;
                return (
                  <g key={f} transform={`translate(${b.x} ${b.z + (b.bands - f) * BAND}) ${at}`}>
                    {rect(
                      lit ? "#fbed21" : f === 0 ? BRICK : f % 2 ? "#ebe6df" : "#f7f4ef",
                      lit ? "#111111" : "#bfaea4",
                      lit ? 0.3 : 0.18,
                    )}
                  </g>
                );
              })}
            </g>
            <g transform={`translate(${b.x} ${b.z}) ${at}`}>
              {rect("#ffffff", b.building ? "var(--here)" : "#c9b9b0", b.building ? 0.6 : 0.3)}
              {rooms.out.has(b.id) && <Rooms block={b} floor={floor ?? 0} {...rooms.out.get(b.id)!} />}
              {rooms.out.has(b.id) && rect("none", "var(--here)", 0.6)}
              <text
                y={b.building ? -b.d / 2 + 3.2 : 0.6}
                textAnchor="middle"
                fontSize={b.building ? 3 : 1.6}
                fill={b.building ? "#000000" : "var(--muted)"}
                stroke={rooms.out.has(b.id) ? "#ffffff" : undefined}
                strokeWidth={0.7}
                paintOrder="stroke"
                style={b.building ? { fontFamily: "var(--font-heading), sans-serif" } : undefined}
              >
                {b.name}
              </text>
              {b.building && floor !== null && !rooms.out.has(b.id) && (
                <text
                  y={-b.d / 2 + 5.6}
                  textAnchor="middle"
                  fontSize={1.7}
                  fontWeight={700}
                  fill="var(--muted)"
                  stroke={rooms.out.has(b.id) ? "#ffffff" : undefined}
                  strokeWidth={0.6}
                  paintOrder="stroke"
                >
                  {floor === 0 ? "Ground floor" : `Floor ${floor}`}
                </text>
              )}
            </g>
          </g>
        );
      })}
      {showAll &&
        c.projects
          .filter((p) => !pinned.has(p.id))
          .map((p) => {
            const q = rooms.at.get(p.id) ?? projectPosition(p, c);
            const got = s.collected.includes(p.id);
            return (
              <circle
                key={p.id}
                cx={q.x}
                cy={q.z}
                r={0.9}
                fill={got ? "var(--ok)" : "var(--muted)"}
                opacity={floor !== null && p.floor !== floor ? 0.25 : 0.6}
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
          points={pts(leg)}
          fill="none"
          stroke={edge(i)}
          strokeWidth={i === 0 ? 1.6 : 1.2}
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity={activeLeg ? 0.25 : i === 0 ? 1 : 0.55}
        />
      ))}
      {legs.map((leg, i) => (
        <polyline
          key={i}
          points={pts(leg)}
          fill="none"
          stroke={tone(i)}
          strokeWidth={i === 0 ? 0.9 : 0.6}
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity={activeLeg ? 0.3 : i === 0 ? 1 : 0.55}
        />
      ))}
      {activeLeg && activeLeg.length > 1 && (
        <g key={activeKey} data-testid="active-leg">
          <polyline
            points={pts(activeLeg)}
            pathLength={1}
            className="leg-draw"
            fill="none"
            stroke={edge(0)}
            strokeWidth={2.2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <polyline
            points={pts(activeLeg)}
            pathLength={1}
            className="leg-draw"
            fill="none"
            stroke={tone(0)}
            strokeWidth={1.3}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <polyline
            points={pts(activeLeg)}
            className="leg-flow"
            fill="none"
            stroke={legColours[0] ? inkOn(legColours[0]) : "#ffffff"}
            strokeWidth={0.45}
            strokeDasharray="0.6 2.2"
            strokeLinecap="round"
            opacity={0.9}
          />
        </g>
      )}
      {stops.map((st) => {
        const off = floor !== null && st.floor !== floor;
        const r = st.index === 1 ? 2.5 : 2.1;
        return (
          <g
            key={st.id}
            onClick={() => st.kind === "project" && onSelectProject?.(st.id)}
            style={{ cursor: onSelectProject ? "pointer" : undefined }}
            opacity={off ? 0.35 : 1}
          >
            <circle cx={st.x} cy={st.z} r={r + 0.55} fill="#ffffff" />
            <circle cx={st.x} cy={st.z} r={r} fill={st.color} stroke="#111111" strokeWidth={0.45} />
            <text
              x={st.x}
              y={st.z + (st.index === 1 ? 0.9 : 0.75)}
              textAnchor="middle"
              fontSize={st.index === 1 ? 2.5 : 2.1}
              fontWeight={800}
              fill={inkOn(st.color)}
            >
              {st.kind === "event" ? "★" : st.index}
            </text>
            {st.kind === "project" && (
              <g transform={`translate(${st.x + r * 0.75} ${st.z - r * 0.95})`}>
                <rect
                  x={-0.2}
                  y={-1.05}
                  width={2.2}
                  height={1.8}
                  rx={0.45}
                  fill="#111111"
                  stroke="#ffffff"
                  strokeWidth={0.2}
                />
                <text x={0.9} y={0.32} textAnchor="middle" fontSize={1.25} fontWeight={800} fill="#ffffff">
                  {floorShort(st.floor)}
                </text>
              </g>
            )}
            <title>{`${st.label}, ${st.floor === 0 ? "ground floor" : `floor ${st.floor}`}`}</title>
          </g>
        );
      })}
      {signs.map((p, i) => {
        // Sized to the view, so a sign reads the same whether the plan is zoomed in on a step or not.
        const fs = Math.min(2.1, Math.max(1.15, view.w * 0.028));
        const label = `${pointerIcon(p)} ${p.text}`;
        const w = label.length * fs * 0.56 + fs * 1.2;
        const h = fs * 1.75;
        const lift = fs * 1.5;
        return (
          <g key={`${activeKey}-${i}`} data-testid="map-pointer" className="pointer-events-none">
            <circle cx={p.x} cy={p.z} r={fs * 0.42} fill="#fbed21" stroke="#0f1238" strokeWidth={fs * 0.18} />
            <g className="ptr-in">
              <path
                d={`M${p.x - fs * 0.4} ${p.z - lift} L${p.x} ${p.z - fs * 0.55} L${p.x + fs * 0.4} ${p.z - lift} Z`}
                fill="#0f1238"
              />
              <rect
                x={p.x - w / 2}
                y={p.z - lift - h}
                width={w}
                height={h}
                rx={h / 2}
                fill="#0f1238"
                stroke="#ffffff"
                strokeWidth={fs * 0.12}
              />
              <text
                x={p.x}
                y={p.z - lift - h / 2 + fs * 0.36}
                textAnchor="middle"
                fontSize={fs}
                fontWeight={800}
                fill="#ffffff"
              >
                <tspan fill="#fbed21">{pointerIcon(p)}</tspan> {p.text}
              </text>
            </g>
          </g>
        );
      })}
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

  if (!interactive) return plan2d;
  const zoomed = view.w < full.w - 0.5;
  const centre = () => {
    const v = viewRef.current;
    return { x: v.x + v.w / 2, z: v.z + v.h / 2 };
  };
  return (
    <div className="relative h-full w-full">
      {plan2d}
      <div className="absolute top-12 left-3 flex flex-col overflow-hidden rounded-card border border-line bg-bg text-ink shadow-sm">
        <button
          className="size-10 text-xl font-semibold"
          aria-label="Zoom in"
          onClick={() => {
            const m = centre();
            zoomAt(1 / 1.4, m.x, m.z);
          }}
        >
          +
        </button>
        <button
          className="size-10 border-t border-line text-xl font-semibold"
          aria-label="Zoom out"
          onClick={() => {
            const m = centre();
            zoomAt(1.4, m.x, m.z);
          }}
        >
          −
        </button>
        {zoomed && (
          <button className="h-10 border-t border-line px-1 text-[11px] font-bold" onClick={() => easeTo(full)}>
            All
          </button>
        )}
      </div>
    </div>
  );
}

/** One floor's rooms inside a block, in the block's own units; anything past the block's outline is trimmed. */
function Rooms({ block, floor, layout, lit }: { block: Block; floor: number; layout: FloorLayout; lit: Set<number> }) {
  const clip = `rooms-clip-${block.id}`;
  const [ox0, oz0, ox1, oz1] = layout.outline;
  const names = layout.parts
    .filter((part) => part.kind === "r" || part.kind === "t")
    .map((part) => [part.number, part.label].filter(Boolean).join(" "))
    .filter(Boolean);
  return (
    <g
      data-testid={`rooms-${block.id}`}
      aria-label={`${block.id}, ${floor === 0 ? "ground floor" : `floor ${floor}`} rooms: ${names.join(", ")}`}
    >
      <clipPath id={clip}>
        <rect x={-block.w / 2} y={-block.d / 2} width={block.w} height={block.d} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={ox0} y={oz0} width={ox1 - ox0} height={oz1 - oz0} fill="#f7f7f2" />
        {layout.parts.map((part, i) => {
          const [x0, z0, x1, z1] = part.box;
          const w = x1 - x0;
          const h = z1 - z0;
          const on = lit.has(i);
          const fill =
            part.kind === "c"
              ? "#d4d9cc"
              : part.kind === "v"
                ? "var(--lawn)"
                : on
                  ? "#fbed21"
                  : part.kind === "t"
                    ? "#f7f7f2"
                    : "#ffffff";
          const showNumber = part.number && w >= 2 && h >= 1.6;
          const labelSize = part.kind === "c" ? 0.62 : 0.68;
          const showLabel = part.label && h >= 1.4 && fits(part.label, labelSize, w);
          return (
            <g key={i} data-lit={on || undefined}>
              <rect
                x={x0}
                y={z0}
                width={w}
                height={h}
                fill={fill}
                stroke={part.kind === "v" ? "#a9bd8c" : "#111111"}
                strokeWidth={part.kind === "t" || part.kind === "v" ? 0.1 : 0.16}
                strokeDasharray={part.kind === "t" || part.kind === "v" ? "0.35 0.3" : undefined}
              />
              {showNumber && (
                <text
                  x={x0 + 0.3}
                  y={z0 + 1.25}
                  fontSize={1.15}
                  fill="#111111"
                  style={{ fontFamily: "var(--font-heading), sans-serif" }}
                >
                  {part.number}
                </text>
              )}
              {showLabel && (
                <text
                  x={part.kind === "c" ? x0 + w / 2 : x0 + 0.3}
                  y={part.kind === "c" ? z0 + h / 2 + 0.22 : z0 + (showNumber ? 2.05 : 0.95)}
                  textAnchor={part.kind === "c" ? "middle" : "start"}
                  fontSize={labelSize}
                  fontWeight={600}
                  fill={part.kind === "c" ? "#5d5d57" : "#111111"}
                >
                  {part.label}
                </text>
              )}
            </g>
          );
        })}
      </g>
    </g>
  );
}

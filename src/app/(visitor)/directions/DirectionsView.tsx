"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { floorName } from "@/lib/domain/campus";
import type { Building, Point } from "@/lib/domain/types";
import {
  bearing,
  frameAt,
  pinOfDoor,
  projectDoor,
  sideOf,
  stairFoot,
  STILL_ROWS,
  walkSteps,
  type WalkStep,
} from "@/lib/streetview/doors";
import { cleanPath } from "@/lib/streetview/clean-path";
import { ROOM_DOORS, roomDoor, type RoomDoor } from "@/lib/streetview/rooms.data";
import { legText } from "@/lib/streetview/steps";
import {
  buildStops,
  buildWalks,
  nearestStop,
  OUTDOORS,
  pinnedStop,
  routeGraph,
  routeTo,
  type Stop,
} from "@/lib/streetview/walks";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { usePlan } from "@/lib/visitor/hooks";

/** Each block's colour, the colour its room numbers are painted in. */
const PLATE: Record<string, string> = { RANG: "#b3261e", RTA: "#2f8f3a", ROOH: "#c79a12" };

export function DirectionsView() {
  return (
    <Suspense>
      <Directions />
    </Suspense>
  );
}

function Directions() {
  const c = useCatalog();
  const params = useSearchParams();
  const to = params.get("to");
  const project = to ? c.byId.get(to) : undefined;
  const m = params.get("room")?.match(/^([A-Z]+)-(\d{3})$/);
  const door = m ? roomDoor(m[1], m[2]) : project ? projectDoor(project) : undefined;

  if (!door)
    return (
      <div className="mx-auto max-w-[640px]">
        <h1 className="text-[clamp(36px,6vw,56px)]">Find a classroom</h1>
        {project ? (
          <p className="mt-2 text-lg">
            {project.title} doesn&apos;t have a confirmed room yet, so there&apos;s no door to lead you to. Pick a room
            below, or{" "}
            <Link className="underline" href={`/map?to=${project.id}`}>
              see its building on the map
            </Link>
            .
          </p>
        ) : m ? (
          <p className="mt-2 text-lg">
            {m[1]} {m[2]} isn&apos;t in the footage yet. Look for the number above the doors on{" "}
            {floorName(Number(m[2][0]))}.
          </p>
        ) : (
          <p className="mt-2 text-lg">Pick the room on your ticket. The steps end at its door.</p>
        )}
        <RoomPicker />
      </div>
    );
  return <Route door={door} />;
}

function RoomPicker() {
  const blocks = ["RANG", "RTA", "ROOH"];
  return (
    <div className="mt-5 space-y-5">
      {blocks.map((b) => {
        const rooms = ROOM_DOORS.filter((d) => d.buildingId === b);
        const floors = [...new Set(rooms.map((d) => d.floor))].sort((x, y) => x - y);
        return (
          <section key={b}>
            <h2 className="flex items-center gap-2 text-2xl">
              <i className="inline-block size-3 rounded-full" style={{ background: PLATE[b] }} /> {b}
              <small className="font-body text-sm text-muted">{rooms.length} rooms</small>
            </h2>
            {floors.map((f) => (
              <div key={f} className="mt-2 flex items-start gap-2">
                <span className="w-20 shrink-0 pt-1.5 text-sm text-muted">{f ? `Floor ${f}` : "Ground"}</span>
                <div className="flex flex-wrap gap-2">
                  {rooms
                    .filter((d) => d.floor === f)
                    .map((d) => (
                      <Link
                        key={d.room}
                        href={`/directions?room=${b}-${d.room}`}
                        className="rounded-control border-2 px-3 py-1.5 font-semibold"
                        style={{ borderColor: PLATE[b] }}
                      >
                        {d.room}
                      </Link>
                    ))}
                </div>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}

interface View {
  kind: WalkStep["kind"];
  text: string;
  detail: string;
  /** A 360° strip and where in it to look, for a walk step filmed with stills. */
  still?: { src: string; row: number; rows: number; at: number };
  path: Point[];
}

function Route({ door }: { door: RoomDoor }) {
  const c = useCatalog();
  const { from } = usePlan();
  const [on, setOn] = useState(-1);
  const walks = useMemo(
    () => buildWalks(c.buildings, c.settings.metresPerUnit),
    [c.buildings, c.settings.metresPerUnit],
  );
  const stops = useMemo(() => buildStops(walks), [walks]);
  const graph = useMemo(() => routeGraph(stops, c.buildings), [stops, c.buildings]);

  const r = useMemo(() => {
    const pin = pinOfDoor(door, walks);
    const goal = pin && pinnedStop(stops, pin);
    // Start where the map starts you: the footage nearest the "You are here" pin.
    const start =
      nearestStop(stops, from, from.buildingId ?? (from.source === "gate" ? undefined : OUTDOORS), from.floor) ??
      nearestStop(stops, from);
    if (!pin || !goal || !start) return null;
    let { steps, end } = walkSteps(routeTo(graph, stops, goal), start);
    let partial = false;
    if (end.id !== goal.id) {
      // This floor's walk isn't joined to the stairs in the footage yet: lead to the building's stairs or
      // lift, then say which floor to climb to.
      const foot = stairFoot(stops, graph, door.buildingId);
      if (!foot) return null;
      ({ steps, end } = walkSteps(routeTo(graph, stops, foot), start));
      partial = true;
    }
    const mpu = c.settings.metresPerUnit;
    let prev = start.walk.buildingId;
    let prevFloor = start.floor;
    let metres = 0;
    const views: View[] = steps.map((st) => {
      const text = legText(st, prev, { buildingName: c.buildingName }, prevFloor);
      prev = st.buildingId;
      prevFloor = st.toFloor ?? st.floor;
      // Drawn and measured as the direct line, not the filmed zigzag.
      const nodes = st.stops.map((s) => ({ x: s.x, z: s.z, place: s.walk.buildingId, floor: s.floor }));
      const straight = cleanPath(nodes, c.buildings, false);
      const path = st.kind === "lift" ? straight : cleanPath(nodes, c.buildings);
      if (st.kind === "lift") return { kind: "lift", text, detail: "Stairs or lift", path };
      let units = 0;
      for (let i = 1; i < straight.length; i++)
        units += Math.hypot(straight[i].x - straight[i - 1].x, straight[i].z - straight[i - 1].z);
      const m = units * mpu;
      metres += m;
      const s0 = st.stops[0];
      // Face along the first few metres of the step from where it starts.
      const look = st.stops[Math.min(st.stops.length - 1, 3)];
      const rows = STILL_ROWS[s0.walk.id];
      const still = rows
        ? { src: `/stops/${s0.walk.id}.jpg`, row: s0.index, rows, at: frameAt(s0, bearing(s0, look)) }
        : undefined;
      return { kind: "walk", text, detail: `About ${Math.max(5, Math.round(m / 5) * 5)} m`, still, path };
    });
    if (partial && end.floor !== door.floor)
      views.push({
        kind: "lift",
        text: `Up to ${floorName(door.floor).toLowerCase()}`,
        detail: `Stairs or lift in ${door.buildingId}. This floor's stairs aren't filmed yet, so there's no photo here.`,
        path: [],
      });
    // Which side the door is on, seen walking the last stretch into it.
    let side = "";
    if (!partial) {
      const last = steps.at(-1)?.stops;
      const before = last && last.length > 1 ? last[last.length - 2] : undefined;
      side = sideOf(pin.heading, before ? bearing(before, goal) : pin.heading);
    }
    const lifts = views.filter((v) => v.kind === "lift").length;
    return {
      views,
      partial,
      side,
      start,
      goal: partial ? end : goal,
      minutes: Math.max(1, Math.round(metres / 60 + lifts * 1.2)),
    };
  }, [door, walks, stops, graph, from, c]);

  const name = `${door.buildingId} ${door.room}`;
  if (!r)
    return (
      <div className="mx-auto max-w-[640px]">
        <h1 className="text-[clamp(36px,6vw,56px)]">{name}</h1>
        <p className="mt-2 text-lg">The footage doesn&apos;t join up from where you are to this room yet.</p>
      </div>
    );
  const doorLine = r.partial
    ? `On ${floorName(door.floor).toLowerCase()}, find this door`
    : r.side === "straight ahead"
      ? `Room ${door.room} is straight ahead`
      : `Room ${door.room} is ${r.side}`;
  return (
    <div className="mx-auto max-w-[640px] pb-10">
      <p className="text-sm">
        <Link className="underline" href="/directions">
          All rooms
        </Link>
        {" · "}
        <Link className="underline" href="/map">
          Map
        </Link>
      </p>
      <h1 className="mt-1 flex items-center gap-3 text-[clamp(36px,6vw,56px)]">
        <i className="inline-block size-4 rounded-full" style={{ background: PLATE[door.buildingId] }} />
        {name}
      </h1>
      <p className="flex flex-wrap gap-x-4 text-muted">
        <span>
          <b className="text-ink">{r.minutes} min</b> walk
        </span>
        <span>{floorName(door.floor)}</span>
      </p>
      <RouteMap buildings={c.buildings} views={r.views} on={on} start={r.start} goal={r.goal} hot={door.buildingId} />
      <ol className="mt-4 space-y-3">
        {r.views.map((v, i) => (
          <li
            key={i}
            onClick={() => setOn(i)}
            className={`cursor-pointer rounded-card border p-3 ${on === i ? "border-ink" : "border-line"}`}
          >
            <p className="flex gap-2 font-semibold">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-yellow text-sm text-fixed-ink">
                {i + 1}
              </span>
              {v.text}
            </p>
            <p className="ml-8 text-sm text-muted">{v.detail}</p>
            {v.still && <Strip {...v.still} />}
          </li>
        ))}
        <li className="rounded-card border-2 border-ink p-3">
          <p className="flex gap-2 font-semibold">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-sm text-bg">
              {r.views.length + 1}
            </span>
            {doorLine}
          </p>
          <p className="ml-8 text-sm text-muted">The number is above the door, in {door.buildingId}&apos;s colour.</p>
          <div className="relative mt-2 aspect-[4/3] overflow-hidden rounded-control bg-panel">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/doors/${door.buildingId}-${door.room}.jpg`}
              alt={`The door of room ${door.room}`}
              className="size-full object-cover"
            />
            {door.plate && (
              <span
                aria-hidden
                className="absolute h-[13%] w-[22%] -translate-x-1/2 -translate-y-1/2 rounded-[10px] border-[3px] border-yellow shadow-[0_0_0_2px_rgba(0,0,0,.35)]"
                style={{ left: `${door.plate[0]}%`, top: `${door.plate[1]}%` }}
              />
            )}
            <span className="absolute top-2 right-2 rounded-control bg-yellow px-2.5 py-1 font-bold text-fixed-ink">
              {door.room}
            </span>
          </div>
          {r.partial && (
            <p className="mt-2 text-sm text-muted">
              This floor&apos;s walk isn&apos;t joined to the stairs in the footage yet, so this step can&apos;t say
              left or right.
            </p>
          )}
        </li>
      </ol>
    </div>
  );
}

/** A quarter of a stop's 360° strip, centred on the way to walk. */
function Strip({ src, row, rows, at }: { src: string; row: number; rows: number; at: number }) {
  // Three copies side by side so a view across the picture's seam still fills the box.
  const left = (0.5 - 4 * (at + 1)) * 100;
  return (
    <div className="relative mt-2 aspect-[288/224] overflow-hidden rounded-control bg-panel">
      <div
        role="img"
        aria-label="The view from where this step starts"
        className="absolute inset-y-0 w-[1200%] bg-repeat-x"
        style={{
          left: `${left}%`,
          backgroundImage: `url(${src})`,
          // One row of the walk's stacked stills, repeated sideways.
          backgroundSize: `33.3333% ${rows * 100}%`,
          backgroundPositionY: rows > 1 ? `${(row / (rows - 1)) * 100}%` : "0%",
        }}
      />
      <span
        aria-hidden
        className="absolute bottom-[10%] left-1/2 -translate-x-1/2 border-x-[16px] border-b-[26px] border-x-transparent border-b-yellow drop-shadow"
      />
      <span className="absolute bottom-2 left-2 rounded-control bg-black/80 px-2 py-1 text-xs text-white">
        Walk this way
      </span>
    </div>
  );
}

function RouteMap({
  buildings,
  views,
  on,
  start,
  goal,
  hot,
}: {
  buildings: Building[];
  views: View[];
  on: number;
  start: Stop;
  goal: Stop;
  hot: string;
}) {
  const W = 390;
  const H = 210;
  const xs = buildings.flatMap((b) => [b.x - b.w / 2, b.x + b.w / 2]);
  const zs = buildings.flatMap((b) => [b.z - b.d / 2, b.z + b.d / 2]);
  const x0 = Math.min(...xs) - 3;
  const z0 = Math.min(...zs) - 3;
  const k = Math.min(W / (Math.max(...xs) + 3 - x0), (H - 10) / (Math.max(...zs) + 3 - z0));
  const ox = (W - (Math.max(...xs) + 3 - x0) * k) / 2;
  const oz = (H - (Math.max(...zs) + 3 - z0) * k) / 2;
  const X = (x: number) => ox + (x - x0) * k;
  const Z = (z: number) => oz + (z - z0) * k;
  const line = (ps: Point[]) => ps.map((p) => `${X(p.x).toFixed(1)},${Z(p.z).toFixed(1)}`).join(" ");
  const all = views.flatMap((v) => v.path);
  const lit = views[on]?.path ?? [];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Plan of the route"
      className="mt-3 w-full rounded-card bg-panel text-ink"
    >
      {buildings.map((b) => {
        const col = PLATE[b.id] ?? "#9a9a90";
        return (
          <g key={b.id} transform={`rotate(${((-b.rotation * 180) / Math.PI).toFixed(1)} ${X(b.x)} ${Z(b.z)})`}>
            <rect
              x={X(b.x) - (b.w * k) / 2}
              y={Z(b.z) - (b.d * k) / 2}
              width={b.w * k}
              height={b.d * k}
              rx={3}
              fill={col}
              fillOpacity={b.id === hot ? 0.5 : 0.16}
              stroke={col}
              strokeOpacity={0.6}
            />
            <text
              x={X(b.x)}
              y={Z(b.z) + 4}
              textAnchor="middle"
              fontSize={11}
              fontWeight={700}
              fill="currentColor"
              fillOpacity={0.75}
            >
              {b.id}
            </text>
          </g>
        );
      })}
      {all.length > 1 && (
        <>
          <polyline
            points={line(all)}
            fill="none"
            stroke="#111"
            strokeOpacity={0.35}
            strokeWidth={7}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <polyline
            points={line(all)}
            fill="none"
            stroke="var(--yellow)"
            strokeWidth={4}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </>
      )}
      {lit.length > 1 && (
        <polyline
          points={line(lit)}
          fill="none"
          stroke="#e52e82"
          strokeWidth={5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
      <circle cx={X(start.x)} cy={Z(start.z)} r={7} fill="#e52e82" stroke="#fff" strokeWidth={2.5} />
      <circle cx={X(goal.x)} cy={Z(goal.z)} r={8} fill="#111" stroke="var(--yellow)" strokeWidth={3} />
    </svg>
  );
}

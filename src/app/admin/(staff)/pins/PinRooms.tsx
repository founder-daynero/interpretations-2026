"use client";
import dynamic from "next/dynamic";
import { useMemo, useState, useTransition } from "react";
import { buildingPoint, floorName } from "@/lib/domain/campus";
import { currentPin, type Project, type RoomPin } from "@/lib/domain/types";
import { buildStops, buildWalks, floorsShowing, nearestStop, showsBuilding, type Stop } from "@/lib/streetview/walks";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { pinRoom } from "../../actions";

const StreetView = dynamic(() => import("@/components/streetview/StreetView"), { ssr: false });

type State = "pinned" | "todo" | "moved" | "nofootage";
const LABEL: Record<State, string> = {
  pinned: "Pinned",
  todo: "Not pinned",
  moved: "Room moved: pin again",
  nofootage: "No footage of this floor",
};
const TONE: Record<State, string> = {
  pinned: "bg-ok text-white",
  todo: "bg-coral text-fixed-ink",
  moved: "bg-danger text-white",
  nofootage: "border border-line text-muted",
};

/** The pin list and the street view that pins a room. Pins made here show at once, before the catalogue refreshes. */
export function PinRooms({ only }: { only: number | null }) {
  const c = useCatalog();
  const walks = useMemo(
    () => buildWalks(c.buildings, c.settings.metresPerUnit),
    [c.buildings, c.settings.metresPerUnit],
  );
  const stops = useMemo(() => buildStops(walks), [walks]);
  const [local, setLocal] = useState<Map<number, RoomPin | null>>(new Map());
  const [open, setOpen] = useState<{ project: Project; start: Stop } | null>(null);
  const [status, setStatus] = useState<string | undefined>();
  const [busy, startSaving] = useTransition();

  const projects = c.projects
    .filter((p) => only === null || p.n === only)
    .map((p) => (local.has(p.n) ? { ...p, roomPin: local.get(p.n) } : p));
  const stateOf = (p: Project): State => {
    if (currentPin(p)) return "pinned";
    if (!floorsShowing(walks, p.buildingId).includes(p.floor)) return "nofootage";
    return p.roomPin ? "moved" : "todo";
  };
  const pinned = projects.filter((p) => stateOf(p) === "pinned").length;
  const buildings = [...new Set(projects.map((p) => p.buildingId))].sort();

  const start = (p: Project) => {
    const pin = currentPin(p);
    const at = pin ?? buildingPoint(p.buildingId, c.buildings, p.floor);
    // Footage of that floor, including walks from next door that pass its rooms.
    const floorStops = stops.filter((x) => x.floor === p.floor && showsBuilding(x.walk, p.buildingId));
    const s =
      (pin && stops.find((x) => x.walk.id === pin.walk && Math.abs(x.t - pin.t) < 0.01)) ||
      nearestStop(floorStops, at) ||
      nearestStop(stops, at, p.buildingId, 0) ||
      nearestStop(stops, at);
    if (!s) return;
    setStatus(undefined);
    setOpen({ project: p, start: s });
  };
  const save = (n: number, pin: RoomPin | null) =>
    startSaving(async () => {
      const r = await pinRoom(n, pin);
      if (r.ok) setLocal((m) => new Map(m).set(n, pin));
      setStatus(r.msg);
    });

  return (
    <div>
      <p className="mb-3 font-semibold" data-testid="pin-progress">
        {pinned} of {projects.length} {projects.length === 1 ? "room" : "rooms"} pinned
      </p>
      <ol className="mb-5 grid gap-1 text-[15px] text-muted">
        <li>1. Tap Pin next to a project. Street view opens on its floor.</li>
        <li>2. Use the arrows to walk to the stop nearest its door.</li>
        <li>3. Drag the view until the door is straight ahead, then tap Pin room here.</li>
      </ol>
      {buildings.map((b) => (
        <div key={b} className="mb-4">
          <h3 className="mb-1.5 text-xl font-bold">{c.buildingName(b)}</h3>
          <ul className="grid gap-1.5">
            {projects
              .filter((p) => p.buildingId === b)
              .sort((x, y) => x.floor - y.floor || x.room.localeCompare(y.room))
              .map((p) => {
                const st = stateOf(p);
                return (
                  <li
                    key={p.n}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-control bg-bg p-2.5 pl-3"
                    data-testid="pin-row"
                    data-state={st}
                  >
                    <span className="min-w-0 basis-full sm:basis-0 sm:flex-1">
                      <b className="font-semibold">
                        {p.n}. {p.title}
                      </b>
                      <span className="block text-sm text-muted">
                        {p.room ? `Room ${p.room}, ` : ""}
                        {floorName(p.floor).toLowerCase()}
                      </span>
                    </span>
                    <span
                      className={`mr-auto rounded-full px-2.5 py-0.5 text-[13px] font-semibold sm:mr-0 ${TONE[st]}`}
                    >
                      {LABEL[st]}
                    </span>
                    <button
                      onClick={() => start(p)}
                      disabled={st === "nofootage"}
                      className="min-h-11 rounded-control border-2 border-blue px-4 font-condensed font-semibold tracking-[0.05em] text-blue uppercase disabled:opacity-40"
                    >
                      {st === "pinned" ? "Check or move" : "Pin"}
                    </button>
                    {p.roomPin && (
                      <button
                        onClick={() => save(p.n, null)}
                        className="min-h-11 px-2 text-sm text-muted underline"
                        disabled={busy}
                      >
                        Remove pin
                      </button>
                    )}
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
      {open && (
        <StreetView
          key={open.project.n}
          catalog={c}
          walks={walks}
          stops={stops}
          start={open.start}
          target={projects.find((p) => p.n === open.project.n) ?? open.project}
          onTarget={() => {}}
          onClose={() => setOpen(null)}
          pinning={{
            project: open.project,
            busy,
            status,
            onPin: (pin) => save(open.project.n, pin),
          }}
        />
      )}
    </div>
  );
}

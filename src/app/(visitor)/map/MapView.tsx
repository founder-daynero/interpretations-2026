"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { CampusMap2D } from "@/components/CampusMap2D";
import dynamic from "next/dynamic";
import { LazyCampusScene as CampusScene, usePreload3D, useWebgl } from "@/components/map3d/lazy";
import type { Focus } from "@/components/map3d/CampusScene";
import { Button } from "@/components/ui";
import { floorName, projectPosition, walkMinutes } from "@/lib/domain/campus";
import { currentPin } from "@/lib/domain/types";
import { RouteSteps, type StepView, type StepsLook } from "@/components/RouteSteps";
import { legText } from "@/lib/streetview/steps";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions, usePlan, useVisitor } from "@/lib/visitor/hooks";
import { routeGeometry } from "@/lib/visitor/route-geometry";
import {
  buildStops,
  buildWalks,
  floorsWithWalks,
  goalStop,
  nearestStop,
  OUTDOORS,
  routeGraph,
  routePath,
  routeSteps,
  routeTo,
  type Stop,
} from "@/lib/streetview/walks";

const StreetView = dynamic(() => import("@/components/streetview/StreetView"), { ssr: false });

const FLOORS = [5, 4, 3, 2, 1, 0];
const floorShort = (f: number) => (f === 0 ? "G" : String(f));

export function MapView() {
  return (
    <Suspense>
      <MapInner />
    </Suspense>
  );
}

function MapInner() {
  const c = useCatalog();
  const s = useVisitor();
  const router = useRouter();
  const params = useSearchParams();
  const { plan, from } = usePlan();
  const { setHere } = useActions();
  const { stops, legs } = useMemo(() => routeGeometry(plan, from, c), [plan, from, c]);
  const hasWebgl = useWebgl();
  const [modeChoice, setMode] = useState<"3d" | "2d" | null>(null);
  // The flat plan shows at once; the 3D campus loads behind it and takes over when it is ready.
  const ready3d = usePreload3D(hasWebgl === true);
  const mode = modeChoice ?? (hasWebgl === null ? null : hasWebgl && ready3d ? "3d" : "2d");
  // Your route only by default: the other projects are one tap away.
  const [showAll, setShowAll] = useState(false);
  const walks = useMemo(
    () => buildWalks(c.buildings, c.settings.metresPerUnit),
    [c.buildings, c.settings.metresPerUnit],
  );
  const walkStops = useMemo(() => buildStops(walks), [walks]);
  // Whole buildings first; pick a floor to cut them open.
  const [floor, setFloor] = useState<number | null>(null);
  // Street view: where you stand, and the project it guides you to.
  const [street, setStreet] = useState<Stop | null>(null);
  const [guideTo, setGuideTo] = useState<string | null | undefined>(undefined);

  // ?to=p12 focuses a project, e.g. from "Walk me there".
  const to = params.get("to");
  const target = to ? c.byId.get(to) : undefined;
  // ?b=<building> opens a building, e.g. "Take me there" on a live event.
  const b = params.get("b");
  const initial = useMemo(() => {
    if (target) {
      const q = projectPosition(target, c);
      // "Walk me there" shows the steps, so the building card stays closed.
      return { focus: { x: q.x, z: q.z, distance: 26, key: 0 }, building: null };
    }
    const place = b ? c.buildings.find((x) => x.id === b) : undefined;
    if (place) return { focus: { x: place.x, z: place.z, distance: 30, key: 0 }, building: place.id };
    return { focus: null, building: null };
  }, [target, b, c]);
  const [focusChoice, setFocus] = useState<Focus | null>(null);
  const [buildingChoice, setBuilding] = useState<string | null | undefined>(undefined);
  const focus = focusChoice ?? initial.focus;
  const building = buildingChoice === undefined ? initial.building : buildingChoice;

  const flyTo = (x: number, z: number, distance = 22) => setFocus({ x, z, distance, key: Date.now() });

  const selected = building ? c.buildings.find((b) => b.id === building) : undefined;
  const inside = selected ? c.projects.filter((p) => p.buildingId === selected.id) : [];
  const selectedFloors = selected ? floorsWithWalks(walks, selected.id) : [];
  const next = stops[0];
  // Guide to the project you asked for, else your next stop.
  const guideId = guideTo === undefined ? (target?.id ?? (next?.kind === "project" ? next.id : null)) : guideTo;
  const guide = guideId ? (c.byId.get(guideId) ?? null) : null;
  /**
   * Open street view: in a building if given (on floor `f`, else its ground floor), else at the footage
   * nearest to you.
   */
  const openStreet = (buildingId?: string, f?: number) => {
    const towards = buildingId ? c.buildings.find((b) => b.id === buildingId) : undefined;
    const s =
      (towards && (nearestStop(walkStops, from, towards.id, f ?? 0) ?? nearestStop(walkStops, from, towards.id))) ||
      nearestStop(walkStops, from, undefined, from.floor) ||
      nearestStop(walkStops, from);
    if (s) setStreet(s);
  };

  // Step-by-step directions to the project being guided to, over the real walks and stairs.
  // ?steps=cards|list|banner picks the look while the three are compared (cards by default).
  const look: StepsLook = (["cards", "list", "banner"] as const).find((x) => x === params.get("steps")) ?? "cards";
  const graph = useMemo(() => routeGraph(walkStops), [walkStops]);
  const directions = useMemo(() => {
    if (!guide) return null;
    const startStop =
      nearestStop(walkStops, from, from.buildingId ?? OUTDOORS, from.floor) ?? nearestStop(walkStops, from);
    const tp = projectPosition(guide, c);
    const pin = currentPin(guide);
    const goal = goalStop(walkStops, tp, guide.buildingId, guide.floor, pin);
    if (!startStop || !goal) return null;
    const route = routeTo(graph, walkStops, goal);
    const legs = routeSteps(route, startStop);
    // The walk itself, from where you are to the room, ending at the project's pin.
    const path = [...routePath(route, startStop), { x: tp.x, z: tp.z }];
    const metres = c.settings.metresPerUnit;
    const views: StepView[] = legs.map((l, i) => ({
      title:
        l.kind === "lift"
          ? `${(l.toFloor ?? 0) > l.floor ? "Up" : "Down"} to ${floorName(l.toFloor ?? 0)}`
          : legText(l, i ? legs[i - 1].buildingId : startStop.walk.buildingId, c),
      detail:
        l.kind === "lift"
          ? `Stairs or lift in ${c.buildingName(l.buildingId)}`
          : `About ${Math.max(5, Math.round((l.units * metres) / 5) * 5)} m${l.buildingId === OUTDOORS ? "" : `, ${floorName(l.floor)}`}`,
      badge: l.kind === "lift" ? "↕" : floorShort(l.floor),
    }));
    views.push({
      title: guide.room && guide.roomConfirmed ? `Room ${guide.room}` : guide.title,
      detail: pin
        ? `${guide.title}. Its door is where the route ends.`
        : `${guide.title}, ${floorName(guide.floor)}. Its door isn't pinned yet: look for the room number.`,
      badge: floorShort(guide.floor),
    });
    return {
      legs,
      path,
      views,
      goal,
      tp,
      minutes: walkMinutes(from, { ...tp, buildingId: guide.buildingId, floor: guide.floor }, c.buildings, c.settings),
    };
  }, [guide, walkStops, from, graph, c]);
  const [step, setStep] = useState({ key: "", i: 0 });
  const stepKey = `${guide?.id}-${directions?.goal.id}`;
  const stepIndex = step.key === stepKey ? step.i : 0;
  /** Show step `i` on the map: fly to it and, inside a building, open its floor. */
  const goToStep = (i: number) => {
    if (!directions) return;
    const n = directions.views.length;
    const k = Math.max(0, Math.min(n - 1, i));
    setStep({ key: stepKey, i: k });
    if (mode !== "3d") return;
    const leg = directions.legs[k];
    if (!leg) {
      flyTo(directions.tp.x, directions.tp.z, 34);
      setFloor(guide?.floor ?? null);
      return;
    }
    flyTo((leg.start.x + leg.end.x) / 2, (leg.start.z + leg.end.z) / 2, leg.kind === "lift" ? 40 : 48);
    setFloor(leg.buildingId === OUTDOORS ? null : leg.kind === "lift" ? (leg.toFloor ?? null) : leg.floor);
  };
  const streetAtStep = () => {
    if (!directions) return;
    const leg = directions.legs[stepIndex];
    const s = leg ? nearestStop(walkStops, leg.start, leg.buildingId, leg.floor) : directions.goal;
    if (s) setStreet(s);
  };
  const showSteps = Boolean(directions && !selected && mode !== null);
  // Draw the leg being guided along the real walks, not door to door, so the line matches the steps.
  const guidingNext = guide && next?.kind === "project" && next.id === guide.id;
  const shownLegs = directions ? [directions.path, ...(guidingNext ? legs.slice(1) : legs)] : legs;

  const select = "min-h-11 min-w-0 flex-1 rounded-control border border-line bg-bg px-2 text-[14px] text-ink";

  return (
    <div className="flex h-[calc(100dvh-var(--header-h)-var(--tabbar-h))] min-h-[480px] flex-col">
      <h1 className="sr-only">Campus map</h1>
      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#edf0e8] dark:bg-[#202b25]">
        {mode === "3d" ? (
          <div className="absolute inset-0 isolate z-0" data-testid="map-3d">
            <CampusScene
              catalog={c}
              stops={stops}
              legs={shownLegs}
              from={from}
              collected={s.collected}
              showAll={showAll}
              floor={floor}
              walks={walks}
              walkStops={walkStops}
              onSelectStop={setStreet}
              onSelectCourtyard={() => {
                const s = nearestStop(walkStops, from, OUTDOORS, 0);
                if (s) setStreet(s);
              }}
              focus={focus}
              selectedBuilding={building}
              onSelectBuilding={(id) => setBuilding(id || null)}
              onSelectProject={(id) => router.push(`/projects/${c.byId.get(id)?.n}`)}
              paused={!!street}
            />
          </div>
        ) : mode === "2d" ? (
          <div className="absolute inset-0 grid place-items-center p-2 pt-16 pb-12">
            <CampusMap2D
              className="!h-full max-h-full"
              showAll={showAll}
              onSelectBuilding={setBuilding}
              onSelectProject={(id) => router.push(`/projects/${c.byId.get(id)?.n}`)}
            />
          </div>
        ) : null}
        <div className="absolute inset-x-3 top-3 flex items-start gap-2">
          <p
            className="mr-auto flex min-h-10 min-w-0 items-center gap-2 rounded-full border border-line bg-bg px-3 text-[13px] text-ink shadow-sm"
            data-testid="here-status"
          >
            <span className="inline-block size-3 flex-none rounded-full bg-[#e52e82]" aria-hidden />
            <span className="truncate">
              <strong>You are here:</strong> {from.label}
            </span>
            {from.source === "chosen" && (
              <button className="flex-none font-semibold underline" onClick={() => setHere(null)}>
                Undo
              </button>
            )}
          </p>
          {hasWebgl && (
            <div
              role="group"
              aria-label="Map view"
              className="flex flex-none overflow-hidden rounded-full border border-line bg-bg p-1 text-[14px] font-semibold shadow-sm"
            >
              {(["2d", "3d"] as const).map((m) => (
                <button
                  key={m}
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                  className={`min-h-9 min-w-12 rounded-full px-3 ${mode === m ? "bg-yellow text-fixed-ink" : "text-ink"}`}
                >
                  {m === "3d" && !ready3d ? "3D…" : m.toUpperCase()}
                </button>
              ))}
            </div>
          )}
        </div>
        {mode === "3d" && (
          <div
            role="group"
            aria-label="Floor"
            className="absolute top-16 right-3 flex flex-col overflow-hidden rounded-card border border-line bg-bg text-[15px] font-semibold shadow-sm"
          >
            <button
              aria-pressed={floor === null}
              aria-label="Whole buildings"
              onClick={() => setFloor(null)}
              className={`h-10 w-10 text-[12px] font-bold ${floor === null ? "bg-yellow text-fixed-ink" : "text-ink"}`}
            >
              All
            </button>
            {FLOORS.map((f) => (
              <button
                key={f}
                aria-pressed={floor === f}
                aria-label={f === 0 ? "Ground floor" : `Floor ${f}`}
                onClick={() => setFloor(f)}
                className={`size-10 ${floor === f ? "bg-yellow text-fixed-ink" : "text-ink"}`}
              >
                {floorShort(f)}
              </button>
            ))}
          </div>
        )}
        {mode === "3d" && !selected && (
          <div
            className={`absolute flex gap-2 ${showSteps ? "top-16 left-3 flex-col items-start" : "right-3 bottom-12 flex-col items-end"}`}
          >
            <MapButton label="Whole campus" onClick={() => flyTo(0, 0, 90)}>
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </MapButton>
            <MapButton label="Me" onClick={() => flyTo(from.x, from.z, 40)}>
              <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
            </MapButton>
            {next && !showSteps && (
              <MapButton label="Next stop" onClick={() => flyTo(next.x, next.z, 24)} highlight>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </MapButton>
            )}
          </div>
        )}
        {showSteps && directions && (
          <div
            className={`pointer-events-none absolute inset-x-0 z-10 ${look === "banner" ? "top-14" : look === "list" ? "bottom-0" : "bottom-2"}`}
          >
            <RouteSteps
              look={look}
              steps={directions.views}
              index={stepIndex}
              onIndex={goToStep}
              to={guide!.title}
              minutes={directions.minutes}
              onStreetView={walkStops.length ? streetAtStep : undefined}
            />
          </div>
        )}
        {!showSteps && (
          <ul
            aria-label="Key"
            className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-line bg-bg/90 px-3 py-2 text-[12px] text-ink"
          >
            <li className="flex items-center gap-1.5">
              <i className="inline-block size-2.5 rounded-full bg-[#e52e82]" /> You
            </li>
            <li className="flex items-center gap-1.5">
              <i className="inline-block h-1 w-5 bg-yellow" /> Your route
            </li>
            <li className="flex items-center gap-1.5">
              <i className="grid size-4 place-items-center bg-yellow text-[10px] font-bold text-fixed-ink not-italic">
                1
              </i>
              Your stops
            </li>
            <li className="flex items-center gap-1.5">
              <i className="inline-block size-2.5 rounded-full bg-[#3bc0ce]" /> Street view
            </li>
            <li>Tap a building for its floors and projects</li>
          </ul>
        )}
        {selected && (
          <div className="absolute bottom-3 left-3 z-10 w-[min(360px,calc(100%-24px))] rounded-card border border-line bg-bg p-4 shadow-[0_8px_30px_#0002]">
            <button
              className="absolute top-1.5 right-1.5 size-10 text-2xl text-muted"
              aria-label="Close"
              onClick={() => setBuilding(null)}
            >
              ×
            </button>
            <h3 className="text-[24px] font-bold">{selected.name}</h3>
            <p className="text-sm text-muted">
              {inside.length} projects{selected.upperFloors > 0 ? `, ${selected.upperFloors + 1} floors` : ""}
              {selected.hasLift ? ", lift" : ""}
            </p>
            {from.source === "chosen" && from.buildingId === selected.id ? (
              <p className="mt-2 text-sm font-semibold text-blue">You are here</p>
            ) : (
              <Button
                variant="ghost"
                className="mt-2 min-h-10"
                onClick={() => {
                  setHere(selected.id);
                  setBuilding(null);
                }}
              >
                I&apos;m in this building
              </Button>
            )}
            {selected.upperFloors > 0 && (
              <div className="mt-3">
                <p className="text-sm font-semibold">Street view inside</p>
                <div className="mt-1 flex flex-wrap gap-1.5" data-testid="floor-chips">
                  {Array.from({ length: selected.upperFloors + 1 }, (_, f) => f).map((f) => {
                    const has = selectedFloors.includes(f);
                    return (
                      <button
                        key={f}
                        disabled={!has}
                        aria-label={`${f === 0 ? "Ground floor" : `Floor ${f}`}${has ? "" : ", no footage yet"}`}
                        title={has ? undefined : "No 360° footage of this floor yet"}
                        onClick={() => {
                          openStreet(selected.id, f);
                          setBuilding(null);
                        }}
                        className={`grid size-10 place-items-center rounded-control border text-sm font-semibold ${has ? "border-yellow bg-yellow text-fixed-ink" : "border-line text-muted line-through"}`}
                      >
                        {floorShort(f)}
                      </button>
                    );
                  })}
                </div>
                {selectedFloors.length < selected.upperFloors + 1 && (
                  <p className="mt-1 text-xs text-muted">
                    {selectedFloors.length === 0
                      ? "No 360° footage of this building yet."
                      : "Crossed-out floors have no 360° footage yet."}
                  </p>
                )}
              </div>
            )}
            <ul className="mt-2 max-h-48 overflow-auto">
              {inside.map((p) => (
                <li key={p.id}>
                  <Link href={`/projects/${p.n}`} className="block py-1 font-medium">
                    {p.n}. {p.title}
                    {s.picks.includes(p.id) ? " · in your journey" : ""}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="flex flex-none gap-2 border-t border-line bg-bg p-2.5">
        <select
          aria-label="Find a building"
          className={select}
          value=""
          onChange={(e) => {
            const b = c.buildings.find((x) => x.id === e.target.value);
            if (!b) return;
            if (mode === "3d") flyTo(b.x, b.z, 30);
            setBuilding(b.id);
          }}
        >
          <option value="">Find a building</option>
          {c.buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            // Where you picked: the building you selected (on the floor you picked), else the building
            // you are in. Otherwise the footage nearest to you, and the guide takes it from there.
            const inside = from.source === "chosen" || from.source === "badge" ? from.buildingId : undefined;
            const pick = [selected?.id, inside ?? undefined].find((id) => id && floorsWithWalks(walks, id).length > 0);
            const fl = floor !== null && pick && floorsWithWalks(walks, pick).includes(floor) ? floor : undefined;
            openStreet(pick, fl);
          }}
          className="min-h-11 min-w-0 flex-1 rounded-control bg-blue px-2 text-[14px] font-semibold text-on-blue"
          disabled={walkStops.length === 0}
        >
          Street view
        </button>
        <button
          aria-pressed={showAll}
          onClick={() => setShowAll((v) => !v)}
          className={`min-h-11 flex-none rounded-control border px-3 text-[14px] font-semibold ${showAll ? "border-yellow bg-yellow text-fixed-ink" : "border-line bg-panel text-ink"}`}
        >
          All {c.projects.length}
        </button>
      </div>
      {street && (
        <StreetView
          catalog={c}
          walks={walks}
          stops={walkStops}
          start={street}
          target={guide}
          onTarget={setGuideTo}
          onClose={() => setStreet(null)}
        />
      )}
    </div>
  );
}

function MapButton({
  label,
  onClick,
  highlight,
  children,
}: {
  label: string;
  onClick: () => void;
  highlight?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold shadow-sm ${highlight ? "border-yellow bg-yellow text-fixed-ink" : "border-line bg-bg text-ink"}`}
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
        {children}
      </svg>
      {label}
    </button>
  );
}

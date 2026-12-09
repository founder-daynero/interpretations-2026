"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { CampusMap2D } from "@/components/CampusMap2D";
import dynamic from "next/dynamic";
import { LazyCampusScene as CampusScene, usePreload3D, useWebgl } from "@/components/map3d/lazy";
import type { Focus } from "@/components/map3d/CampusScene";
import { Button } from "@/components/ui";
import { floorName, projectPosition, walkMinutes } from "@/lib/domain/campus";
import { currentPin } from "@/lib/domain/types";
import { RouteSteps, type StepView } from "@/components/RouteSteps";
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
/** How long the opening look at the whole campus holds before flying to step 1, and the flight. */
const INTRO_HOLD = 1400;
const INTRO_FLIGHT = 1700;
/** The scene's FAR_ZOOM, repeated here so the map page doesn't pull three.js into its own bundle. */
const FAR_ZOOM = 240;
/** Preview builds replay the opening on every visit and offer a Replay button. */
const INTRO_ALWAYS = process.env.NEXT_PUBLIC_INTRO_ALWAYS === "1";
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
  const { setHere, setGate } = useActions();
  // The "You are here" pill doubles as the way to change it (TRIZ 6), and opens by itself to ask when
  // the site is only guessing where you are (TRIZ 22).
  const [askHere, setAskHere] = useState(() => params.get("here") === "1");
  const { stops, legs } = useMemo(() => routeGeometry(plan, from, c), [plan, from, c]);
  const hasWebgl = useWebgl();
  // One map: the 3D campus. The 2D/3D switch was a second way to do the same thing. The flat plan is
  // kept only for phones that cannot draw 3D at all, so they still get a map rather than a blank.
  const ready3d = usePreload3D(hasWebgl === true);
  const mode = hasWebgl === null ? null : hasWebgl ? (ready3d ? "3d" : "loading") : "2d";
  const walks = useMemo(
    () => buildWalks(c.buildings, c.settings.metresPerUnit),
    [c.buildings, c.settings.metresPerUnit],
  );
  const walkStops = useMemo(() => buildStops(walks), [walks]);
  // Whole buildings first; pick a floor to cut them open.
  // undefined until the visitor picks: then the route's first step decides (see below).
  const [floorChoice, setFloor] = useState<number | null | undefined>(undefined);
  // Street view: where you stand, and the project it guides you to.
  const [street, setStreet] = useState<Stop | null>(null);
  const [guideTo, setGuideTo] = useState<string | null | undefined>(undefined);

  // ?to=p12 focuses a project, e.g. from "Walk me there".
  const to = params.get("to");
  const target = to ? c.byId.get(to) : undefined;
  // ?b=<building> opens a building, e.g. "Show on map" on a live event.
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
  const graph = useMemo(() => routeGraph(walkStops), [walkStops]);
  const directions = useMemo(() => {
    if (!guide) return null;
    // A gate is a reception inside a building (ROOH's front desk), so start from the footage nearest to it
    // in any building; elsewhere outdoors means the courtyard. Matching the start to the "You are here"
    // pin keeps step 1 and the yellow line beginning where the visitor actually stands.
    const startStop =
      nearestStop(walkStops, from, from.buildingId ?? (from.source === "gate" ? undefined : OUTDOORS), from.floor) ??
      nearestStop(walkStops, from);
    const tp = projectPosition(guide, c);
    const pin = currentPin(guide);
    const goal = goalStop(walkStops, tp, guide.buildingId, guide.floor, pin);
    if (!startStop || !goal) return null;
    const route = routeTo(graph, walkStops, goal);
    const legs = routeSteps(route, startStop);
    // The walk itself, from where you are to the room, ending at the project's pin.
    const path = [{ x: from.x, z: from.z }, ...routePath(route, startStop), { x: tp.x, z: tp.z }];
    // The street-view spots the walk passes, shown as dots to tap for a look around.
    const onRoute: Stop[] = [startStop];
    for (let s: Stop = startStop, i = 0; i < 400; i++) {
      const hop = route.next.get(s.id);
      if (!hop) break;
      onRoute.push(hop.to);
      s = hop.to;
    }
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
      onRoute,
      views,
      goal,
      tp,
      minutes: walkMinutes(from, { ...tp, buildingId: guide.buildingId, floor: guide.floor }, c.buildings, c.settings),
    };
  }, [guide, walkStops, from, graph, c]);
  // When the route starts indoors, open that floor so the yellow line is visible from the first step
  // instead of hidden under a roof.
  const firstLeg = directions?.legs[0];
  /**
   * The opening sequence. "overview": the whole campus, whole blocks, the whole route drawn over them.
   * "guiding": following the steps, with the buildings the route doesn't enter ghosted. "free": the
   * visitor zoomed out to the campus themselves, so nothing is ghosted.
   */
  const [intro, setIntro] = useState<"overview" | "flying" | "guiding" | "free">("guiding");
  const floor =
    intro === "overview"
      ? null
      : floorChoice !== undefined
        ? floorChoice
        : mode === "3d" && firstLeg && firstLeg.buildingId !== OUTDOORS
          ? firstLeg.floor
          : null;
  const [step, setStep] = useState({ key: "", i: 0 });
  const stepKey = `${guide?.id}-${directions?.goal.id}`;
  const stepIndex = step.key === stepKey ? step.i : 0;
  /** Show step `i` on the map: fly to it and, inside a building, open its floor. */
  const goToStep = (i: number, duration?: number) => {
    if (!directions) return;
    const n = directions.views.length;
    const k = Math.max(0, Math.min(n - 1, i));
    setStep({ key: stepKey, i: k });
    setIntro("guiding");
    if (mode !== "3d") return;
    const leg = directions.legs[k];
    if (!leg) {
      setFocus({ x: directions.tp.x, z: directions.tp.z, distance: 34, key: Date.now(), duration });
      setFloor(guide?.floor ?? null);
      return;
    }
    setFocus({
      x: (leg.start.x + leg.end.x) / 2,
      z: (leg.start.z + leg.end.z) / 2,
      distance: leg.kind === "lift" ? 40 : 48,
      key: Date.now(),
      duration,
    });
    setFloor(leg.buildingId === OUTDOORS ? null : leg.kind === "lift" ? (leg.toFloor ?? null) : leg.floor);
  };
  const streetAtStep = () => {
    if (!directions) return;
    const leg = directions.legs[stepIndex];
    const s = leg ? nearestStop(walkStops, leg.start, leg.buildingId, leg.floor) : directions.goal;
    if (s) setStreet(s);
  };
  // Play the opening once per route per visit: the campus as it stands, so the model can be matched to
  // the real blocks, then down to where step 1 starts.
  const goToStepRef = useRef(goToStep);
  useEffect(() => {
    goToStepRef.current = goToStep;
  });
  const [replays, setReplays] = useState(0);
  // The 3D scene has drawn its first frames: the hold on the campus counts from here, not from when the
  // page asked for it, or a slow phone would spend the hold compiling shaders.
  const [sceneReady, setSceneReady] = useState(false);
  const introKey = mode === "3d" && directions ? `interp26-intro:${stepKey}` : null;
  useEffect(() => {
    if (!introKey) return;
    if (!INTRO_ALWAYS && !replays && sessionStorage.getItem(introKey)) return;
    sessionStorage.setItem(introKey, "1");
    const start = setTimeout(() => {
      setIntro("overview");
      setBuilding(null);
      // Open straight on the whole campus, pulled back further on a portrait screen so it all fits.
      const box = document.querySelector("[data-testid=map-3d]")?.getBoundingClientRect();
      const aspect = box ? box.width / Math.max(1, box.height) : 1;
      const distance = Math.min(FAR_ZOOM, 100 * (aspect < 1.2 ? 1.2 / aspect : 1));
      // Centred on the blocks themselves, not the plan's origin, so no building is cut off at an edge.
      const xs = c.buildings.flatMap((b) => [b.x - b.w / 2, b.x + b.w / 2]);
      const zs = c.buildings.flatMap((b) => [b.z - b.d / 2, b.z + b.d / 2]);
      const mid = (v: number[]) => (v.length ? (Math.min(...v) + Math.max(...v)) / 2 : 0);
      setFocus({ x: mid(xs), z: mid(zs), distance, key: Date.now(), duration: 0, far: true });
    }, 0);
    return () => clearTimeout(start);
  }, [introKey, replays, c.buildings]);
  useEffect(() => {
    if (intro !== "overview" || !sceneReady) return;
    const hold = setTimeout(() => {
      goToStepRef.current(0, INTRO_FLIGHT);
      setIntro("flying");
    }, INTRO_HOLD);
    return () => clearTimeout(hold);
  }, [intro, sceneReady, replays]);
  useEffect(() => {
    if (intro !== "flying") return;
    const landed = setTimeout(() => setIntro("guiding"), INTRO_FLIGHT);
    return () => clearTimeout(landed);
  }, [intro]);
  /** A touch during the opening hands the map over at once: no flight the visitor didn't ask for. */
  const stopIntro = () => {
    if (intro === "overview") setIntro("guiding");
  };
  // The buildings the route goes into, and where it starts and ends; the rest are ghosted while guiding.
  const routeBuildings = useMemo(() => {
    if (!directions || !guide) return null;
    const ids = [...directions.legs.map((l) => l.buildingId), guide.buildingId, from.buildingId];
    return new Set(ids.filter((id): id is string => Boolean(id) && id !== OUTDOORS));
  }, [directions, guide, from.buildingId]);
  const ghost =
    (intro === "guiding" || intro === "flying") && routeBuildings && !selected
      ? c.buildings.filter((b) => !routeBuildings.has(b.id)).map((b) => b.id)
      : undefined;
  /** Street view of the courtyard: from the fixed 360° button, or by tapping the lawn itself. */
  const openCourtyard = () => {
    const s = nearestStop(walkStops, from, OUTDOORS, 0);
    if (s) setStreet(s);
  };
  const showSteps = Boolean(directions && !selected && mode !== null);
  // Draw the leg being guided along the real walks, not door to door, so the line matches the steps.
  const guidingNext = guide && next?.kind === "project" && next.id === guide.id;
  const shownLegs = directions ? [directions.path, ...(guidingNext ? legs.slice(1) : legs)] : legs;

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
              showAll={false}
              floor={floor}
              walkStops={directions?.onRoute}
              onSelectStop={setStreet}
              onSelectCourtyard={openCourtyard}
              focus={focus}
              selectedBuilding={building}
              onSelectBuilding={(id) => setBuilding(id || null)}
              onSelectProject={(id) => router.push(`/projects/${c.byId.get(id)?.n}`)}
              paused={!!street}
              ghost={ghost}
              routeOnTop={intro === "overview"}
              farZoom={intro === "overview" || intro === "flying"}
              onUserMove={stopIntro}
              onReady={() => setSceneReady(true)}
            />
          </div>
        ) : mode === "loading" ? (
          <div className="absolute inset-0 grid place-items-center" data-testid="map-loading" role="status">
            <p className="eyebrow animate-pulse text-muted">Building the campus…</p>
          </div>
        ) : mode === "2d" ? (
          <div className="absolute inset-0 grid place-items-center p-2 pt-16 pb-12">
            <CampusMap2D
              className="!h-full max-h-full"
              showAll={false}
              onSelectBuilding={setBuilding}
              onSelectProject={(id) => router.push(`/projects/${c.byId.get(id)?.n}`)}
            />
          </div>
        ) : null}
        <div className="absolute top-3 right-16 left-3 flex items-start gap-2">
          <div className="relative mr-auto min-w-0">
            {/* One pill does three jobs: where you are (tap to fly back to it), Change, and Campus to
                zoom out. It replaces the separate Whole campus and Me buttons. */}
            <div
              className={`flex min-h-10 max-w-full min-w-0 items-stretch overflow-hidden rounded-full border text-[13px] shadow-sm ${from.source === "unknown" ? "border-[#e52e82] bg-[#e52e82] text-white" : "border-line bg-bg text-ink"}`}
            >
              <button
                className="flex min-w-0 items-center gap-2 pr-2 pl-3 text-left"
                data-testid="here-status"
                aria-expanded={from.source === "unknown" ? askHere : undefined}
                onClick={() => (from.source === "unknown" ? setAskHere((o) => !o) : flyTo(from.x, from.z, 40))}
              >
                <span
                  className={`inline-block size-3 flex-none rounded-full ${from.source === "unknown" ? "bg-white" : "bg-[#e52e82]"}`}
                  aria-hidden
                />
                <span className="truncate">
                  {from.source === "unknown" ? (
                    <>
                      <strong>Where are you?</strong> Tap to tell us
                    </>
                  ) : (
                    <>
                      <strong>You:</strong> {from.label.replace(/^at (the )?/, "")}
                    </>
                  )}
                </span>
              </button>
              {from.source !== "unknown" && (
                <button
                  className="flex-none pr-3 font-semibold underline"
                  aria-expanded={askHere}
                  onClick={() => setAskHere((o) => !o)}
                >
                  Change
                </button>
              )}
              {mode === "3d" && (
                <button
                  className={`flex-none border-l px-3 font-semibold ${from.source === "unknown" ? "border-white/40" : "border-line"}`}
                  onClick={() => {
                    setBuilding(null);
                    setFloor(null);
                    setIntro("free");
                    flyTo(0, 0, 90);
                  }}
                >
                  Campus
                </button>
              )}
            </div>
            {askHere && (
              <div
                className="absolute top-12 left-0 z-20 w-[min(340px,calc(100vw-24px))] rounded-card border border-line bg-bg p-3 text-ink shadow-[0_8px_30px_#0003]"
                data-testid="here-picker"
              >
                <p className="font-condensed text-[18px] font-bold">Where are you right now?</p>
                <p className="text-[13px] text-muted">Your route starts from here. Scanning any QR sign sets it too.</p>
                {c.gates.some((g) => g.active) && (
                  <>
                    <p className="eyebrow mt-2.5 text-[11px] text-muted">At a gate</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {c.gates
                        .filter((g) => g.active)
                        .map((g) => (
                          <button
                            key={g.id}
                            className="min-h-10 rounded-control border border-line px-3 text-[14px] font-semibold"
                            onClick={() => {
                              setGate(g.id, false);
                              setAskHere(false);
                            }}
                          >
                            {g.name}
                          </button>
                        ))}
                    </div>
                  </>
                )}
                <p className="eyebrow mt-2.5 text-[11px] text-muted">Inside a building</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {c.buildings.map((b) => (
                    <button
                      key={b.id}
                      className={`min-h-10 rounded-control border px-3 text-[14px] font-semibold ${from.source === "chosen" && from.buildingId === b.id ? "border-[#e52e82] bg-[#e52e82] text-white" : "border-line"}`}
                      onClick={() => {
                        setHere(b.id);
                        setAskHere(false);
                      }}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        {INTRO_ALWAYS && mode === "3d" && directions && (
          <button
            className="absolute top-16 left-3 z-10 min-h-10 rounded-full border border-fixed-ink bg-yellow px-3.5 text-[13px] font-semibold text-fixed-ink shadow-sm"
            onClick={() => setReplays((n) => n + 1)}
            data-testid="replay-intro"
          >
            Replay intro
          </button>
        )}
        {/* The courtyard's street view, pinned top right so it never drifts or hides behind a block as the
            camera moves. The floor rail sits under it. */}
        {mode === "3d" && walkStops.length > 0 && (
          <button
            onClick={openCourtyard}
            className="absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full border-2 border-fixed-ink bg-[#3bc0ce] font-condensed text-[13px] font-bold text-fixed-ink shadow-[0_2px_0_#000] transition-transform duration-150 ease-out active:scale-95"
            data-testid="courtyard-street-view"
            aria-label="Street view of the courtyard"
          >
            360°
          </button>
        )}
        {/* TRIZ 7 (nested doll): the floor rail opens inside a building, or when a route step goes indoors,
            where floors mean something; over the whole campus and the courtyard it did nothing. */}
        {mode === "3d" && (selected || floor !== null) && (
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
        {showSteps && directions && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10">
            <RouteSteps
              steps={directions.views}
              index={stepIndex}
              onIndex={goToStep}
              to={guide!.title}
              minutes={directions.minutes}
              onStreetView={walkStops.length ? streetAtStep : undefined}
            />
            <Link
              href={`/directions?to=${guide!.id}`}
              className="pointer-events-auto mx-auto mt-1 block w-fit rounded-control bg-bg/90 px-3 py-1 text-sm font-semibold text-ink underline"
            >
              Step list with door photos
            </Link>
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
                    {s.picks.includes(p.id) ? " · in your plan" : ""}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="flex flex-none gap-2 border-t border-line bg-bg p-2.5">
        <FindBox
          onProject={(id) => {
            setBuilding(null);
            setGuideTo(undefined);
            router.replace(`/map?to=${id}`);
            setFocus(null);
          }}
          onBuilding={(id) => {
            const b = c.buildings.find((x) => x.id === id);
            if (!b) return;
            if (mode === "3d") flyTo(b.x, b.z, 30);
            setBuilding(b.id);
          }}
        />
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

/**
 * One box finds a project (by name or number) or a building (TRIZ 6, universality): it replaces the
 * building drop-down, which couldn't find a project at all.
 */
function FindBox({ onProject, onBuilding }: { onProject: (id: string) => void; onBuilding: (id: string) => void }) {
  const c = useCatalog();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const term = q.trim().toLowerCase();
  const buildings = c.buildings.filter((b) => !term || b.name.toLowerCase().includes(term));
  // An interest name ("film", "games") finds its projects too, so a visitor can search by what they like.
  const clusterHit = new Set(
    c.clusters.filter((k) => term && (k.name + " " + k.official).toLowerCase().includes(term)).map((k) => k.id),
  );
  const projects = term
    ? c.projects
        .filter(
          (p) =>
            p.title.toLowerCase().includes(term) || String(p.n) === term || p.clusters.some((k) => clusterHit.has(k)),
        )
        .slice(0, 8)
    : [];
  const pick = (fn: () => void) => {
    fn();
    setQ("");
    setOpen(false);
  };
  return (
    <div className="relative min-w-0 flex-1">
      <input
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Find a project, interest or building"
        aria-label="Find a project, interest or building"
        className="min-h-11 w-full min-w-0 rounded-control border border-line bg-bg px-3 text-[14px] text-ink"
        data-testid="find-box"
      />
      {open && (projects.length > 0 || buildings.length > 0) && (
        <ul
          role="listbox"
          className="absolute bottom-full left-0 z-30 mb-1.5 max-h-72 w-[min(340px,calc(100vw-20px))] overflow-auto rounded-card border border-line bg-bg py-1 text-ink shadow-[0_8px_30px_#0003]"
        >
          {projects.map((p) => (
            <li key={p.id}>
              <button
                role="option"
                aria-selected={false}
                className="flex min-h-11 w-full items-center gap-2 px-3 text-left text-[14px]"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(() => onProject(p.id))}
              >
                <span className="grid size-6 flex-none place-items-center bg-yellow text-[11px] font-bold text-fixed-ink">
                  {p.n}
                </span>
                <span className="min-w-0 truncate">
                  {p.title} <span className="text-muted">· {c.buildingName(p.buildingId)}</span>
                </span>
              </button>
            </li>
          ))}
          {buildings.length > 0 && <li className="eyebrow px-3 pt-2 text-[11px] text-muted">Buildings</li>}
          {buildings.map((b) => (
            <li key={b.id}>
              <button
                role="option"
                aria-selected={false}
                className="flex min-h-11 w-full items-center px-3 text-left text-[14px] font-semibold"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(() => onBuilding(b.id))}
              >
                {b.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

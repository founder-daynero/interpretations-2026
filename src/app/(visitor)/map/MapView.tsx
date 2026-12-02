"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { CampusMap2D } from "@/components/CampusMap2D";
import dynamic from "next/dynamic";
import { LazyCampusScene as CampusScene, usePreload3D, useWebgl } from "@/components/map3d/lazy";
import type { Focus } from "@/components/map3d/CampusScene";
import { Button } from "@/components/ui";
import { projectPosition } from "@/lib/domain/campus";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions, usePlan, useVisitor } from "@/lib/visitor/hooks";
import { routeGeometry } from "@/lib/visitor/route-geometry";
import { buildStops, buildWalks, floorsWithWalks, nearestStop, OUTDOORS, type Stop } from "@/lib/streetview/walks";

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
      return { focus: { x: q.x, z: q.z, distance: 26, key: 0 }, building: target.buildingId };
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

  const select =
    "min-h-11 min-w-0 flex-1 rounded-control border-2 border-ink bg-bg px-2 font-condensed text-[15px] font-semibold tracking-[0.04em] text-ink uppercase";

  return (
    <div className="flex h-[calc(100dvh-var(--header-h)-var(--tabbar-h))] min-h-[480px] flex-col">
      <h1 className="sr-only">Campus map</h1>
      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#000]">
        {mode === "3d" ? (
          <div className="absolute inset-0 isolate z-0" data-testid="map-3d">
            <CampusScene
              paused={street !== null}
              catalog={c}
              stops={stops}
              legs={legs}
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
            className="mr-auto flex min-h-10 min-w-0 items-center gap-2 rounded-control border-2 border-white bg-black px-3 text-[13px] text-white"
            data-testid="here-status"
          >
            <span className="inline-block size-3 flex-none rounded-full bg-[#e52e82]" aria-hidden />
            <span className="truncate">
              <strong>You are here:</strong> {from.label}
            </span>
            {from.source === "chosen" && (
              <button className="flex-none font-semibold text-yellow underline" onClick={() => setHere(null)}>
                Undo
              </button>
            )}
          </p>
          {hasWebgl && (
            <div
              role="group"
              aria-label="Map view"
              className="flex flex-none overflow-hidden rounded-control border-2 border-white bg-black font-condensed text-[15px] font-semibold tracking-[0.05em] uppercase"
            >
              {(["2d", "3d"] as const).map((m) => (
                <button
                  key={m}
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                  className={`min-h-10 min-w-12 px-3 ${mode === m ? "bg-yellow text-fixed-ink" : "text-white"}`}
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
            className="absolute top-16 right-3 flex flex-col overflow-hidden rounded-control border-2 border-white bg-black font-display text-lg"
          >
            <button
              aria-pressed={floor === null}
              aria-label="Whole buildings"
              onClick={() => setFloor(null)}
              className={`h-10 w-10 font-condensed text-[13px] font-bold tracking-[0.04em] uppercase ${floor === null ? "bg-yellow text-fixed-ink" : "text-white"}`}
            >
              All
            </button>
            {FLOORS.map((f) => (
              <button
                key={f}
                aria-pressed={floor === f}
                aria-label={f === 0 ? "Ground floor" : `Floor ${f}`}
                onClick={() => setFloor(f)}
                className={`size-10 ${floor === f ? "bg-yellow text-fixed-ink" : "text-white"}`}
              >
                {floorShort(f)}
              </button>
            ))}
          </div>
        )}
        {mode === "3d" && !selected && (
          <div className="absolute right-3 bottom-12 flex flex-col items-end gap-2">
            <MapButton label="Whole campus" onClick={() => flyTo(0, 0, 90)}>
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </MapButton>
            <MapButton label="Me" onClick={() => flyTo(from.x, from.z, 40)}>
              <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
            </MapButton>
            {next && (
              <MapButton label="Next stop" onClick={() => flyTo(next.x, next.z, 24)} highlight>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </MapButton>
            )}
          </div>
        )}
        <ul
          aria-label="Key"
          className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-black/80 px-3 py-2 text-[12px] text-white"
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
        {selected && (
          <div className="absolute bottom-3 left-3 z-10 w-[min(360px,calc(100%-24px))] rounded-card border-2 border-ink bg-bg p-4 shadow-[6px_6px_0_#fbed21]">
            <button
              className="absolute top-1.5 right-1.5 size-10 text-2xl text-muted"
              aria-label="Close"
              onClick={() => setBuilding(null)}
            >
              ×
            </button>
            <h3 className="text-[21px] font-semibold uppercase">{selected.name}</h3>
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
                        className={`grid size-10 place-items-center rounded-control border-2 font-display text-base ${has ? "border-fixed-ink bg-yellow text-fixed-ink" : "border-line text-muted line-through"}`}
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
      <div className="flex flex-none gap-2 border-t-2 border-ink bg-bg p-2.5">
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
          className="min-h-11 min-w-0 flex-1 rounded-control border-2 border-fixed-ink bg-yellow px-2 font-condensed text-[15px] font-semibold tracking-[0.04em] text-fixed-ink uppercase"
          disabled={walkStops.length === 0}
        >
          Street view
        </button>
        <button
          aria-pressed={showAll}
          onClick={() => setShowAll((v) => !v)}
          className={`min-h-11 flex-none rounded-control border-2 border-ink px-2.5 font-condensed text-[15px] font-semibold tracking-[0.04em] uppercase ${showAll ? "bg-ink text-bg" : "text-ink"}`}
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
      className={`flex min-h-10 items-center gap-1.5 rounded-control border-2 px-2.5 font-condensed text-[14px] font-semibold tracking-[0.04em] uppercase ${highlight ? "border-fixed-ink bg-yellow text-fixed-ink" : "border-white bg-black text-white"}`}
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
        {children}
      </svg>
      {label}
    </button>
  );
}

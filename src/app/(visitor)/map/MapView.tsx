"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState, useSyncExternalStore } from "react";
import { CampusMap2D } from "@/components/CampusMap2D";
import { MediaViewer } from "@/components/map3d/MediaViewer";
import type { Focus } from "@/components/map3d/CampusScene";
import { Button } from "@/components/ui";
import { projectPosition } from "@/lib/domain/campus";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions, usePlan, useVisitor } from "@/lib/visitor/hooks";
import { routeGeometry } from "@/lib/visitor/route-geometry";

const CampusScene = dynamic(() => import("@/components/map3d/CampusScene"), {
  ssr: false,
  loading: () => <p className="grid h-full place-items-center text-muted">Loading the 3D campus…</p>,
});

let webgl: boolean | undefined;
function webglAvailable(): boolean {
  if (webgl === undefined) {
    try {
      const c = document.createElement("canvas");
      webgl = Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const noSubscribe = () => () => {};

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
  const hasWebgl = useSyncExternalStore(noSubscribe, webglAvailable, () => null);
  const [modeChoice, setMode] = useState<"3d" | "2d" | null>(null);
  const mode = modeChoice ?? (hasWebgl === null ? null : hasWebgl ? "3d" : "2d");
  const [showAll, setShowAll] = useState(true);
  const [showFloors, setShowFloors] = useState(true);
  const [zone, setZone] = useState<string | null>(null);

  // ?to=p12 focuses a project, e.g. from "Walk me there".
  const to = params.get("to");
  const target = to ? c.byId.get(to) : undefined;
  const initial = useMemo(() => {
    if (!target) return { focus: null, building: null };
    const q = projectPosition(target, c);
    return { focus: { x: q.x, z: q.z, distance: 26, key: 0 }, building: target.buildingId };
  }, [target, c]);
  const [focusChoice, setFocus] = useState<Focus | null>(null);
  const [buildingChoice, setBuilding] = useState<string | null | undefined>(undefined);
  const focus = focusChoice ?? initial.focus;
  const building = buildingChoice === undefined ? initial.building : buildingChoice;

  const flyTo = (x: number, z: number, distance = 22) => setFocus({ x, z, distance, key: Date.now() });

  const selected = building ? c.buildings.find((b) => b.id === building) : undefined;
  const inside = selected ? c.projects.filter((p) => p.buildingId === selected.id) : [];
  const openZone = zone ? c.zones.find((z) => z.id === zone) : undefined;
  const next = stops[0];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-[clamp(42px,7vw,68px)]">Campus map</h1>
        <p className="text-sm text-muted">{stops.length} stops to go. Yellow is your route.</p>
      </div>
      <p className="mb-3 flex flex-wrap items-center gap-x-2 text-sm" data-testid="here-status">
        <span className="inline-block size-3 rounded-full bg-[#e52e82]" aria-hidden />
        <span>
          <strong>You are here:</strong> {from.label}
          {from.source === "unknown" && " (scan the gate QR code or tap a badge so we know where you are)"}
          {from.source === "chosen" && " (you set this)"}
        </span>
        {from.source === "chosen" && (
          <button className="font-semibold text-blue underline" onClick={() => setHere(null)}>
            Undo
          </button>
        )}
      </p>
      {/* On phones the controls scroll sideways in one row, so the map itself stays on screen. */}
      <div className="-mx-[max(3vw,16px)] mb-3 flex items-center gap-2 overflow-x-auto px-[max(3vw,16px)] pb-1 whitespace-nowrap md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0 [&>*]:shrink-0">
        {mode === "3d" && (
          <>
            <Button className="min-h-10" onClick={() => flyTo(0, 0, 90)}>
              Overview
            </Button>
            <Button variant="ghost" className="min-h-10" onClick={() => flyTo(from.x, from.z, 45)}>
              Where am I?
            </Button>
            <Button
              variant="ghost"
              className="min-h-10"
              onClick={() => setFocus({ x: -4, z: 0, distance: 16, eyeLevel: true, key: Date.now() })}
            >
              Stand in the courtyard
            </Button>
            {next && (
              <Button variant="coral" className="min-h-10" onClick={() => flyTo(next.x, next.z, 24)}>
                Next stop
              </Button>
            )}
            <select
              aria-label="Go to building"
              className="min-h-10 rounded-control border-2 font-condensed uppercase tracking-[0.05em] border-blue bg-bg px-3 font-semibold text-blue"
              value=""
              onChange={(e) => {
                const b = c.buildings.find((x) => x.id === e.target.value);
                if (b) {
                  flyTo(b.x, b.z, 30);
                  setBuilding(b.id);
                }
              }}
            >
              <option value="">Go to building…</option>
              {c.buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </>
        )}
        <select
          aria-label="Open a 360° walk-through"
          className="min-h-10 rounded-control border-2 font-condensed uppercase tracking-[0.05em] border-blue bg-bg px-3 font-semibold text-blue"
          value=""
          onChange={(e) => e.target.value && setZone(e.target.value)}
        >
          <option value="">360° walk-throughs…</option>
          {c.zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            className="size-5 accent-[var(--blue)]"
            checked={showAll}
            onChange={(e) => setShowAll(e.target.checked)}
          />
          All {c.projects.length} projects
        </label>
        {mode === "3d" && (
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              className="size-5 accent-[var(--blue)]"
              checked={showFloors}
              onChange={(e) => setShowFloors(e.target.checked)}
            />
            Upper floors
          </label>
        )}
        <Button
          variant="ghost"
          className="min-h-10"
          onClick={() => setMode(mode === "3d" ? "2d" : "3d")}
          disabled={mode === null}
        >
          {mode === "3d" ? "Flat map" : "3D map"}
        </Button>
      </div>
      <div className="relative overflow-hidden rounded-card border-2 border-ink bg-[#0b0b0b]">
        {mode === "3d" ? (
          <div className="h-[calc(100dvh-280px)] min-h-[380px] md:h-[calc(100dvh-240px)]" data-testid="map-3d">
            <CampusScene
              catalog={c}
              stops={stops}
              legs={legs}
              from={from}
              collected={s.collected}
              showAll={showAll}
              showFloors={showFloors}
              focus={focus}
              selectedBuilding={building}
              onSelectBuilding={(id) => setBuilding(id || null)}
              onSelectProject={(id) => router.push(`/projects/${c.byId.get(id)?.n}`)}
              onSelectZone={setZone}
            />
          </div>
        ) : mode === "2d" ? (
          <CampusMap2D
            className="max-h-[calc(100dvh-220px)] min-h-[380px]"
            showAll={showAll}
            onSelectBuilding={setBuilding}
            onSelectProject={(id) => router.push(`/projects/${c.byId.get(id)?.n}`)}
          />
        ) : (
          <div className="h-[420px]" />
        )}
        {selected && (
          <div className="absolute bottom-3 left-3 w-[min(360px,calc(100%-24px))] rounded-card border-2 border-ink bg-bg p-4 shadow-[6px_6px_0_#fbed21]">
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
      {openZone && <MediaViewer zone={openZone} onClose={() => setZone(null)} />}
    </div>
  );
}

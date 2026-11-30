"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { CampusMap2D } from "@/components/CampusMap2D";
import { MediaViewer } from "@/components/map3d/MediaViewer";
import { LazyCampusScene as CampusScene, usePreload3D, useWebgl } from "@/components/map3d/lazy";
import type { Focus } from "@/components/map3d/CampusScene";
import { Button } from "@/components/ui";
import { projectPosition } from "@/lib/domain/campus";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions, usePlan, useVisitor } from "@/lib/visitor/hooks";
import { routeGeometry } from "@/lib/visitor/route-geometry";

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
  const [zone, setZone] = useState<string | null>(null);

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
  const openZone = zone ? c.zones.find((z) => z.id === zone) : undefined;
  const next = stops[0];

  const select =
    "min-h-11 min-w-0 flex-1 rounded-control border-2 border-ink bg-bg px-2 font-condensed text-[15px] font-semibold tracking-[0.04em] text-ink uppercase";

  return (
    <div className="flex h-[calc(100dvh-var(--header-h)-var(--tabbar-h))] min-h-[480px] flex-col">
      <h1 className="sr-only">Campus map</h1>
      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#000]">
        {mode === "3d" ? (
          <div className="absolute inset-0 isolate z-0" data-testid="map-3d">
            <CampusScene
              catalog={c}
              stops={stops}
              legs={legs}
              from={from}
              collected={s.collected}
              showAll={showAll}
              showFloors
              focus={focus}
              selectedBuilding={building}
              onSelectBuilding={(id) => setBuilding(id || null)}
              onSelectProject={(id) => router.push(`/projects/${c.byId.get(id)?.n}`)}
              onSelectZone={setZone}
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
          <li>Tap a building to look inside</li>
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
        <select
          aria-label="Open a 360° walk-through"
          className={select}
          value=""
          onChange={(e) => e.target.value && setZone(e.target.value)}
        >
          <option value="">360° tours</option>
          {c.zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
        <button
          aria-pressed={showAll}
          onClick={() => setShowAll((v) => !v)}
          className={`min-h-11 flex-none rounded-control border-2 border-ink px-2.5 font-condensed text-[15px] font-semibold tracking-[0.04em] uppercase ${showAll ? "bg-ink text-bg" : "text-ink"}`}
        >
          All {c.projects.length}
        </button>
      </div>
      {openZone && <MediaViewer zone={openZone} onClose={() => setZone(null)} />}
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

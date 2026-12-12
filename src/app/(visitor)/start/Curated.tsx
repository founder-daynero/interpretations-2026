"use client";
import type { CSSProperties } from "react";
import { Swatch } from "@/components/ui";
import { floorName } from "@/lib/domain/campus";
import { clusterColour, inkOn } from "@/lib/theme";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { usePlan, useVisitor } from "@/lib/visitor/hooks";

/**
 * Between the questions and the plan: says plainly that the route was picked for this visitor, from
 * what they told us, and shows the picks arriving one by one. One button on to My plan.
 */
export function Curated({ onContinue }: { onContinue: () => void }) {
  const c = useCatalog();
  const s = useVisitor();
  const { plan, now } = usePlan();
  const loved = Object.entries(s.prefs)
    .filter(([, v]) => v === "love" || v === "like")
    .map(([id]) => c.clusters.find((k) => k.id === id))
    .filter((k) => k !== undefined);
  const stops = plan.stops.filter((st) => st.kind === "project");
  // From setting off to leaving the last stop, rounded to five minutes.
  const minutes = plan.stops.length ? Math.max(5, Math.round((plan.end - now) / 5) * 5) : 0;
  const from = loved.length
    ? loved.length === 1
      ? loved[0].name
      : `${loved
          .slice(0, -1)
          .map((k) => k.name)
          .join(", ")} and ${loved.at(-1)!.name}`
    : "across the whole show";

  return (
    <div className="relative mx-auto flex min-h-full max-w-[720px] flex-col gap-5 px-[max(4vw,16px)] py-[clamp(24px,5vw,56px)]">
      <p className="eyebrow text-yellow">Curated for you</p>
      <h1 className="text-[clamp(40px,8vw,80px)] leading-[0.98]">
        Your visit,
        <br />
        <span className="highlight">curated.</span>
      </h1>
      <p className="max-w-[44ch] text-[18px]">
        We picked {stops.length} {stops.length === 1 ? "project" : "projects"}
        {loved.length ? <> from {from}</> : <> {from}</>}, in the order that walks best. About {minutes} minutes.
      </p>
      <ol className="flex flex-col gap-2" aria-label="Your picks">
        {stops.map((st, i) => (
          <li
            key={st.project.id}
            className="tile-in flex items-center gap-3 rounded-card border border-white/15 bg-white/5 px-3 py-2.5"
            style={{ animationDelay: `${250 + i * 140}ms` } as CSSProperties}
          >
            <span
              className="grid size-8 flex-none place-items-center rounded-full border-2 border-white font-display text-sm"
              style={{
                background: clusterColour(st.project.clusters[0] ?? ""),
                color: inkOn(clusterColour(st.project.clusters[0] ?? "")),
              }}
            >
              {i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <b className="block truncate font-condensed text-[18px] leading-tight uppercase">{st.project.title}</b>
              <span className="flex items-center gap-1.5 text-[13px] text-white/70">
                <Swatch color={clusterColour(st.project.clusters[0] ?? "")} className="size-2.5" />
                {c.clusters.find((k) => k.id === st.project.clusters[0])?.name ?? "Project"} ·{" "}
                {c.buildingName(st.project.buildingId)}, {floorName(st.project.floor)}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <p className="text-[14px] text-white/70">You can swap or drop any stop on the next screen.</p>
      <button
        className="tile-in mt-1 inline-flex min-h-14 items-center justify-center rounded-control border-2 border-yellow bg-yellow px-5 font-condensed text-[18px] font-semibold tracking-[0.05em] text-fixed-ink uppercase transition-transform duration-150 ease-out active:scale-[.97] sm:w-fit"
        style={{ animationDelay: `${300 + stops.length * 140}ms` }}
        onClick={onContinue}
        data-testid="curated-continue"
      >
        See my plan
      </button>
    </div>
  );
}

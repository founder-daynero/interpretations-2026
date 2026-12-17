"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { inkOn } from "@/components/OnboardingParts";
import { ClusterIcon } from "@/components/ClusterIcon";
import { floorName, roomLabel, roomPhrase } from "@/lib/domain/campus";
import type { Cluster, ClusterId, Project } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useVisitor } from "@/lib/visitor/hooks";
import { hasJourneys, openRoute } from "@/lib/domain/exhibitions";
import { OpenRoute } from "@/components/OpenRoute";

/**
 * Every project, filtered by discipline. The chips start on the disciplines the visitor picked at the
 * start; tapping one adds or removes it, and each chip's number says how many projects carry it. The
 * find box matches titles, descriptions and the other words people use for a field ("HCI", "3D
 * printing", "documentary"). Projects that match more of the chosen disciplines come first. Tapping a
 * tile opens its details in place.
 */
export function ProjectList() {
  const c = useCatalog();
  const s = useVisitor();
  const [open, setOpen] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  // Opens on the strands; "All projects" is the filterable grid.
  const [view, setView] = useState<"clusters" | "all">("all");
  const [chosen, setChosen] = useState<Set<ClusterId>>(
    () =>
      new Set(
        Object.entries(s.prefs)
          .filter(([, v]) => v === "like" || v === "love")
          .map(([k]) => k as ClusterId),
      ),
  );
  const toggle = (id: ClusterId) =>
    setChosen((x) => {
      const next = new Set(x);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const counts = useMemo(() => {
    const m = new Map<ClusterId, number>();
    for (const p of c.projects) for (const k of p.clusters) m.set(k, (m.get(k) ?? 0) + 1);
    return m;
  }, [c.projects]);
  const shown = useMemo(
    () => filterProjects(c.projects, c.clusters, hasJourneys(s.exhibition) ? chosen : new Set(), query),
    [c.projects, c.clusters, chosen, query, s.exhibition],
  );

  // Escape closes an open tile.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  const filtering = chosen.size > 0 || query.trim() !== "";
  // Only Interim sorts its projects into journeys: the other shows get a plain list, no journey filters.
  const journeys = hasJourneys(s.exhibition);
  if (openRoute(s.exhibition) && c.projects.length === 0)
    return (
      <div>
        <h1 className="text-[clamp(42px,7vw,68px)]">Projects</h1>
        <div className="mt-4 max-w-2xl">
          <OpenRoute exhibition={s.exhibition} />
        </div>
      </div>
    );
  return (
    <div>
      <h1 className="text-[clamp(42px,7vw,68px)]">Projects</h1>
      <p className="mt-2 max-w-[52ch] text-muted">
        {journeys
          ? "Filter and find, or browse the projects by journey. Tap a project to read about it."
          : "Find a project, or tap one to read about it."}
      </p>
      {journeys && (
        <div role="tablist" aria-label="View" className="mt-4 inline-flex rounded-full border border-line p-1">
          {(
            [
              ["all", "All projects"],
              ["clusters", "By journey"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={view === id}
              onClick={() => setView(id)}
              className={`min-h-10 rounded-full px-4 text-[14px] font-semibold ${view === id ? "bg-yellow text-fixed-ink" : "text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {journeys && view === "clusters" ? (
        <ClusterStrands picks={s.picks} />
      ) : (
        <>
          <div className="sticky top-[var(--header-h)] z-10 -mx-4 mt-4 border-b border-line bg-bg/95 px-4 pt-2 pb-3 backdrop-blur sm:mx-0 sm:px-0">
            <label className="flex min-h-11 items-center gap-2 rounded-control border border-line px-3 focus-within:border-ink">
              <span className="sr-only">Find a project</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a project, e.g. sound, theatre, El Niño"
                className="min-w-0 flex-1 bg-transparent text-[16px] outline-none"
              />
            </label>
            {journeys && (
              <ul
                aria-label="Filter by journey"
                className="mt-2 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap"
              >
                {c.clusters
                  .filter((k) => counts.get(k.id))
                  .map((k) => {
                    const on = chosen.has(k.id);
                    return (
                      <li key={k.id} className="flex-none">
                        <button
                          type="button"
                          aria-pressed={on}
                          title={k.official}
                          onClick={() => toggle(k.id)}
                          style={on ? { background: k.color, color: inkOn(k.color) } : undefined}
                          className={`flex min-h-10 items-center gap-1.5 rounded-control border px-2.5 text-[14px] font-semibold whitespace-nowrap transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[.96] ${
                            on ? "border-fixed-ink" : "border-line text-ink hover:border-ink"
                          }`}
                        >
                          <ClusterIcon id={k.id} className={`size-6 ${on ? "ring-1 ring-current" : ""}`} />
                          {k.name}
                          <span className={on ? "opacity-75" : "text-muted"}>{counts.get(k.id)}</span>
                        </button>
                      </li>
                    );
                  })}
              </ul>
            )}
            <p className="mt-1.5 flex items-center gap-3 text-[13px] text-muted" aria-live="polite">
              <span>
                {shown.length} of {c.projects.length} projects
              </span>
              {filtering && (
                <button
                  type="button"
                  className="min-h-8 underline underline-offset-2"
                  onClick={() => {
                    setChosen(new Set());
                    setQuery("");
                  }}
                >
                  Clear filters
                </button>
              )}
            </p>
          </div>

          {shown.length === 0 ? (
            <p className="mt-8 text-muted">No project matches that yet. Try another word, or clear the filters.</p>
          ) : (
            <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4" data-testid="project-grid">
              {shown.map(({ project: p, home }, i) => (
                <ProjectTile
                  key={p.id}
                  project={p}
                  home={home}
                  index={i}
                  chosen={chosen}
                  open={open === p.id}
                  onToggle={() => setOpen((o) => (o === p.id ? null : p.id))}
                  status={s.picks.includes(p.id) ? "In your plan" : undefined}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

/**
 * The seven strands, each with every project in it by name, so a visitor can plan a journey strand by
 * strand. A project in several strands is listed under each.
 */
function ClusterStrands({ picks }: { picks: string[] }) {
  const c = useCatalog();
  return (
    <div className="mt-5 grid gap-3 md:grid-cols-2" data-testid="cluster-strands">
      {c.clusters.map((k) => {
        const projects = c.projects.filter((p) => p.clusters.includes(k.id));
        if (!projects.length) return null;
        return (
          <section key={k.id} aria-labelledby={`strand-${k.id}`} className="rounded-card border border-line p-4">
            <div className="flex items-start gap-3">
              <ClusterIcon id={k.id} className="size-9" />
              <div className="min-w-0 flex-1">
                <h2 id={`strand-${k.id}`} className="font-condensed text-[22px] leading-tight font-semibold uppercase">
                  {k.name}
                </h2>
                <p className="mt-0.5 text-[14px] leading-snug text-muted">
                  {k.blurb} {projects.length} projects.
                </p>
              </div>
            </div>
            <ol className="mt-3 grid gap-1">
              {projects.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/projects/${p.n}`}
                    className="flex min-h-9 items-baseline gap-2 text-[15px] leading-snug text-ink no-underline hover:underline"
                  >
                    <span className="w-6 flex-none text-right font-display text-[15px] text-muted">{p.n}</span>
                    <span className="min-w-0 flex-1">{p.title}</span>
                    {picks.includes(p.id) && (
                      <span className="flex-none text-[12px] font-semibold text-muted">In your plan</span>
                    )}
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

function ProjectTile({
  project: p,
  home,
  index,
  chosen,
  open,
  onToggle,
  status,
}: {
  project: Project;
  home: Cluster;
  index: number;
  chosen: Set<ClusterId>;
  open: boolean;
  onToggle: () => void;
  status?: string;
}) {
  const c = useCatalog();
  const b = c.buildings.find((x) => x.id === p.buildingId);
  const tags = p.clusters.map((k) => c.clusters.find((x) => x.id === k)!).filter(Boolean);
  const panel = `project-${p.id}-more`;
  return (
    <li
      className={`tile-in ${open ? "col-span-full" : ""}`}
      style={{ animationDelay: `${Math.min(index, 12) * 28}ms` }}
    >
      <div
        className={`overflow-hidden rounded-card border bg-panel transition-[border-color] ${open ? "border-fixed-ink dark:border-ink" : "border-transparent"}`}
      >
        <i aria-hidden className="block h-1.5" style={{ background: home.color }} />
        <button
          className={`flex w-full text-left ${open ? "flex-row items-center gap-3 p-3" : "flex-col items-start gap-2 p-3"}`}
          aria-expanded={open}
          aria-controls={panel}
          onClick={onToggle}
        >
          <span
            aria-hidden
            className="grid size-14 flex-none place-items-center font-display text-[28px]"
            style={{ background: home.color, color: inkOn(home.color) }}
          >
            {p.n}
          </span>
          <span className="min-w-0 flex-1">
            <span className="sr-only">Project {p.n}. </span>
            <b className="block font-condensed text-[18px] leading-tight font-bold">{p.title}</b>
            <span className="mt-0.5 block text-[13px] text-muted">
              {c.buildingName(p.buildingId)}
              {p.roomConfirmed && p.room ? (
                <>
                  {` · ${floorName(p.floor)} · `}
                  <span
                    className={`bg-yellow px-1 font-semibold text-fixed-ink [box-decoration-break:clone] ${roomLabel(p.room).length < 16 ? "whitespace-nowrap" : ""}`}
                  >
                    {roomLabel(p.room)}
                  </span>
                </>
              ) : null}
              {status ? ` · ${status}` : ""}
            </span>
            <span className="mt-1.5 flex flex-wrap gap-1">
              {tags.map((k) => (
                <span
                  key={k.id}
                  className={`flex items-center gap-1 border py-px pr-1.5 pl-0.5 text-[11px] leading-snug font-semibold ${
                    chosen.has(k.id) ? "border-fixed-ink bg-yellow text-fixed-ink" : "border-line text-muted"
                  }`}
                >
                  <ClusterIcon id={k.id} className="size-4" />
                  {k.name}
                </span>
              ))}
            </span>
          </span>
          {open && (
            <span className="self-start text-[14px] font-semibold underline" aria-hidden>
              Close
            </span>
          )}
        </button>
        <div id={panel} hidden={!open} className="border-t border-line px-3 pt-3 pb-3.5">
          {p.fullTitle !== p.title && <p className="font-semibold">{p.fullTitle}</p>}
          <p className="mt-1 text-[16px]">{p.oneLiner}</p>
          <p className="mt-2 flex flex-wrap gap-1.5">
            {p.clusters.map((id) => {
              const k = c.clusters.find((x) => x.id === id)!;
              return (
                <span
                  key={id}
                  className="flex items-center gap-1.5 border border-line px-2 py-0.5 font-condensed text-[13px] font-semibold tracking-[0.04em] uppercase"
                >
                  <ClusterIcon id={k.id} className="size-5" />
                  {k.name}
                </span>
              );
            })}
          </p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
            <dt className="text-muted">Where</dt>
            <dd>
              {c.buildingName(p.buildingId)}
              {p.roomConfirmed ? `, ${roomPhrase(p.room)}` : " (room to be confirmed)"}, {floorName(p.floor)}
            </dd>
            <dt className="text-muted">Access</dt>
            <dd>{p.stepFree ? "Step-free" : b?.hasLift ? "Lift available" : "Stairs only"}</dd>
            {status && (
              <>
                <dt className="text-muted">You</dt>
                <dd>{status}</dd>
              </>
            )}
          </dl>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href={`/map?to=${p.id}`}
              className="inline-flex min-h-11 items-center rounded-control bg-blue px-4 font-condensed text-[16px] font-semibold tracking-[0.05em] text-on-blue uppercase no-underline"
            >
              Show on map
            </Link>
            <Link
              href={`/projects/${p.n}`}
              className="inline-flex min-h-11 items-center rounded-control border border-line px-4 font-condensed text-[16px] font-semibold tracking-[0.05em] text-ink uppercase no-underline"
            >
              Poster and more
            </Link>
          </div>
        </div>
      </div>
    </li>
  );
}

/**
 * The projects to show: any that carry one of the chosen disciplines (all, if none is chosen) and match
 * the find box. Those matching more chosen disciplines come first, then by project number. Each keeps
 * one "home" discipline for its colour: its first.
 */
function filterProjects(projects: Project[], clusters: Cluster[], chosen: Set<ClusterId>, query: string) {
  const q = query.trim().toLowerCase();
  const byId = new Map(clusters.map((k) => [k.id, k]));
  return projects
    .map((p) => {
      const hits = p.clusters.filter((k) => chosen.has(k)).length;
      const words = [
        p.title,
        p.fullTitle,
        p.oneLiner,
        String(p.n),
        // The wall title and the facilitators, so "Residue" or an artist's name finds the project too.
        p.brief?.exhibitTitle ?? "",
        ...(p.brief?.facilitators.map((f) => f.name) ?? []),
        ...p.clusters.flatMap((k) => [byId.get(k)?.name ?? "", byId.get(k)?.official ?? ""]),
      ]
        .join(" ")
        .toLowerCase();
      // Always the first discipline, so a project keeps one colour here, on its page and on the map.
      const home = byId.get(p.clusters[0]) ?? clusters[0];
      return { project: p, home, hits, words };
    })
    .filter((x) => (chosen.size === 0 || x.hits > 0) && (!q || q.split(/\s+/).every((w) => x.words.includes(w))))
    .sort((a, b) => b.hits - a.hits || a.project.n - b.project.n);
}

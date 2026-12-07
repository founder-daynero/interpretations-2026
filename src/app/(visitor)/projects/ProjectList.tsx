"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CLUSTER_ICONS, inkOn } from "@/components/OnboardingParts";
import { floorName } from "@/lib/domain/campus";
import type { Cluster, ClusterId, Project } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useVisitor } from "@/lib/visitor/hooks";

/**
 * Every project as a tile, grouped under the same interests the visitor sorted at the start. Interests
 * they picked come first. Each project sits under one interest only (one they picked if it has one,
 * otherwise whichever of its interests is shortest so far), so the page lists 35 tiles, not 100.
 * Tapping a tile opens its details in place; the full page is one more tap for sharing and badges.
 */
export function ProjectList() {
  const c = useCatalog();
  const s = useVisitor();
  const [open, setOpen] = useState<string | null>(null);

  const picked = useMemo(
    () =>
      new Set(
        Object.entries(s.prefs)
          .filter(([, v]) => v === "like" || v === "love")
          .map(([k]) => k as ClusterId),
      ),
    [s.prefs],
  );
  const groups = useMemo(() => groupByInterest(c.projects, c.clusters, picked), [c.projects, c.clusters, picked]);

  // Escape closes an open tile.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div>
      <h1 className="text-[clamp(42px,7vw,68px)]">All {c.projects.length} projects</h1>
      <p className="mt-2 max-w-[52ch] text-muted">
        Sorted by the interests you picked at the start{picked.size ? ", yours first" : ""}. Tap a project to read about
        it.
      </p>
      <nav
        aria-label="Jump to an interest"
        className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {groups.map(({ cluster: k, projects }) => (
          <a
            key={k.id}
            href={`#interest-${k.id}`}
            className="flex min-h-10 flex-none items-center gap-2 rounded-control border border-line px-2.5 text-[14px] font-semibold whitespace-nowrap text-ink no-underline"
          >
            <i aria-hidden className="inline-block size-3 flex-none rounded-full" style={{ background: k.color }} />
            {k.name}
            <span className="text-muted">{projects.length}</span>
          </a>
        ))}
      </nav>

      {groups.map(({ cluster: k, projects }) => (
        <section
          key={k.id}
          id={`interest-${k.id}`}
          aria-labelledby={`interest-${k.id}-title`}
          className="mt-8 scroll-mt-[calc(var(--header-h)+12px)]"
        >
          <header className="flex items-stretch overflow-hidden rounded-card border border-line">
            <span
              aria-hidden
              className="grid w-14 flex-none place-items-center"
              style={{ background: k.color, color: inkOn(k.color) }}
            >
              <svg
                viewBox="0 0 32 32"
                className="size-7"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.7}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {CLUSTER_ICONS[k.id]}
              </svg>
            </span>
            <span className="min-w-0 flex-1 px-3.5 py-2.5">
              <span className="eyebrow block text-[11px] text-muted">
                {picked.has(k.id) ? "Your interest" : "Interest"} · {projects.length} project
                {projects.length === 1 ? "" : "s"}
              </span>
              <h2 id={`interest-${k.id}-title`} className="text-[28px]">
                {k.name}
              </h2>
              <p className="text-[14px] text-muted">{k.blurb}</p>
            </span>
          </header>
          <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {projects.map((p) => (
              <ProjectTile
                key={p.id}
                project={p}
                home={k}
                open={open === p.id}
                onToggle={() => setOpen((o) => (o === p.id ? null : p.id))}
                status={s.collected.includes(p.id) ? "Collected" : s.picks.includes(p.id) ? "In your plan" : undefined}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function ProjectTile({
  project: p,
  home,
  open,
  onToggle,
  status,
}: {
  project: Project;
  home: Cluster;
  open: boolean;
  onToggle: () => void;
  status?: string;
}) {
  const c = useCatalog();
  const b = c.buildings.find((x) => x.id === p.buildingId);
  const others = p.clusters.filter((k) => k !== home.id).map((k) => c.clusters.find((x) => x.id === k)!);
  const panel = `project-${p.id}-more`;
  return (
    <li className={open ? "col-span-full" : ""}>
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
              {status ? ` · ${status}` : ""}
            </span>
            {others.length > 0 && (
              <span className="mt-1.5 flex gap-1" aria-label={`Also: ${others.map((k) => k.name).join(", ")}`}>
                {others.map((k) => (
                  <i key={k.id} className="inline-block size-2.5 rounded-full" style={{ background: k.color }} />
                ))}
              </span>
            )}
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
                  <i className="inline-block size-2.5 rounded-full" style={{ background: k.color }} />
                  {k.name}
                </span>
              );
            })}
          </p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
            <dt className="text-muted">Where</dt>
            <dd>
              {c.buildingName(p.buildingId)}
              {p.roomConfirmed ? `, room ${p.room}` : " (room to be confirmed)"}, {floorName(p.floor)}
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
              Badge and poster
            </Link>
          </div>
        </div>
      </div>
    </li>
  );
}

/** One interest per project: one the visitor picked if any, else the least-filled of its own interests. */
function groupByInterest(projects: Project[], clusters: Cluster[], picked: Set<ClusterId>) {
  const buckets = new Map<ClusterId, Project[]>(clusters.map((k) => [k.id, []]));
  for (const p of [...projects].sort((a, b) => a.n - b.n)) {
    const mine = p.clusters.filter((k) => picked.has(k));
    const pool = mine.length ? mine : p.clusters;
    const home = pool.reduce((best, k) =>
      (buckets.get(k)?.length ?? 0) < (buckets.get(best)?.length ?? 0) ? k : best,
    );
    buckets.get(home)?.push(p);
  }
  const ordered = [...clusters.filter((k) => picked.has(k.id)), ...clusters.filter((k) => !picked.has(k.id))];
  return ordered.map((k) => ({ cluster: k, projects: buckets.get(k.id) ?? [] })).filter((g) => g.projects.length);
}

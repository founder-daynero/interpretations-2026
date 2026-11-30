"use client";
import Link from "next/link";
import { useState } from "react";
import { Mascot } from "@/components/Mascot";
import type { ClusterId } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useVisitor } from "@/lib/visitor/hooks";

/** Every project, filterable by cluster. Also the list fallback for visitors who can't use the map. */
export function ProjectList() {
  const c = useCatalog();
  const s = useVisitor();
  const [filter, setFilter] = useState<ClusterId | "all">("all");
  const list = c.projects.filter((p) => filter === "all" || p.clusters.includes(filter));
  return (
    <div>
      <h1 className="text-[clamp(42px,7vw,68px)]">All {c.projects.length} projects</h1>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by topic">
        {[{ id: "all" as const, name: "Everything" }, ...c.clusters].map((k) => (
          <button
            key={k.id}
            aria-pressed={filter === k.id}
            onClick={() => setFilter(k.id)}
            className={`min-h-10 rounded-control border-2 font-condensed uppercase tracking-[0.05em] border-blue px-3.5 text-sm font-semibold ${filter === k.id ? "bg-blue text-on-blue" : "text-blue"}`}
          >
            {k.name}
          </button>
        ))}
      </div>
      <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
        {list.map((p) => (
          <li key={p.id}>
            <Link href={`/projects/${p.n}`} className="flex gap-3 rounded-card bg-panel p-3 text-ink no-underline">
              <Mascot project={p} size={64} />
              <span>
                <b className="block leading-tight">
                  {p.n}. {p.title}
                </b>
                <span className="text-sm text-muted">
                  {c.buildingName(p.buildingId)}
                  {p.roomConfirmed ? `, ${p.room}` : ""}
                  {s.collected.includes(p.id) ? " · collected" : s.picks.includes(p.id) ? " · in your journey" : ""}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

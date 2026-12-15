"use client";
import { type ReactNode, useMemo, useState } from "react";
import { Footer, Label, inkOn, primaryBtn } from "@/components/OnboardingParts";
import type { ClusterId, Preferences } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { ClusterIcon } from "./ClusterIcon";

/**
 * The seven Interim clusters ("Choose Your Journey"), each with its icon, how many projects carry it and
 * every one of their names, so a visitor can design a journey from the strands before tapping. A live
 * line under the cards says how many projects the picks cover. Picking nothing is allowed: the route is
 * then a mix.
 */
export function InterestPicker({
  initial,
  onDone,
  title = "What do you want to see?",
  intro = "Pick one or more strands. We’ll route you through their projects.",
  cta = "Show my route",
  mixCta = "Show me a mix",
  before,
}: {
  initial?: Preferences;
  onDone: (prefs: Preferences) => void;
  title?: string;
  intro?: string;
  cta?: string;
  /** The button's words when nothing is picked. */
  mixCta?: string;
  /** Shown above the clusters, such as how long the visitor has. */
  before?: ReactNode;
}) {
  const c = useCatalog();
  const [picked, setPicked] = useState<Set<ClusterId>>(
    () =>
      new Set(
        Object.entries(initial ?? {})
          .filter(([, v]) => v === "like" || v === "love")
          .map(([k]) => k as ClusterId),
      ),
  );
  const members = useMemo(() => {
    const m = new Map<ClusterId, string[]>();
    for (const p of c.projects) for (const k of p.clusters) m.set(k, [...(m.get(k) ?? []), p.title]);
    return m;
  }, [c.projects]);
  const covered = useMemo(
    () => c.projects.filter((p) => p.clusters.some((k) => picked.has(k))).length,
    [c.projects, picked],
  );
  const toggle = (id: ClusterId) =>
    setPicked((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const done = () => onDone(Object.fromEntries([...picked].map((id) => [id, "like"])) as Preferences);

  return (
    <div className="flex flex-col">
      {before}
      <Label title={title} hint={intro} />
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" aria-label="Clusters">
        {c.clusters
          .filter((t) => members.has(t.id))
          .map((t) => {
            const on = picked.has(t.id);
            const names = members.get(t.id) ?? [];
            return (
              <li key={t.id} className="min-w-0">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(t.id)}
                  title={t.official}
                  // Picked, the card fills with the cluster's colour: the same colour its projects carry on
                  // the project list and the map.
                  style={on ? { background: t.color, color: inkOn(t.color) } : undefined}
                  className={`flex h-full min-h-11 w-full flex-col items-start rounded-card border px-3.5 py-2 text-left transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[.97] ${
                    on ? "border-fixed-ink" : "border-line bg-bg text-ink hover:border-ink"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <ClusterIcon id={t.id} className={`size-7 ${on ? "ring-1 ring-current" : ""}`} />
                    <span className="text-[16px] leading-tight font-semibold">{t.name}</span>
                    <span className={`text-[12px] ${on ? "opacity-75" : "text-muted"}`}>{names.length}</span>
                  </span>
                  {/* Every project in the strand, so the journey can be planned from here. */}
                  <span className={`mt-1 block pl-9 text-[12px] leading-[1.45] ${on ? "opacity-80" : "text-muted"}`}>
                    {names.join(" · ")}
                  </span>
                </button>
              </li>
            );
          })}
      </ul>
      <Footer
        status={
          picked.size
            ? `${covered} of ${c.projects.length} projects match`
            : "Nothing picked? You’ll get a mix across every strand."
        }
      >
        <button
          type="button"
          onClick={done}
          className={`${primaryBtn} px-4 whitespace-nowrap`}
          data-testid="show-route"
        >
          {picked.size ? cta : mixCta}
        </button>
      </Footer>
    </div>
  );
}

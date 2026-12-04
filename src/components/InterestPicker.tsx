"use client";
import { useState } from "react";
import {
  CLUSTER_ICONS,
  Check,
  Footer,
  Label,
  cardClass,
  inkOn,
  primaryBtn,
  textBtn,
} from "@/components/OnboardingParts";
import type { ClusterId, Preferences } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";

/**
 * Every interest as a card: a coloured strip with the cluster's icon, then its name. Tap the ones you
 * like and they turn yellow. Untouched interests stay neutral, so the journey can still add a
 * discovery pick from them.
 */
export function InterestPicker({
  initial,
  onDone,
  title = "What draws you in?",
  intro = "Pick a few. You can change them later.",
  cta = "Continue",
  surprise = "I’m open to anything",
}: {
  initial?: Preferences;
  onDone: (prefs: Preferences) => void;
  title?: string;
  intro?: string;
  cta?: string;
  surprise?: string;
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
  const toggle = (id: ClusterId) =>
    setPicked((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const build = () => onDone(Object.fromEntries([...picked].map((id) => [id, "like"])) as Preferences);

  return (
    <div className="flex flex-col">
      <Label title={title} hint={intro} />
      <ul className="grid grid-cols-1 gap-[9px] sm:grid-cols-2">
        {c.clusters.map((t) => {
          const on = picked.has(t.id);
          return (
            <li key={t.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(t.id)}
                className={`${cardClass(on)} h-full min-h-[82px] items-stretch overflow-hidden`}
              >
                <span
                  aria-hidden
                  className="grid w-[64px] flex-none place-items-center border-r border-line"
                  style={{ background: t.color, color: inkOn(t.color) }}
                >
                  <svg
                    viewBox="0 0 32 32"
                    className="size-8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.7}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {CLUSTER_ICONS[t.id]}
                  </svg>
                </span>
                <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-3.5 pr-2 pl-4">
                  <span
                    aria-hidden
                    className={`text-[10px] font-bold tracking-[0.1em] uppercase ${on ? "text-fixed-ink/70" : "text-muted"}`}
                  >
                    Interest{on ? " · Picked" : ""}
                  </span>
                  <span className="font-display text-[24px] leading-none">{t.name}</span>
                </span>
                <span className="p-3">
                  <Check on={on} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <Footer
        status={picked.size ? `${picked.size} interest${picked.size === 1 ? "" : "s"} picked` : "Your day. Your way."}
      >
        {!picked.size && (
          <button type="button" className={`${textBtn} self-center`} onClick={() => onDone({})}>
            {surprise}
          </button>
        )}
        <button type="button" disabled={!picked.size} onClick={build} className={primaryBtn}>
          {cta}
        </button>
      </Footer>
    </div>
  );
}

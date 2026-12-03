"use client";
import { useState } from "react";
import { hash, rng } from "@/lib/domain/random";
import type { ClusterId, Preferences } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";

/** The brand's vector-line pattern, turned a different way for each tile. */
function TileArt({ id }: { id: string }) {
  const turn = Math.round(rng(hash(id))() * 360);
  return (
    <div
      aria-hidden
      className="absolute inset-[-60%] text-fixed-ink opacity-30"
      style={{ transform: `rotate(${turn}deg)` }}
    >
      <div className="brand-lines size-full" />
    </div>
  );
}

/**
 * Every interest on one page. Tap the ones you like and they light up, then build the journey.
 * Untouched interests stay neutral, so the journey can still add a discovery pick from them.
 */
export function InterestPicker({
  initial,
  onDone,
  title = "What are you into?",
  intro = "Tap everything that sounds good. Pick as many as you like.",
  cta = "Build my journey",
  surprise = "Surprise me",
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
    <div className="flex flex-col gap-4 pb-28">
      <h2 className="text-[clamp(36px,7vw,56px)]">{title}</h2>
      <p className="max-w-[52ch] text-white/80">{intro}</p>
      <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3.5">
        {c.clusters.map((t) => {
          const on = picked.has(t.id);
          const count = c.projects.filter((p) => p.clusters.includes(t.id)).length;
          return (
            <li key={t.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(t.id)}
                className={`relative flex h-full w-full flex-col overflow-hidden rounded-card border-[3px] text-left text-fixed-ink transition-[transform,box-shadow] duration-150 ${
                  on
                    ? "-translate-y-0.5 border-yellow bg-yellow shadow-[5px_5px_0_#fff]"
                    : "border-transparent bg-white"
                }`}
              >
                <span
                  className="relative flex h-[68px] items-end overflow-hidden p-2.5 md:h-24"
                  style={{ background: t.color }}
                >
                  <TileArt id={t.id} />
                  <span
                    aria-hidden
                    className={`absolute top-2 right-2 grid size-7 place-items-center rounded-full border-2 border-fixed-ink ${on ? "bg-fixed-ink text-yellow" : "bg-white/85 text-transparent"}`}
                  >
                    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={3.5}>
                      <path d="m5 12 5 5 9-10" />
                    </svg>
                  </span>
                </span>
                <span className="flex flex-1 flex-col gap-1 p-2.5 md:p-3.5">
                  <span className="font-display text-[22px] leading-none md:text-[28px]">{t.name}</span>
                  <span className="line-clamp-2 text-[13px] leading-snug text-fixed-muted md:text-sm">{t.blurb}</span>
                  <span className="mt-auto pt-1 font-condensed text-[13px] font-semibold tracking-[0.05em] uppercase">
                    {count} projects
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="fixed inset-x-0 bottom-0 z-10 border-t-2 border-yellow bg-fixed-ink px-[max(4vw,16px)] pt-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))]">
        <div className="mx-auto flex max-w-[980px] items-center gap-3">
          <span
            className="mr-auto font-condensed text-lg font-semibold whitespace-nowrap text-yellow uppercase"
            aria-live="polite"
          >
            {picked.size ? `${picked.size} picked` : "None picked yet"}
          </span>
          {!picked.size && (
            <button
              type="button"
              className="min-h-11 px-2 font-condensed text-[15px] font-semibold tracking-[0.05em] text-white uppercase underline"
              onClick={() => onDone({})}
            >
              {surprise}
            </button>
          )}
          <button
            type="button"
            disabled={!picked.size}
            onClick={build}
            className="min-h-12 rounded-control border-2 border-yellow bg-yellow px-5 font-condensed text-[17px] font-semibold tracking-[0.05em] text-fixed-ink uppercase disabled:opacity-40"
          >
            {cta}
          </button>
        </div>
      </div>
    </div>
  );
}

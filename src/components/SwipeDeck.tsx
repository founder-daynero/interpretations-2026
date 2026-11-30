"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { hash, rng } from "@/lib/domain/random";
import type { Cluster, Preference, Preferences } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";

/** The brand's vector-line pattern, turned a different way for each card. */
function CardArt({ id }: { id: string }) {
  const r = rng(hash(id));
  const turn = Math.round(r() * 360);
  return (
    <div
      aria-hidden
      className="absolute inset-[-40%] text-fixed-ink opacity-35"
      style={{ transform: `rotate(${turn}deg)` }}
    >
      <div className="brand-lines size-full" />
    </div>
  );
}

const THRESHOLD = 90;

/** Tinder-style interest cards. Works with touch, mouse (drag), buttons and arrow keys. */
export function SwipeDeck({ onDone }: { onDone: (prefs: Preferences) => void }) {
  const c = useCatalog();
  const deck: Cluster[] = c.clusters;
  const [i, setI] = useState(0);
  const [prefs, setPrefs] = useState<Preferences>({});
  const [dx, setDx] = useState(0);
  const [leaving, setLeaving] = useState<Preference | null>(null);
  const start = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const decide = useCallback(
    (v: Preference) => {
      if (i >= deck.length || leaving) return;
      setLeaving(v);
      const next = { ...prefs, [deck[i].id]: v };
      setPrefs(next);
      setTimeout(() => {
        setLeaving(null);
        setDx(0);
        setI((k) => k + 1);
        if (i + 1 >= deck.length) onDone(next);
      }, 200);
    },
    [deck, i, leaving, onDone, prefs],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") decide("skip");
      else if (e.key === "ArrowRight") decide("like");
      else if (e.key === "ArrowUp") decide("love");
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [decide]);

  const likes = Object.values(prefs).filter((v) => v !== "skip").length;
  const visible = deck.slice(i, i + 3);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[clamp(36px,7vw,56px)]">What are you into?</h2>
        <span
          className="font-condensed text-lg font-semibold whitespace-nowrap text-yellow uppercase"
          aria-live="polite"
        >
          {Math.min(i + 1, deck.length)} of {deck.length}
        </span>
      </div>
      <p className="max-w-[52ch]">
        Swipe right to like, left to skip, or tap the heart for a favourite. Arrow keys work too.
      </p>
      <div className="relative mx-auto h-[420px] w-full max-w-[360px]">
        {visible
          .map((t, k) => {
            const n = c.projects.filter((p) => p.clusters.includes(t.id));
            const top = k === 0;
            const offset = top ? (leaving ? (leaving === "skip" ? -480 : 480) : dx) : 0;
            const style = top
              ? {
                  transform: `translateX(${offset}px) rotate(${offset / 18}deg)`,
                  transition: dragging ? "none" : "transform .2s",
                }
              : { transform: `translateY(${k * 10}px) scale(${1 - k * 0.04})` };
            return (
              <div
                key={t.id}
                className="absolute inset-0 touch-none overflow-hidden rounded-card border-2 border-fixed-ink bg-white text-fixed-ink shadow-[8px_8px_0_#fbed21] select-none"
                style={{ ...style, zIndex: 10 - k }}
                aria-hidden={!top}
                onPointerDown={
                  top
                    ? (e) => {
                        start.current = e.clientX;
                        setDragging(true);
                        e.currentTarget.setPointerCapture(e.pointerId);
                      }
                    : undefined
                }
                onPointerMove={
                  top ? (e) => dragging && start.current !== null && setDx(e.clientX - start.current) : undefined
                }
                onPointerUp={
                  top
                    ? () => {
                        start.current = null;
                        setDragging(false);
                        if (dx > THRESHOLD) decide("like");
                        else if (dx < -THRESHOLD) decide("skip");
                        else setDx(0);
                      }
                    : undefined
                }
              >
                <div className="relative flex h-[58%] items-end overflow-hidden p-5" style={{ background: t.color }}>
                  <CardArt id={t.id} />
                  <h3 className="relative bg-white px-2 py-0.5 font-display text-[34px] leading-none text-fixed-ink">
                    {t.name}
                  </h3>
                </div>
                {top && (
                  <>
                    <span
                      className="absolute top-4 left-4 rounded-control border-[3px] bg-white px-3 py-1 font-display text-2xl text-fixed-ok"
                      style={{ opacity: Math.max(0, dx / 100) }}
                    >
                      Like
                    </span>
                    <span
                      className="absolute top-4 right-4 rounded-control border-[3px] bg-white px-3 py-1 font-display text-2xl text-fixed-danger"
                      style={{ opacity: Math.max(0, -dx / 100) }}
                    >
                      Skip
                    </span>
                  </>
                )}
                <div className="p-4 px-5">
                  <p>{t.blurb}</p>
                  <p className="mt-2 text-sm text-fixed-muted">
                    {t.official}: {n.length} projects, like{" "}
                    {n
                      .slice(0, 2)
                      .map((p) => p.title)
                      .join(" and ")}
                  </p>
                </div>
              </div>
            );
          })
          .reverse()}
      </div>
      <div className="flex justify-center gap-3.5">
        <DeckButton label="Skip" onClick={() => decide("skip")}>
          <path d="M6 6l12 12M18 6 6 18" />
        </DeckButton>
        <DeckButton label="Favourite" onClick={() => decide("love")} love>
          <path
            d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11Z"
            fill="currentColor"
            stroke="none"
          />
        </DeckButton>
        <DeckButton label="Like" onClick={() => decide("like")}>
          <path d="m5 12 5 5 9-10" />
        </DeckButton>
      </div>
      <div className="flex justify-center">
        <button
          className="min-h-11 rounded-control border-2 border-on-blue px-[18px] font-condensed text-[17px] font-semibold tracking-[0.05em] uppercase disabled:opacity-45"
          disabled={i < 5 && i < deck.length}
          onClick={() => onDone(prefs)}
        >
          {likes ? "Build my journey" : "Build my journey anyway"}
        </button>
      </div>
    </div>
  );
}

function DeckButton({
  label,
  onClick,
  love,
  children,
}: {
  label: string;
  onClick: () => void;
  love?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className={`grid size-16 place-items-center rounded-full border-2 ${love ? "border-yellow bg-yellow text-fixed-ink" : "border-white text-white"}`}
    >
      <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
        {children}
      </svg>
    </button>
  );
}

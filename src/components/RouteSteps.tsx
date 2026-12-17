"use client";
import { useEffect, useRef, useState } from "react";

export interface StepView {
  title: string;
  detail: string;
  /** The way to go, as on the map's own signs: "↑" straight on, "→" in, "←" out, "↓" down, or "pin" for the end. */
  icon: string;
}

interface Props {
  steps: StepView[];
  index: number;
  onIndex: (i: number) => void;
  /** "Lonely Hearts Club, IRL", the place the steps lead to. */
  to: string;
  minutes: number;
  /** The colour of the route on the map, so the card in hand and its drawn stretch read as one. */
  colour?: string;
  onStreetView?: () => void;
  /** On the last step, Next turns into "I'm here": it ticks the stop off and moves the route on. */
  onArrive?: () => void;
}

/** The direction sign on a card: the same navy disc and yellow arrow as the signs drawn on the map. */
function Sign({ icon }: { icon: string }) {
  return (
    <span
      aria-hidden
      className="grid size-10 flex-none place-items-center rounded-full border-2 border-white bg-[#0f1238] text-[20px] leading-none font-bold text-[#fbed21] shadow-[0_2px_8px_#0005]"
    >
      {icon === "pin" ? (
        <svg viewBox="0 0 24 24" className="size-5" fill="currentColor">
          <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
        </svg>
      ) : (
        icon
      )}
    </span>
  );
}

/**
 * The route to the next stop as one card per step, swiped sideways with native scroll snapping.
 * Swiping to a card, or the arrows, moves the map to that step.
 */
export function RouteSteps({ steps, index, onIndex, to, minutes, colour = "#fbed21", onStreetView, onArrive }: Props) {
  const track = useRef<HTMLOListElement>(null);
  const settling = useRef(false);
  // Every new step buzzes once, so a glance at the phone isn't needed to notice it moved on.
  const indexRef = useRef(index);
  useEffect(() => {
    indexRef.current = index;
  }, [index]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    navigator.vibrate?.(35);
  }, [index]);
  // The card mostly in view is the current step.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    // Lands on the current step, not the first one.
    const cur = el.children[indexRef.current] as HTMLElement | undefined;
    settling.current = true;
    if (cur) el.scrollLeft = cur.offsetLeft;
    const t = setTimeout(() => (settling.current = false), 300);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting && !settling.current) onIndex(Number((e.target as HTMLElement).dataset.i));
      },
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll("li").forEach((li) => io.observe(li));
    return () => {
      clearTimeout(t);
      io.disconnect();
    };
  }, [steps, onIndex]);
  // Scroll to the step when it is picked some other way (the arrows).
  useEffect(() => {
    const li = track.current?.children[index] as HTMLElement | undefined;
    if (!li || !track.current) return;
    const left = li.offsetLeft;
    if (Math.abs(track.current.scrollLeft - left) < 4) return;
    settling.current = true;
    track.current.scrollTo({
      left,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
    const t = setTimeout(() => (settling.current = false), 450);
    return () => clearTimeout(t);
  }, [index]);
  // Fingers swipe the cards with native scrolling. A mouse or trackpad click-drag swipes them too: the
  // track follows the pointer, then lets go onto the next or previous card.
  const drag = useRef<{ x: number; left: number; id: number } | null>(null);
  const dragHandlers = {
    onPointerDown: (e: React.PointerEvent<HTMLOListElement>) => {
      if (e.pointerType === "touch" || !track.current) return;
      drag.current = { x: e.clientX, left: track.current.scrollLeft, id: e.pointerId };
      track.current.style.scrollSnapType = "none";
    },
    onPointerMove: (e: React.PointerEvent<HTMLOListElement>) => {
      const d = drag.current;
      if (!d || !track.current) return;
      if (Math.abs(e.clientX - d.x) > 3 && !track.current.hasPointerCapture(d.id))
        track.current.setPointerCapture(d.id);
      track.current.scrollLeft = d.left - (e.clientX - d.x);
    },
    onPointerUp: (e: React.PointerEvent<HTMLOListElement>) => {
      const d = drag.current;
      drag.current = null;
      if (!d || !track.current) return;
      track.current.style.scrollSnapType = "";
      const dx = e.clientX - d.x;
      const k = Math.abs(dx) > 40 ? Math.max(0, Math.min(steps.length - 1, index + (dx < 0 ? 1 : -1))) : index;
      const li = track.current.children[k] as HTMLElement | undefined;
      if (li)
        track.current.scrollTo({
          left: li.offsetLeft,
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        });
      if (k !== index) onIndex(k);
    },
    onPointerCancel: () => {
      drag.current = null;
      if (track.current) track.current.style.scrollSnapType = "";
    },
  };
  const last = index === steps.length - 1;
  // A cue that the cards swipe: a chip at the card's edge that nudges sideways, until the first swipe.
  const [initial] = useState(index);
  const [swiped, setSwiped] = useState(false);
  if (!swiped && index !== initial) setSwiped(true);
  const step = (k: number) => onIndex(Math.max(0, Math.min(steps.length - 1, k)));
  // Simple and tied to the map: a slim bar says where you are heading and how far along you are, and each card is
  // one direction sign (the arrow the map shows) with a line of words. The card in hand is edged in the route's own
  // colour, which is the colour of the stretch lit on the map.
  return (
    <section aria-label={`Steps to ${to}`} className="pointer-events-auto px-3" data-testid="route-steps">
      <div
        className="mb-1.5 flex items-center gap-2 rounded-full border-2 border-white bg-[#0f1238] px-3 py-1 text-white shadow-[0_6px_20px_#0003]"
        data-testid="step-destination"
      >
        <svg viewBox="0 0 24 24" className="size-4 flex-none text-[#fbed21]" fill="currentColor" aria-hidden>
          <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
        </svg>
        <b className="min-w-0 flex-1 truncate font-display text-[14px] leading-5 tracking-[0.02em] uppercase">{to}</b>
        <span className="flex-none text-[12px] font-semibold">
          {minutes} min · {index + 1} of {steps.length}
        </span>
      </div>
      <div className="relative">
        <ol
          ref={track}
          className="relative flex min-w-0 cursor-grab snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain select-none [scrollbar-width:none] focus-visible:outline-2 active:cursor-grabbing"
          tabIndex={0}
          aria-label="Steps, swipe or use the arrow keys"
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            // The arrows move one whole card; the browser's own nudge of the scroll would fight that.
            e.preventDefault();
            step(index + (e.key === "ArrowRight" ? 1 : -1));
          }}
          {...dragHandlers}
        >
          {steps.map((s, i) => (
            <li
              key={i}
              data-i={i}
              aria-current={i === index ? "step" : undefined}
              style={i === index ? { borderLeftColor: colour } : undefined}
              className={`flex w-[92%] flex-none snap-start items-center gap-2.5 rounded-card border-2 border-l-[6px] bg-bg px-2.5 py-2 shadow-[0_6px_20px_#0002] transition-colors duration-200 ${i === index ? "border-fixed-ink" : "border-line"}`}
            >
              <Sign icon={s.icon} />
              <span className="min-w-0 flex-1">
                <b className="block truncate font-condensed text-[17px] leading-tight font-bold">{s.title}</b>
                <span className="block truncate text-[12px] leading-snug text-muted">{s.detail}</span>
              </span>
              {i === index && (onStreetView || (last && onArrive)) && (
                <span className="ml-auto flex flex-none flex-col gap-1">
                  {onStreetView && (
                    <button
                      className="min-h-8 rounded-control bg-[#3bc0ce] px-2.5 text-[12px] font-semibold whitespace-nowrap text-fixed-ink"
                      onClick={onStreetView}
                    >
                      See this step
                    </button>
                  )}
                  {last && onArrive && (
                    <button
                      className="min-h-8 rounded-control bg-fixed-ink px-2.5 text-[12px] font-semibold whitespace-nowrap text-yellow"
                      onClick={onArrive}
                      data-testid="step-arrive"
                    >
                      I&apos;m here
                    </button>
                  )}
                </span>
              )}
            </li>
          ))}
        </ol>
        {!last && !swiped && (
          <span
            aria-hidden
            data-testid="swipe-cue"
            className="swipe-cue pointer-events-none absolute -top-3 right-3 z-10 flex items-center gap-0.5 rounded-full border-2 border-fixed-ink bg-yellow py-0.5 pr-1 pl-2 text-[11px] font-bold text-fixed-ink shadow-[1px_1px_0_#000]"
          >
            Swipe
            <svg
              viewBox="0 0 24 24"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m9 5 7 7-7 7" />
            </svg>
          </span>
        )}
      </div>
    </section>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";

export interface StepView {
  title: string;
  detail: string;
  /** "G", "2" or "↕" for a lift, shown as the step's badge. */
  badge: string;
}

interface Props {
  steps: StepView[];
  index: number;
  onIndex: (i: number) => void;
  /** "Lonely Hearts Club, IRL", the place the steps lead to. */
  to: string;
  minutes: number;
  onStreetView?: () => void;
  /** On the last step, Next turns into "I'm here": it ticks the stop off and moves the route on. */
  onArrive?: () => void;
}

function Progress({ n, index }: { n: number; index: number }) {
  return (
    <span className="flex flex-1 gap-1" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className={`h-1 flex-1 rounded-full ${i <= index ? "bg-fixed-ink" : "bg-fixed-ink/15"}`} />
      ))}
    </span>
  );
}

function Badge({ children, on }: { children: string; on?: boolean }) {
  return (
    <span
      className={`grid size-8 flex-none place-items-center rounded-control font-display text-lg ${on ? "bg-fixed-ink text-yellow" : "border border-line bg-bg text-ink"}`}
    >
      {children}
    </span>
  );
}

/**
 * The route to the next stop as one card per step, swiped sideways with native scroll snapping.
 * Swiping to a card, or the arrows, moves the map to that step.
 */
export function RouteSteps({ steps, index, onIndex, to, minutes, onStreetView, onArrive }: Props) {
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
  // TRIZ 1 (segmentation) and 7 (nesting): where you're going on the left, how to get there on the right,
  // both always in view, so no tap is spent opening the steps.
  return (
    <section aria-label={`Steps to ${to}`} className="pointer-events-auto flex gap-2 px-3" data-testid="route-steps">
      <div
        className="flex w-[26%] max-w-28 flex-none flex-col rounded-card border border-fixed-ink bg-yellow px-2 py-1.5 text-fixed-ink shadow-[0_6px_20px_#0003]"
        data-testid="step-destination"
      >
        <span className="text-[9px] font-semibold tracking-[0.08em] uppercase">To · {minutes} min</span>
        <b className="mt-0.5 line-clamp-2 font-condensed text-[14px] leading-[1.05]">{to}</b>
        <span className="mt-auto flex pt-1">
          <Progress n={steps.length} index={index} />
        </span>
      </div>
      <div className="relative flex min-w-0 flex-1">
        <ol
          ref={track}
          className="relative flex min-w-0 flex-1 cursor-grab snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain select-none [scrollbar-width:none] focus-visible:outline-2 active:cursor-grabbing"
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
              className={`flex w-[92%] flex-none snap-start flex-col rounded-card border bg-bg px-2.5 py-1.5 shadow-[0_6px_20px_#0002] transition-colors duration-200 ${i === index ? "border-fixed-ink" : "border-line"}`}
            >
              {/* One compact row: badge, the step, and its buttons on the right. */}
              <span className="flex items-center gap-2">
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <Badge on={i === index}>{s.badge}</Badge>
                  <span className="min-w-0 flex-1">
                    <span className="eyebrow block text-[9px] text-muted">
                      Step {i + 1} of {steps.length}
                    </span>
                    <b className="block truncate font-condensed text-[15px] leading-tight font-bold">{s.title}</b>
                    <span className="block truncate text-[12px] leading-snug text-muted">{s.detail}</span>
                  </span>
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
              </span>
            </li>
          ))}
        </ol>
        {!last && !swiped && (
          <span
            aria-hidden
            data-testid="swipe-cue"
            className="swipe-cue pointer-events-none absolute top-1/2 right-1 z-10 flex -translate-y-1/2 items-center gap-0.5 rounded-full border-2 border-fixed-ink bg-yellow py-0.5 pr-1 pl-2 text-[11px] font-bold text-fixed-ink shadow-[1px_1px_0_#000]"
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

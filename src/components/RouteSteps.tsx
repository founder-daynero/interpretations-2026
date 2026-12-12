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
  /** Told when the cards open or fold away, so the map can pick out the step being read. */
  onOpenChange?: (open: boolean) => void;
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
      className={`grid size-9 flex-none place-items-center rounded-control font-display text-xl ${on ? "bg-fixed-ink text-yellow" : "border border-line bg-bg text-ink"}`}
    >
      {children}
    </span>
  );
}

/**
 * The route to the next stop as one card per step, swiped sideways with native scroll snapping.
 * Swiping to a card, or the arrows, moves the map to that step.
 */
export function RouteSteps({ steps, index, onIndex, to, minutes, onStreetView, onOpenChange, onArrive }: Props) {
  const track = useRef<HTMLOListElement>(null);
  const settling = useRef(false);
  // Every new step buzzes once, so a glance at the phone isn't needed to notice it moved on.
  // TRIZ 7 (nested doll): one line while you walk, the full card one tap away, so the map stays visible.
  const [open, setOpen] = useState(false);
  const told = useRef(onOpenChange);
  useEffect(() => {
    told.current = onOpenChange;
  });
  useEffect(() => told.current?.(open), [open]);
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
    // Opening the card lands on the current step, not the first one.
    const cur = el.children[indexRef.current] as HTMLElement | undefined;
    settling.current = true;
    if (cur) el.scrollLeft = cur.offsetLeft - 12;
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
  }, [steps, onIndex, open]);
  // Scroll to the step when it is picked some other way (the arrows).
  useEffect(() => {
    const li = track.current?.children[index] as HTMLElement | undefined;
    if (!li || !track.current) return;
    const left = li.offsetLeft - 12;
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
      if (Math.abs(e.clientX - d.x) > 3 && !track.current.hasPointerCapture(d.id)) track.current.setPointerCapture(d.id);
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
          left: li.offsetLeft - 12,
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        });
      if (k !== index) onIndex(k);
    },
    onPointerCancel: () => {
      drag.current = null;
      if (track.current) track.current.style.scrollSnapType = "";
    },
  };
  // The folded bar swipes too: left for the next step, right for the one before.
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const barSwipe = {
    onPointerDown: (e: React.PointerEvent) => {
      swipe.current = { x: e.clientX, y: e.clientY };
      swiped.current = false;
    },
    onPointerUp: (e: React.PointerEvent) => {
      const st = swipe.current;
      swipe.current = null;
      if (!st) return;
      const dx = e.clientX - st.x;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - st.y)) {
        swiped.current = true;
        onIndex(Math.max(0, Math.min(steps.length - 1, index + (dx < 0 ? 1 : -1))));
      }
    },
    // A swipe isn't also a tap that opens the cards.
    onClickCapture: (e: React.MouseEvent) => {
      if (swiped.current) {
        e.stopPropagation();
        swiped.current = false;
      }
    },
  };
  const cur = steps[index];
  const last = index === steps.length - 1;
  // Next never goes dead: at the door it becomes "I'm here".
  const forward = () => (last ? onArrive?.() : onIndex(index + 1));
  const forwardLabel = last && onArrive ? "I'm here" : "Next";
  if (!open)
    return (
      <section aria-label={`Steps to ${to}`} className="pointer-events-auto px-3" data-testid="route-steps">
        <div
          className="flex touch-pan-y items-center gap-1.5 rounded-card border border-fixed-ink bg-yellow p-1.5 pl-3 text-fixed-ink shadow-[0_6px_20px_#0003] select-none"
          {...barSwipe}
        >
          <button
            className="min-h-11 min-w-0 flex-1 text-left"
            aria-expanded={false}
            onClick={() => setOpen(true)}
            data-testid="step-bar"
          >
            <span className="block truncate text-[11px] font-semibold tracking-[0.08em] uppercase">
              Step {index + 1} of {steps.length} · {minutes} min to {to}
            </span>
            <b key={index} className="step-in block truncate font-condensed text-[17px] leading-tight">
              {cur?.title}
            </b>
          </button>
          <button
            className="min-h-11 flex-none rounded-control px-2 text-[13px] font-semibold underline"
            onClick={() => setOpen(true)}
          >
            All steps
          </button>
          <button
            className="min-h-11 flex-none rounded-control bg-fixed-ink px-4 text-[14px] font-semibold whitespace-nowrap text-yellow disabled:opacity-40"
            onClick={forward}
            disabled={last && !onArrive}
            data-testid="step-forward"
          >
            {forwardLabel}
          </button>
        </div>
      </section>
    );
  return (
    <section aria-label={`Steps to ${to}`} className="pointer-events-auto" data-testid="route-steps">
      <div className="mx-3 mb-1.5 flex items-center gap-2 rounded-full bg-yellow py-1 pr-1 pl-3 text-[12px] font-semibold text-fixed-ink shadow-sm">
        <span className="truncate">
          To {to} · {minutes} min
        </span>
        <Progress n={steps.length} index={index} />
        <button
          className="min-h-8 flex-none rounded-full bg-fixed-ink px-3 text-yellow"
          aria-expanded
          onClick={() => setOpen(false)}
        >
          Hide
        </button>
      </div>
      <ol
        ref={track}
        className="flex cursor-grab snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-3 pb-1 select-none [scrollbar-width:none] active:cursor-grabbing"
        {...dragHandlers}
      >
        {steps.map((s, i) => (
          <li
            key={i}
            data-i={i}
            className={`flex w-[84%] flex-none snap-start items-start gap-3 rounded-card border bg-bg p-3.5 shadow-[0_6px_20px_#0002] transition-colors duration-200 ${i === index ? "border-fixed-ink" : "border-line"}`}
          >
            <Badge on={i === index}>{s.badge}</Badge>
            <span className="min-w-0 flex-1">
              <span className="eyebrow block text-[11px] text-muted">
                Step {i + 1} of {steps.length}
              </span>
              <b className="block font-condensed text-[20px] leading-tight font-bold">{s.title}</b>
              <span className="block text-[14px] text-muted">{s.detail}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="flex gap-2 px-3 pt-1">
        <button
          className="min-h-11 rounded-control border border-line bg-bg px-3 text-[14px] font-semibold disabled:opacity-40"
          onClick={() => onIndex(index - 1)}
          disabled={index === 0}
        >
          Back
        </button>
        <button
          className={`min-h-11 rounded-control border px-3 text-[14px] font-semibold disabled:opacity-40 ${last && onArrive ? "border-fixed-ink bg-fixed-ink text-yellow" : "border-line bg-bg"}`}
          onClick={forward}
          disabled={last && !onArrive}
        >
          {forwardLabel}
        </button>
        {onStreetView && (
          <button
            className="ml-auto min-h-11 rounded-control bg-[#3bc0ce] px-3.5 text-[14px] font-semibold text-fixed-ink"
            onClick={onStreetView}
          >
            See this step
          </button>
        )}
      </div>
    </section>
  );
}

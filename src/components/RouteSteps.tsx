"use client";
import { useEffect, useRef } from "react";

export interface StepView {
  title: string;
  detail: string;
  /** "G", "2" or "↕" for a lift, shown as the step's badge. */
  badge: string;
}

export type StepsLook = "cards" | "list" | "banner";

interface Props {
  look: StepsLook;
  steps: StepView[];
  index: number;
  onIndex: (i: number) => void;
  /** "Lonely Hearts Club, IRL", the place the steps lead to. */
  to: string;
  minutes: number;
  onStreetView?: () => void;
}

/**
 * The route to the next stop as steps. Picking a step (swiping to its card, tapping it in the list,
 * or the arrows on the banner) moves the map to it.
 */
export function RouteSteps(props: Props) {
  if (props.look === "list") return <StepList {...props} />;
  if (props.look === "banner") return <StepBanner {...props} />;
  return <StepCards {...props} />;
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

/** A: one card per step, swiped sideways with native scroll snapping. */
function StepCards({ steps, index, onIndex, to, minutes, onStreetView }: Props) {
  const track = useRef<HTMLOListElement>(null);
  const settling = useRef(false);
  // The card mostly in view is the current step.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting && !settling.current) onIndex(Number((e.target as HTMLElement).dataset.i));
      },
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll("li").forEach((li) => io.observe(li));
    return () => io.disconnect();
  }, [steps, onIndex]);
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
  return (
    <section aria-label={`Steps to ${to}`} className="pointer-events-auto" data-testid="route-steps" data-look="cards">
      <div className="mx-3 mb-1.5 flex items-center gap-2 rounded-full bg-yellow px-3 py-1.5 text-[12px] font-semibold text-fixed-ink shadow-sm">
        <span className="truncate">
          To {to} · {minutes} min
        </span>
        <Progress n={steps.length} index={index} />
      </div>
      <ol
        ref={track}
        className="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-3 pb-1 [scrollbar-width:none]"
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
          aria-label="Previous step"
        >
          ←
        </button>
        <button
          className="min-h-11 rounded-control border border-line bg-bg px-3 text-[14px] font-semibold disabled:opacity-40"
          onClick={() => onIndex(index + 1)}
          disabled={index === steps.length - 1}
          aria-label="Next step"
        >
          →
        </button>
        {onStreetView && (
          <button
            className="ml-auto min-h-11 rounded-control bg-blue px-3.5 text-[14px] font-semibold text-on-blue"
            onClick={onStreetView}
          >
            See this step
          </button>
        )}
      </div>
    </section>
  );
}

/** B: a sheet listing every step, the current one highlighted. */
function StepList({ steps, index, onIndex, to, minutes, onStreetView }: Props) {
  return (
    <section
      aria-label={`Steps to ${to}`}
      className="pointer-events-auto mx-2 max-h-[46dvh] overflow-hidden rounded-t-[16px] border border-b-0 border-line bg-bg shadow-[0_-8px_30px_#0002]"
      data-testid="route-steps"
      data-look="list"
    >
      <span className="mx-auto mt-2 block h-1 w-10 rounded-full bg-line" aria-hidden />
      <header className="flex items-baseline gap-2 px-4 pt-1.5 pb-2">
        <h2 className="min-w-0 flex-1 truncate text-[26px]">To {to}</h2>
        <span className="flex-none text-sm text-muted">
          {steps.length} steps · {minutes} min
        </span>
      </header>
      <ol className="max-h-[calc(46dvh-64px)] overflow-y-auto overscroll-contain px-2 pb-2">
        {steps.map((s, i) => (
          <li key={i}>
            <button
              onClick={() => onIndex(i)}
              aria-current={i === index ? "step" : undefined}
              className={`flex w-full items-center gap-3 rounded-control p-2 text-left transition-colors duration-200 ${i === index ? "bg-yellow text-fixed-ink" : i < index ? "text-muted" : ""}`}
            >
              <Badge on={i === index}>{s.badge}</Badge>
              <span className="min-w-0 flex-1">
                <b className="block font-condensed text-[18px] leading-tight font-bold">{s.title}</b>
                <span className={`block text-[13px] ${i === index ? "text-fixed-muted" : "text-muted"}`}>
                  {s.detail}
                </span>
              </span>
              {i === index && onStreetView && (
                <span
                  role="link"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onStreetView();
                  }}
                  className="flex-none rounded-control bg-fixed-ink px-2.5 py-2 text-[13px] font-semibold text-yellow"
                >
                  See it
                </span>
              )}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** C: one big instruction at a time, like a satnav, with the steps paged by arrows. */
function StepBanner({ steps, index, onIndex, to, minutes, onStreetView }: Props) {
  const s = steps[index];
  return (
    <section
      aria-label={`Steps to ${to}`}
      className="pointer-events-auto mx-3 rounded-card border-2 border-fixed-ink bg-yellow p-3 text-fixed-ink shadow-[0_8px_30px_#0003]"
      data-testid="route-steps"
      data-look="banner"
    >
      <div className="flex items-center gap-2 text-[12px] font-semibold">
        <span className="eyebrow text-[11px]">
          {index + 1}/{steps.length}
        </span>
        <Progress n={steps.length} index={index} />
        <span className="flex-none">{minutes} min</span>
      </div>
      <div className="mt-2 flex items-center gap-3" aria-live="polite">
        <span className="grid size-14 flex-none place-items-center bg-fixed-ink font-display text-[34px] text-yellow">
          {s.badge}
        </span>
        <span className="min-w-0 flex-1">
          <b className="block font-display text-[30px] leading-[0.95]">{s.title}</b>
          <span className="mt-1 block text-[14px] text-fixed-muted">{s.detail}</span>
        </span>
      </div>
      <div className="mt-3 grid grid-cols-[auto_1fr_auto] gap-2">
        <button
          className="min-h-11 min-w-11 border-2 border-fixed-ink text-lg font-bold disabled:opacity-30"
          onClick={() => onIndex(index - 1)}
          disabled={index === 0}
          aria-label="Previous step"
        >
          ←
        </button>
        {onStreetView ? (
          <button className="min-h-11 bg-fixed-ink px-3 text-[14px] font-semibold text-yellow" onClick={onStreetView}>
            See this step in street view
          </button>
        ) : (
          <span />
        )}
        <button
          className="min-h-11 min-w-11 border-2 border-fixed-ink bg-fixed-ink text-lg font-bold text-yellow disabled:opacity-30"
          onClick={() => onIndex(index + 1)}
          disabled={index === steps.length - 1}
          aria-label="Next step"
        >
          →
        </button>
      </div>
    </section>
  );
}

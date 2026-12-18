"use client";
import { useLayoutEffect, useRef } from "react";

/**
 * The move from a strand's tilted label on the welcome into that show's screen. The show colour
 * comes out of the label at the label's own angle, covers the screen, then lifts off the new page.
 * Three versions to choose between (?t=wipe, grow or slices on /start); wipe is the default.
 */
export type StrandMove = {
  bg: string;
  /** The label's box on screen and its tilt in degrees. */
  rect: { x: number; y: number; w: number; h: number };
  angle: number;
  variant: "wipe" | "grow" | "slices";
};

const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";
/** How long the colour takes to cover the screen; the page changes under it at this point. */
export const COVER_MS = 640;
const LIFT_MS = 380;

export function StrandTransition({
  move,
  onCovered,
  onDone,
}: {
  move: StrandMove;
  onCovered: () => void;
  onDone: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  // Called once each, whatever the caller re-renders in between.
  const covered = useRef(onCovered);
  const done = useRef(onDone);

  useLayoutEffect(() => {
    const root = box.current;
    if (!root) return;
    const { rect, angle, variant } = move;
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const big = Math.hypot(innerWidth, innerHeight) * 2.2;
    const parts = [...root.children] as HTMLElement[];
    const runs: Animation[] = [];

    if (variant === "wipe") {
      // A band as tall as the label, at its angle, opening out until it covers everything.
      const band = parts[0];
      Object.assign(band.style, {
        left: `${cx - big / 2}px`,
        top: `${cy - big / 2}px`,
        width: `${big}px`,
        height: `${big}px`,
      });
      runs.push(
        band.animate(
          [
            { transform: `rotate(${angle}deg) scaleY(${rect.h / big})` },
            { transform: `rotate(${angle}deg) scaleY(1)` },
          ],
          { duration: COVER_MS, easing: EASE, fill: "forwards" },
        ),
      );
    } else if (variant === "grow") {
      // The label itself grows from where it sits, straightening as it fills the screen.
      const card = parts[0];
      runs.push(
        card.animate(
          [
            {
              left: `${rect.x}px`,
              top: `${rect.y}px`,
              width: `${rect.w}px`,
              height: `${rect.h}px`,
              transform: `rotate(${angle}deg)`,
              borderRadius: "2px",
            },
            {
              left: "0px",
              top: "0px",
              width: `${innerWidth}px`,
              height: `${innerHeight}px`,
              transform: "rotate(0deg)",
              borderRadius: "0px",
            },
          ],
          { duration: COVER_MS, easing: EASE, fill: "forwards" },
        ),
      );
    } else {
      // Strips at the label's angle slide in from alternate sides, one after another.
      const n = parts.length;
      const h = (innerHeight * 1.6) / n;
      parts.forEach((strip, i) => {
        Object.assign(strip.style, {
          left: `${-innerWidth}px`,
          top: `${-innerHeight * 0.3 + i * h}px`,
          width: `${innerWidth * 3}px`,
          height: `${h + 2}px`,
        });
        const from = i % 2 ? 1 : -1;
        runs.push(
          strip.animate(
            [
              { transform: `rotate(${angle}deg) translateX(${from * 110}%)` },
              { transform: `rotate(${angle}deg) translateX(0)` },
            ],
            { duration: COVER_MS - (n - 1) * 40, delay: i * 40, easing: EASE, fill: "forwards" },
          ),
        );
      });
    }

    const t1 = setTimeout(() => covered.current(), COVER_MS);
    const lift = root.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: LIFT_MS,
      delay: COVER_MS + 60,
      easing: "ease-out",
      fill: "forwards",
    });
    lift.onfinish = () => done.current();
    return () => {
      clearTimeout(t1);
      runs.forEach((a) => a.cancel());
      lift.cancel();
    };
  }, [move]);

  const pieces = move.variant === "slices" ? 6 : 1;
  return (
    <div ref={box} aria-hidden className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      {Array.from({ length: pieces }, (_, i) => (
        <div key={i} className="absolute origin-center" style={{ background: move.bg }} />
      ))}
    </div>
  );
}

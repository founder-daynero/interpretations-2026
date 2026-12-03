"use client";
import { useEffect, useRef } from "react";
import type { StreetSpot } from "@/components/streetview/StreetView";
import { floorName } from "@/lib/domain/campus";
import { currentPin, type Project, type RoomPin } from "@/lib/domain/types";

const room = (p: Project) => (p.room ? ` · ${p.room}` : "");

/**
 * The pin bar in street view: the rooms on this floor in order, the one being pinned, and "Pin and
 * next", which pins it and moves on to the next unpinned room. Undo stays up for a few seconds.
 */
export function FloorRun({
  at,
  place,
  rooms,
  current,
  onPick,
  onPin,
  undo,
  onUndo,
  busy,
  status,
}: {
  at: StreetSpot;
  place: string;
  rooms: Project[];
  current: Project;
  onPick: (p: Project) => void;
  onPin: (pin: RoomPin) => void;
  undo: string | null;
  onUndo: () => void;
  busy: boolean;
  status?: string;
}) {
  const chips = useRef<HTMLUListElement>(null);
  // Keep the room being pinned in view in the row of rooms.
  useEffect(() => {
    chips.current
      ?.querySelector('[aria-current="true"]')
      ?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [current.n]);
  const pinned = rooms.filter((p) => currentPin(p)).length;
  const next = rooms.find((p) => p.n !== current.n && !currentPin(p));
  const here = at.onFloor(current.buildingId, current.floor);
  const pin = () =>
    onPin({
      walk: at.stop.walk.id,
      t: at.stop.t,
      x: Math.round(at.stop.x * 100) / 100,
      z: Math.round(at.stop.z * 100) / 100,
      heading: Math.round(at.heading * 1000) / 1000,
      building: current.buildingId,
      floor: at.stop.floor,
    });
  return (
    <div
      className="flex flex-none flex-col gap-2 border-t-2 border-white bg-yellow p-2.5 text-fixed-ink"
      data-testid="sv-pin"
    >
      <div className="flex items-center gap-2 font-condensed text-[13px] font-bold tracking-[0.06em] uppercase">
        <span className="flex-none">
          {place}, {floorName(current.floor).toLowerCase()} · {pinned} of {rooms.length} pinned
        </span>
        <span className="h-1.5 flex-1 bg-fixed-ink/15" aria-hidden>
          <i className="block h-full bg-fixed-ink" style={{ width: `${(pinned / rooms.length) * 100}%` }} />
        </span>
      </div>
      <ul ref={chips} className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]" aria-label="Rooms on this floor">
        {rooms.map((p) => {
          const on = p.n === current.n;
          const done = Boolean(currentPin(p));
          return (
            <li key={p.n} className="flex-none">
              <button
                onClick={() => onPick(p)}
                aria-current={on ? "true" : undefined}
                className={`min-h-9 border-2 px-2.5 text-[13px] font-semibold whitespace-nowrap ${on ? "border-fixed-ink bg-fixed-ink text-yellow" : done ? "border-fixed-ink/30 text-fixed-ink/60" : "border-fixed-ink"}`}
              >
                {done && !on ? "✓ " : ""}
                {p.n}. {p.title.length > 18 ? `${p.title.slice(0, 17)}…` : p.title}
                {room(p)}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-[13px] leading-snug" aria-live="polite">
          {status ??
            (here
              ? `Face ${current.room ? `${current.room}'s` : "its"} door and pin.${next ? " The next room comes up by itself." : ""}`
              : `Go to ${place}, ${floorName(current.floor).toLowerCase()}, with the arrows or the floor buttons.`)}
        </p>
        {undo && (
          <button
            onClick={onUndo}
            disabled={busy}
            className="min-h-11 flex-none px-2 text-[14px] font-semibold underline"
          >
            Undo
          </button>
        )}
        <button
          onClick={pin}
          disabled={!at.ready || !here || busy}
          className="min-h-11 flex-none border-2 border-fixed-ink bg-fixed-ink px-4 font-condensed text-[15px] font-semibold tracking-[0.04em] text-yellow uppercase disabled:opacity-40"
        >
          {busy ? "Saving…" : next ? "Pin and next" : "Pin"}
        </button>
      </div>
    </div>
  );
}

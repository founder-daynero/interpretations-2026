import type { ClusterId } from "@/lib/domain/types";
import { clusterColour, inkOn } from "@/lib/theme";

/** A line icon for each journey, drawn on a 24 px grid, so a cluster reads at a glance as well as by colour. */
const ICONS: Record<ClusterId, string> = {
  // A leaf.
  climate: "M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l8-8",
  // A mask.
  perf: "M5 5h14v6a7 7 0 0 1-14 0zM9 9.5h.01M15 9.5h.01M9 13.5c1.6 1.4 4.4 1.4 6 0",
  // A thumbprint: who you are, carried with you.
  memory:
    "M7 19c1-2 1.5-4.5 1.5-7a3.5 3.5 0 0 1 7 0c0 3-.5 5.5-1.5 8M11 20c.8-2.4 1.2-5 1.2-8M4.5 15c.3-1 .5-2 .5-3a7 7 0 0 1 14 0c0 2.5-.3 5-1 7",
  // A sound wave.
  sound: "M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4",
  // A photo cut in two, shifted.
  image: "M4 5h9v14H4zM11 7h9v14h-9M4 15l3-3 3 3M15 11h.01",
  // A map pin over a street grid.
  place: "M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10zM12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  // A planet with a ring.
  speculative: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM3 15c1.5 2 6.5 1.5 11-1s7.5-6 6-8c-.8-1-2.5-1.3-4.6-.9",
};

/** The icon on its own, in the current text colour. */
export function ClusterGlyph({ id, className = "size-4" }: { id: ClusterId; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`flex-none ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={ICONS[id] ?? ""} />
    </svg>
  );
}

/** The icon in a dot of the cluster's colour: the discipline's mark wherever a project or chip shows it. */
export function ClusterIcon({ id, className = "size-6" }: { id: ClusterId; className?: string }) {
  const bg = clusterColour(id);
  return (
    <span
      aria-hidden
      className={`grid flex-none place-items-center rounded-full shadow-[inset_0_0_0_1px_rgba(128,128,128,.6)] ${className}`}
      style={{ background: bg, color: inkOn(bg) }}
    >
      <ClusterGlyph id={id} className="size-[62%]" />
    </span>
  );
}

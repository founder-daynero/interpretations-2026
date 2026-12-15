import type { ClusterId } from "@/lib/domain/types";
import { clusterColour, inkOn } from "@/lib/theme";

/** A line icon for each Interim cluster, drawn on a 24 px grid, so a cluster reads at a glance as well as by colour. */
const ICONS: Record<ClusterId, string> = {
  // A leaf.
  climate: "M5 19c0-8 5-14 15-15-1 10-7 15-15 15ZM5 19l8-8",
  // A theatre mask.
  perf: "M5 5h14v6a7 7 0 0 1-14 0zM9 9.5h.01M15 9.5h.01M9 13.5c1.6 1.4 4.4 1.4 6 0",
  // A locket on a chain.
  memory: "M9 3l3 4 3-4M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM12 13v3l2 1",
  // A sound wave.
  sound: "M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4",
  // A picture with a mountain and sun, slightly askew.
  image: "M4 6.5 18.5 4 20 17.5 5.5 20zM6.5 17l4.5-5 3 3 2-2 2.5 3M15 9.5h.01",
  // A map pin.
  place: "M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11ZM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  // A ringed planet.
  spec: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM3.5 15.5c-1-1.8 3-4.6 8.5-6.3s10.2-1.8 8.5.2c-1 1.3-3.8 2.9-7.6 4.2",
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

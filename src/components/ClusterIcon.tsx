import type { ClusterId } from "@/lib/domain/types";
import { clusterColour, inkOn } from "@/lib/theme";

/** A line icon for each discipline, drawn on a 24 px grid, so a cluster reads at a glance as well as by colour. */
const ICONS: Record<ClusterId, string> = {
  // A finger tapping.
  interaction:
    "M9 11V5a1.5 1.5 0 0 1 3 0v6m0-2a1.5 1.5 0 0 1 3 0v2m0-1a1.5 1.5 0 0 1 3 0v4a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-2.6-3.6a1.5 1.5 0 0 1 2.3-1.9L9 14.5",
  // A chip with pins.
  code: "M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4",
  // Two sparkles.
  ai: "M10 3l1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8zM18 14l.9 2.1L21 17l-2.1.9L18 20l-.9-2.1L15 17l2.1-.9z",
  // A sound wave.
  sound: "M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4",
  // A cube.
  fab: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5",
  // A pencil.
  print: "M4 20l4.5-1L19 8.5 15.5 5 5 15.5zM13.5 7l3.5 3.5",
  // A play button in a frame.
  film: "M4 5h16v14H4zM10 9l5 3-5 3z",
  // A letter A.
  graphic: "M5 20L12 4l7 16M8 14h8",
  // A floor plan with a doorway.
  space: "M4 4h16v16H4zM4 12h7M15 4v8M15 16v4",
  // A woven swatch.
  material: "M6 4h12v16H6zM6 8h12M6 12h12M6 16h12M10 4v16M14 4v16",
  // A mask.
  perf: "M5 5h14v6a7 7 0 0 1-14 0zM9 9.5h.01M15 9.5h.01M9 13.5c1.6 1.4 4.4 1.4 6 0",
  // A written page.
  writing: "M6 3h9l4 4v14H6zM15 3v4h4M9 11h7M9 14h7M9 17h4",
  // A magnifying glass.
  research: "M11 17a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM15.5 15.5 20 20",
  // An archive box.
  archive: "M3 5h18v4H3zM5 9v11h14V9M10 13h4",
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

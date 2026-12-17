import type { HelpColour } from "@/lib/visitor/sync";

/** The help code's colours: the visitor's phone and the crew's Help desk show the same card. */
export const HELP_COLOURS: Record<HelpColour, { bg: string; ink: string; name: string }> = {
  pink: { bg: "#E52E82", ink: "#FFFFFF", name: "Pink" },
  green: { bg: "#278D73", ink: "#FFFFFF", name: "Green" },
  purple: { bg: "#4B1BD1", ink: "#FFFFFF", name: "Purple" },
  yellow: { bg: "#FBED21", ink: "#000000", name: "Yellow" },
  blue: { bg: "#3BC0CE", ink: "#000000", name: "Blue" },
};

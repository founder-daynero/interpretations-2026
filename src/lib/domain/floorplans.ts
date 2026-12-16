/**
 * Floor plans of the RAQS and RAS blocks on the floors with Interim shows (1st, 4th and 5th), traced from the
 * organisers' floor sheets (16 December 2026; the top block on each sheet is RAQS, the bottom RAS) and redrawn
 * in the map's own style. Coordinates are the sheet's, in pixels at 110 dpi; only their proportions matter.
 * Traced by eye: good for finding a door, not for anything measured.
 *
 * Parts: "r" a room, "t" a terrace or open floor, "c" a core (stairs, lift, toilets), "v" a cut out to the
 * floor below. Each has a box [x0, y0, x1, y1], a label and the room number on the door.
 * Pins say which part each project is in; the map only shows one while the project is still on that floor.
 */
export type PartKind = "r" | "t" | "c" | "v";
export interface PlanPart {
  kind: PartKind;
  box: [number, number, number, number];
  label: string;
  number: string;
}
export interface FloorPlanData {
  box: [number, number, number, number];
  parts: PlanPart[];
  /** Project number and the spot it is drawn at, inside its room. */
  pins: [number, number, number][];
  /** Parts lit as in use beyond the ones holding a pin (Gone Wild's three rooms). */
  alsoInUse?: number[];
}

export const FLOOR_PLANS: Record<string, FloorPlanData> = {
  "RAQS-1": {
    box: [275, 97, 620, 550],
    parts: [
      { kind: "r", box: [275, 97, 400, 360], label: "", number: "" },
      { kind: "c", box: [400, 135, 445, 245], label: "Stairs", number: "" },
      { kind: "v", box: [400, 278, 445, 360], label: "", number: "" },
      { kind: "r", box: [485, 97, 610, 250], label: "", number: "" },
      { kind: "c", box: [495, 250, 620, 340], label: "WC", number: "" },
      { kind: "c", box: [480, 340, 620, 425], label: "Stairs and lift", number: "" },
      { kind: "t", box: [275, 360, 440, 440], label: "Cafe", number: "102" },
      { kind: "v", box: [275, 440, 395, 550], label: "", number: "" },
      { kind: "r", box: [445, 425, 610, 550], label: "", number: "101" },
    ],
    pins: [
      [10, 340, 400],
      [30, 528, 488],
    ],
  },
  "RAS-1": {
    box: [275, 610, 620, 1075],
    parts: [
      { kind: "r", box: [275, 610, 395, 738], label: "Computer lab", number: "104" },
      { kind: "r", box: [445, 610, 610, 738], label: "", number: "" },
      { kind: "c", box: [275, 738, 360, 842], label: "WC and stairs", number: "" },
      { kind: "v", box: [395, 785, 487, 905], label: "", number: "" },
      { kind: "c", box: [520, 740, 620, 815], label: "WC", number: "" },
      { kind: "c", box: [520, 815, 620, 945], label: "Stairs and lift", number: "" },
      { kind: "r", box: [275, 842, 360, 985], label: "", number: "" },
      { kind: "r", box: [275, 985, 360, 1075], label: "", number: "" },
      { kind: "r", box: [395, 945, 485, 1075], label: "", number: "" },
      { kind: "r", box: [485, 945, 620, 1075], label: "", number: "" },
    ],
    pins: [[27, 335, 660]],
  },
  "RAQS-4": {
    box: [300, 95, 655, 555],
    parts: [
      { kind: "r", box: [300, 95, 425, 235], label: "Faculty room", number: "403" },
      { kind: "c", box: [425, 95, 478, 245], label: "Stairs", number: "" },
      { kind: "r", box: [478, 95, 640, 235], label: "", number: "" },
      { kind: "v", box: [385, 275, 470, 360], label: "", number: "" },
      { kind: "c", box: [555, 255, 645, 340], label: "WC", number: "" },
      { kind: "c", box: [515, 340, 655, 425], label: "Stairs and lift", number: "" },
      { kind: "r", box: [300, 405, 425, 555], label: "Screening space", number: "402" },
      { kind: "c", box: [470, 465, 515, 555], label: "", number: "" },
      { kind: "r", box: [515, 425, 645, 555], label: "", number: "" },
    ],
    pins: [
      [5, 362, 150],
      [9, 362, 470],
    ],
  },
  "RAS-4": {
    box: [300, 615, 655, 1085],
    parts: [
      { kind: "t", box: [300, 615, 470, 790], label: "Terrace", number: "" },
      { kind: "r", box: [470, 615, 645, 745], label: "", number: "" },
      { kind: "c", box: [300, 740, 390, 850], label: "WC and stairs", number: "" },
      { kind: "v", box: [425, 790, 520, 915], label: "", number: "" },
      { kind: "c", box: [555, 740, 655, 810], label: "WC", number: "" },
      { kind: "c", box: [545, 825, 655, 955], label: "Stairs and lift", number: "" },
      { kind: "r", box: [300, 850, 385, 1000], label: "Faculty", number: "403" },
      { kind: "t", box: [300, 1000, 385, 1085], label: "Semi open", number: "" },
      { kind: "r", box: [385, 955, 515, 1085], label: "", number: "" },
      { kind: "r", box: [515, 955, 655, 1085], label: "Learning space", number: "401" },
    ],
    pins: [
      [17, 385, 690],
      [22, 342, 905],
      [7, 585, 1010],
    ],
  },
  "RAQS-5": {
    box: [270, 105, 585, 520],
    parts: [
      { kind: "t", box: [270, 105, 425, 385], label: "Open floor", number: "" },
      { kind: "c", box: [380, 145, 425, 240], label: "Stairs", number: "" },
      { kind: "r", box: [425, 105, 575, 250], label: "Screening room", number: "506" },
      { kind: "v", box: [348, 272, 425, 345], label: "", number: "" },
      { kind: "c", box: [495, 250, 585, 325], label: "WC", number: "" },
      { kind: "c", box: [460, 325, 575, 405], label: "Stairs and lift", number: "" },
      { kind: "r", box: [270, 385, 345, 440], label: "", number: "" },
      { kind: "r", box: [345, 385, 425, 440], label: "", number: "" },
      { kind: "r", box: [270, 440, 380, 520], label: "", number: "" },
      { kind: "r", box: [460, 405, 575, 520], label: "", number: "" },
    ],
    pins: [
      [33, 310, 300],
      [32, 500, 170],
    ],
  },
  "RAS-5": {
    box: [270, 570, 585, 995],
    parts: [
      { kind: "r", box: [425, 575, 500, 690], label: "", number: "504" },
      { kind: "r", box: [500, 575, 575, 690], label: "", number: "" },
      { kind: "c", box: [270, 685, 345, 785], label: "WC and stairs", number: "" },
      { kind: "v", box: [380, 730, 465, 840], label: "", number: "" },
      { kind: "c", box: [495, 690, 585, 880], label: "Stairs and lift", number: "" },
      { kind: "r", box: [270, 785, 345, 880], label: "", number: "" },
      { kind: "r", box: [270, 880, 380, 995], label: "", number: "" },
      { kind: "r", box: [380, 880, 460, 995], label: "", number: "502" },
      { kind: "r", box: [460, 880, 585, 995], label: "", number: "501" },
    ],
    pins: [
      [13, 462, 640],
      [18, 470, 940],
    ],
    alsoInUse: [6, 7],
  },
};

/** The floors of a building that have a plan, lowest first. */
export function planFloors(buildingId: string): number[] {
  return Object.keys(FLOOR_PLANS)
    .filter((k) => k.startsWith(`${buildingId}-`))
    .map((k) => Number(k.split("-")[1]))
    .sort((a, b) => a - b);
}

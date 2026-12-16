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

/**
 * Ground floors of all seven blocks, traced from the organisers' ground floor sheet (16 December 2026). Unlike
 * the upper sheets this one is to scale and placed on the campus, so the boxes are in each block's own units:
 * x along its width, z along its depth, from its centre, as drawn on the map. Where the block on the map is
 * not quite the real one, the rooms keep their real places and the map trims what falls outside.
 */
export interface GroundPlan {
  outline: [number, number, number, number];
  parts: PlanPart[];
}

export const GROUND_PLANS: Record<string, GroundPlan> = {
  RTA: {
    outline: [-4.34, -11.86, 8.86, 11.77],
    parts: [
      { kind: "r", box: [-3.69, -11.73, 2.16, -6.61], label: "", number: "002" },
      { kind: "c", box: [2.16, -10.86, 4.23, -6.36], label: "Lift", number: "" },
      { kind: "v", box: [4.23, -10.61, 8.73, -5.86], label: "", number: "" },
      { kind: "r", box: [-3.69, -6.61, 0.86, -1.48], label: "", number: "001" },
      { kind: "c", box: [2.16, -6.36, 4.23, -2.48], label: "Stairs", number: "" },
      { kind: "r", box: [4.23, -5.86, 8.61, -0.48], label: "Community kitchen", number: "003" },
      { kind: "c", box: [-4.27, -2.11, -1.77, 1.14], label: "WC", number: "" },
      { kind: "c", box: [-4.27, 1.14, -0.64, 4.14], label: "Stairs", number: "" },
      { kind: "c", box: [-4.27, 4.14, -2.39, 6.14], label: "Lift", number: "" },
      { kind: "v", box: [0.86, 0.27, 5.61, 5.27], label: "", number: "" },
      { kind: "r", box: [5.61, 0.64, 8.86, 6.02], label: "Exhibition", number: "" },
      { kind: "r", box: [-4.34, 6.39, 0.73, 11.02], label: "", number: "005" },
      { kind: "t", box: [0.73, 6.14, 4.36, 11.64], label: "", number: "" },
      { kind: "r", box: [4.36, 5.64, 8.61, 11.64], label: "", number: "004" },
    ],
  },
  RAQS: {
    outline: [-9.88, -9.93, 8.62, 5.82],
    parts: [
      { kind: "r", box: [-9.55, -9.88, -5.12, -3.48], label: "Sound floor", number: "004" },
      { kind: "r", box: [-5.12, -9.31, -3.12, -5.56], label: "Green room", number: "" },
      { kind: "c", box: [-3.12, -9.18, 0.12, -5.43], label: "WC", number: "" },
      { kind: "c", box: [0.12, -8.18, 2.0, -3.93], label: "Stairs", number: "" },
      { kind: "c", box: [2.0, -7.43, 3.62, -3.93], label: "Lift", number: "" },
      { kind: "r", box: [3.62, -7.43, 8.0, -0.31], label: "Green screen", number: "001" },
      { kind: "v", box: [-9.55, -3.48, -8.12, -1.43], label: "", number: "" },
      { kind: "c", box: [-8.12, -3.18, -4.25, -0.93], label: "Stairs", number: "" },
      { kind: "v", box: [-2.62, -2.06, 0.5, 0.32], label: "", number: "" },
      { kind: "r", box: [-9.8, -0.93, -1.88, 3.82], label: "Acoustic room", number: "003" },
      { kind: "r", box: [-1.88, 1.44, 0.38, 4.82], label: "Classroom", number: "" },
      { kind: "r", box: [0.38, 0.19, 3.88, 5.57], label: "Equipment store", number: "002" },
      { kind: "t", box: [3.88, -0.31, 8.62, 5.82], label: "", number: "" },
    ],
  },
  RAS: {
    outline: [-8.41, -6.14, 9.91, 8.36],
    parts: [
      { kind: "r", box: [-8.34, -6.06, -3.59, -1.14], label: "", number: "003" },
      { kind: "r", box: [-8.34, -1.14, -3.59, 6.74], label: "Reception and exhibition", number: "" },
      { kind: "c", box: [-3.46, -6.01, -0.21, -1.89], label: "WC", number: "" },
      { kind: "c", box: [-0.21, -6.26, 2.04, -1.89], label: "Stairs", number: "" },
      { kind: "c", box: [2.91, -5.39, 4.91, -1.76], label: "Lift", number: "" },
      { kind: "v", box: [-1.34, -0.64, 3.41, 3.11], label: "", number: "" },
      { kind: "c", box: [-3.21, 0.86, -1.34, 3.11], label: "Stairs", number: "" },
      { kind: "r", box: [4.91, -5.14, 9.79, 3.61], label: "Print studio", number: "001" },
      { kind: "c", box: [-3.09, 4.49, -0.96, 7.24], label: "WC", number: "" },
      { kind: "c", box: [-0.96, 4.24, 1.29, 8.11], label: "Stairs", number: "" },
      { kind: "r", box: [1.29, 4.49, 5.29, 8.36], label: "Dark room", number: "002" },
      { kind: "t", box: [5.29, 3.61, 9.91, 8.36], label: "", number: "" },
    ],
  },
  RANG: {
    outline: [-7.29, -12.69, 6.71, 12.56],
    parts: [
      { kind: "r", box: [-6.29, -12.62, -1.41, -6.82], label: "Weaving workshop", number: "001" },
      { kind: "t", box: [-1.41, -11.07, 1.71, -5.19], label: "", number: "" },
      { kind: "r", box: [1.71, -9.57, 6.59, -4.07], label: "Storage", number: "002" },
      { kind: "c", box: [-6.41, -7.69, -4.41, -5.57], label: "Lift", number: "" },
      { kind: "c", box: [-6.79, -4.82, -3.04, -2.57], label: "Stairs", number: "" },
      { kind: "c", box: [-6.79, -2.57, -3.04, 0.68], label: "WC", number: "" },
      { kind: "v", box: [-1.91, -5.19, 3.21, 0.68], label: "", number: "" },
      { kind: "r", box: [3.21, -4.07, 6.71, 2.43], label: "Exhibition", number: "" },
      { kind: "r", box: [-7.21, 0.93, -0.41, 11.31], label: "Weaving workshop", number: "004" },
      { kind: "c", box: [0.71, 4.93, 5.71, 7.68], label: "Stairs", number: "" },
      { kind: "r", box: [-1.04, 7.81, 5.09, 12.43], label: "", number: "003" },
    ],
  },
  ROOH: {
    outline: [-6.98, -8.25, 9.39, 6.5],
    parts: [
      { kind: "r", box: [-6.86, -8.0, -1.73, 1.5], label: "Clay and plaster workshop", number: "003" },
      { kind: "t", box: [-6.73, 1.5, -0.98, 6.5], label: "Workshop extension", number: "" },
      { kind: "c", box: [-2.36, -8.25, -0.61, -4.62], label: "Stairs", number: "" },
      { kind: "r", box: [1.27, -8.0, 3.27, -4.62], label: "Kiln room", number: "004" },
      { kind: "r", box: [3.27, -8.0, 6.64, -3.0], label: "", number: "001" },
      { kind: "v", box: [-0.23, -3.62, 3.64, 0.5], label: "", number: "" },
      { kind: "t", box: [3.64, -3.0, 8.77, 1.5], label: "", number: "" },
      { kind: "c", box: [0.02, 1.88, 3.14, 5.88], label: "WC", number: "" },
      { kind: "c", box: [3.14, 1.88, 5.14, 5.88], label: "Stairs", number: "" },
      { kind: "c", box: [6.39, 2.0, 7.77, 5.88], label: "Lift", number: "" },
      { kind: "r", box: [7.77, 2.0, 9.27, 5.88], label: "Shop", number: "002" },
    ],
  },
  RAAH: {
    outline: [-9.32, -8.0, 10.81, 6.0],
    parts: [
      { kind: "r", box: [-9.24, -7.88, -3.44, 5.5], label: "Exhibition and congregation", number: "" },
      { kind: "r", box: [-3.44, -7.75, -0.19, -3.25], label: "Studio", number: "" },
      { kind: "r", box: [-0.19, -8.0, 1.68, -4.5], label: "Faculty", number: "002" },
      { kind: "c", box: [1.68, -7.88, 3.56, -4.5], label: "WC", number: "" },
      { kind: "c", box: [3.56, -7.88, 5.31, -4.5], label: "Stairs", number: "" },
      { kind: "r", box: [5.31, -7.88, 10.43, 1.0], label: "Fab lab", number: "003" },
      { kind: "v", box: [0.06, -3.62, 4.06, 0.62], label: "", number: "" },
      { kind: "c", box: [-2.57, -1.25, 0.18, 0.12], label: "Stairs", number: "" },
      { kind: "t", box: [5.81, 1.0, 10.56, 5.88], label: "Workshop extension", number: "" },
      { kind: "r", box: [-4.82, 2.0, -3.32, 5.88], label: "Store", number: "004" },
      { kind: "c", box: [-3.32, 2.0, -1.44, 5.88], label: "Lift", number: "" },
      { kind: "c", box: [-0.32, 2.0, 1.56, 5.88], label: "Stairs", number: "" },
      { kind: "c", box: [1.56, 2.0, 4.93, 5.88], label: "WC", number: "" },
      { kind: "v", box: [4.93, 2.0, 6.06, 5.88], label: "", number: "" },
    ],
  },
  RIZQ: {
    outline: [-6.81, -15.46, 9.19, 14.41],
    parts: [
      { kind: "c", box: [-3.93, -15.46, 1.07, -12.96], label: "Stairs", number: "" },
      { kind: "r", box: [-1.93, -12.96, 3.82, -6.71], label: "Metal workshop", number: "006" },
      { kind: "c", box: [-6.43, -10.84, -2.93, -8.09], label: "WC", number: "" },
      { kind: "r", box: [-5.81, -8.09, -2.43, -5.71], label: "Gallery", number: "005" },
      { kind: "c", box: [-5.18, -5.71, -1.68, -3.96], label: "Stairs", number: "" },
      { kind: "r", box: [0.82, -7.21, 4.44, -5.46], label: "Welding shop", number: "007" },
      { kind: "c", box: [1.32, -5.46, 5.19, -2.46], label: "WC", number: "" },
      { kind: "c", box: [3.57, -2.46, 5.82, -0.71], label: "Lift", number: "" },
      { kind: "r", box: [-6.68, -0.46, -1.18, 2.66], label: "Paint shop", number: "004" },
      { kind: "r", box: [-1.18, 0.04, 2.19, 5.41], label: "Store", number: "003" },
      { kind: "c", box: [2.82, 1.04, 6.57, 3.29], label: "Stairs", number: "" },
      { kind: "r", box: [-5.93, 2.66, -1.18, 6.79], label: "Wood workshop", number: "002" },
      { kind: "r", box: [-4.68, 6.79, 9.19, 14.41], label: "Wood workshop", number: "001" },
    ],
  },
};

/** A floor laid out in a block's own units, ready to draw inside its outline on the map. */
export interface FloorLayout {
  /** The floor's real extent, where it is known; otherwise the block's outline. */
  outline: [number, number, number, number];
  parts: PlanPart[];
  /** Where each project on the upper sheets sits, by project number. */
  pins: Map<number, { x: number; z: number }>;
  alsoInUse: Set<number>;
}

/**
 * The plan of one floor of a block, in its own units, or null where there is no sheet for it. The upper sheets
 * are not to scale with the campus, so they are stretched to fill the block; their sheet y runs along the
 * block's width and sheet x back across its depth.
 */
export function floorLayout(b: { id: string; w: number; d: number }, floor: number): FloorLayout | null {
  if (floor === 0) {
    const g = GROUND_PLANS[b.id];
    return g ? { outline: g.outline, parts: g.parts, pins: new Map(), alsoInUse: new Set() } : null;
  }
  const sheet = FLOOR_PLANS[`${b.id}-${floor}`];
  if (!sheet) return null;
  const [x0, y0, x1, y1] = sheet.box;
  const at = (x: number, y: number) => ({
    x: -b.w / 2 + ((y - y0) / (y1 - y0)) * b.w,
    z: b.d / 2 - ((x - x0) / (x1 - x0)) * b.d,
  });
  const box = ([ax, ay, bx, by]: [number, number, number, number]): [number, number, number, number] => {
    const p = at(ax, ay);
    const q = at(bx, by);
    return [Math.min(p.x, q.x), Math.min(p.z, q.z), Math.max(p.x, q.x), Math.max(p.z, q.z)];
  };
  return {
    outline: [-b.w / 2, -b.d / 2, b.w / 2, b.d / 2],
    parts: sheet.parts.map((part) => ({ ...part, box: box(part.box) })),
    pins: new Map(sheet.pins.map(([n, x, y]) => [n, at(x, y)])),
    alsoInUse: new Set(sheet.alsoInUse ?? []),
  };
}

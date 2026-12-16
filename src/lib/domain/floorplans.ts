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
      [10, 462, 385],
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
      [9, 362, 470],
      [17, 492, 300],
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
      [13, 442, 400],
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
      [5, 462, 640],
      [18, 470, 940],
    ],
    alsoInUse: [6, 7],
  },
};

/**
 * The flat 2D campus plan, drawn from the organisers' ground floor sheet (16 December 2026) rather than from
 * the 3D model's boxes. Each block keeps its real outline and its rooms keep their real shapes: the sheet is
 * placed on the campus by turning, moving and scaling it as one piece (no stretching), fitted to the seven
 * building centres, so it lands within about two metres of the 3D campus. Corners are in campus units.
 */
export type Corner = [number, number];
export interface FlatPart {
  kind: PartKind;
  pts: Corner[];
  label: string;
  number: string;
}
export interface FlatFloor {
  outline: Corner[];
  parts: FlatPart[];
  /** Where each project on an upper sheet sits, by project number. */
  pins: Map<number, Corner>;
  alsoInUse: Set<number>;
}

export const GROUND_FLOORS: Record<string, { outline: Corner[]; parts: FlatPart[] }> = {
  RTA: {
    outline: [
      [-34.0, -24.74],
      [-21.27, -22.83],
      [-22.59, -13.17],
      [-21.72, -13.04],
      [-22.59, -7.23],
      [-23.38, -7.35],
      [-24.26, -1.49],
      [-32.17, -2.67],
      [-32.31, -1.73],
      [-37.65, -2.53],
      [-35.73, -15.39],
      [-35.41, -15.34],
    ],
    parts: [
      {
        kind: "r",
        pts: [
          [-33.94, -24.68],
          [-29.31, -23.98],
          [-30.01, -19.34],
          [-34.63, -20.03],
        ],
        label: "",
        number: "002",
      },
      {
        kind: "c",
        pts: [
          [-28.03, -23.79],
          [-25.98, -23.49],
          [-26.63, -19.08],
          [-28.69, -19.39],
        ],
        label: "Lift",
        number: "",
      },
      {
        kind: "v",
        pts: [
          [-25.98, -23.49],
          [-21.28, -22.78],
          [-21.95, -18.26],
          [-26.65, -18.96],
        ],
        label: "",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [-34.63, -20.03],
          [-29.88, -19.32],
          [-30.6, -14.5],
          [-35.35, -15.21],
        ],
        label: "",
        number: "001",
      },
      {
        kind: "c",
        pts: [
          [-28.58, -19.25],
          [-26.65, -18.96],
          [-27.21, -15.25],
          [-29.13, -15.54],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [-26.66, -18.89],
          [-21.84, -18.17],
          [-22.57, -13.3],
          [-24.42, -13.57],
          [-24.16, -15.3],
          [-27.13, -15.75],
        ],
        label: "Community kitchen",
        number: "003",
      },
      {
        kind: "c",
        pts: [
          [-35.75, -15.26],
          [-33.2, -14.88],
          [-33.59, -12.29],
          [-36.14, -12.67],
        ],
        label: "WC",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [-36.21, -12.17],
          [-32.55, -11.63],
          [-32.83, -9.77],
          [-36.49, -10.32],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [-36.69, -8.96],
          [-34.64, -8.65],
          [-34.9, -6.92],
          [-36.95, -7.23],
        ],
        label: "Lift",
        number: "",
      },
      {
        kind: "v",
        pts: [
          [-30.84, -12.89],
          [-26.02, -12.17],
          [-26.73, -7.47],
          [-31.55, -8.19],
        ],
        label: "",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [-25.8, -13.65],
          [-21.72, -13.04],
          [-22.59, -7.23],
          [-26.67, -7.84],
        ],
        label: "Exhibition",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [-36.87, -7.27],
          [-31.6, -6.48],
          [-32.31, -1.73],
          [-37.58, -2.52],
        ],
        label: "Model making",
        number: "005",
      },
      {
        kind: "t",
        pts: [
          [-31.35, -8.16],
          [-28.33, -7.71],
          [-27.59, -2.54],
          [-27.67, -2.0],
          [-32.17, -2.67],
        ],
        label: "",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [-28.33, -7.71],
          [-23.44, -6.98],
          [-24.26, -1.49],
          [-26.06, -1.76],
          [-25.98, -2.3],
          [-27.59, -2.54],
        ],
        label: "Drafting space",
        number: "004",
      },
    ],
  },
  RAQS: {
    outline: [
      [-10.63, -25.32],
      [-4.87, -23.02],
      [-4.64, -23.6],
      [-1.62, -22.4],
      [-1.85, -21.82],
      [5.54, -18.88],
      [3.18, -12.96],
      [4.16, -12.57],
      [1.66, -6.3],
      [-15.48, -13.12],
    ],
    parts: [
      {
        kind: "r",
        pts: [
          [-10.63, -25.32],
          [-6.84, -23.81],
          [-8.09, -20.67],
          [-6.11, -19.89],
          [-7.25, -17.03],
          [-13.01, -19.32],
        ],
        label: "Sound floor",
        number: "004",
      },
      {
        kind: "r",
        pts: [
          [-6.84, -23.81],
          [-4.87, -23.02],
          [-6.11, -19.89],
          [-8.09, -20.67],
        ],
        label: "Green room",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [-4.64, -23.6],
          [-1.62, -22.4],
          [-3.1, -18.69],
          [-6.11, -19.89],
        ],
        label: "WC",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [-1.85, -21.82],
          [-0.11, -21.13],
          [-1.95, -16.48],
          [-3.7, -17.18],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [-0.11, -21.13],
          [1.29, -20.57],
          [-0.56, -15.93],
          [-1.95, -16.48],
        ],
        label: "Lift",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [1.29, -20.57],
          [5.54, -18.88],
          [3.18, -12.96],
          [-1.07, -14.65],
        ],
        label: "Green screen",
        number: "001",
      },
      {
        kind: "v",
        pts: [
          [-13.01, -19.32],
          [-11.55, -18.74],
          [-12.23, -17.02],
          [-13.7, -17.6],
        ],
        label: "",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [-11.55, -18.74],
          [-7.95, -17.31],
          [-8.63, -15.59],
          [-12.23, -17.02],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "v",
        pts: [
          [-6.5, -16.54],
          [-3.6, -15.39],
          [-4.22, -13.83],
          [-7.12, -14.99],
        ],
        label: "",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [-13.7, -17.6],
          [-4.1, -13.79],
          [-4.71, -12.25],
          [-6.92, -13.13],
          [-8.09, -10.18],
          [-15.48, -13.12],
        ],
        label: "Acoustic room",
        number: "003",
      },
      {
        kind: "r",
        pts: [
          [-6.92, -13.13],
          [-4.71, -12.25],
          [-5.89, -9.3],
          [-8.09, -10.18],
        ],
        label: "Classroom",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [-4.1, -13.79],
          [-1.01, -12.56],
          [-2.8, -8.07],
          [-5.89, -9.3],
        ],
        label: "Equipment store",
        number: "002",
      },
      {
        kind: "t",
        pts: [
          [-0.3, -14.35],
          [4.16, -12.57],
          [1.66, -6.3],
          [-2.8, -8.07],
        ],
        label: "",
        number: "",
      },
    ],
  },
  RAS: {
    outline: [
      [7.76, -17.87],
      [12.41, -16.17],
      [12.54, -16.53],
      [15.71, -15.37],
      [15.92, -15.96],
      [17.57, -15.36],
      [17.25, -14.49],
      [24.77, -11.76],
      [20.04, 1.02],
      [11.53, -2.07],
      [11.47, -1.89],
      [9.59, -2.57],
      [9.66, -2.76],
      [3.3, -5.6],
    ],
    parts: [
      {
        kind: "r",
        pts: [
          [7.87, -17.75],
          [12.2, -16.17],
          [10.55, -11.66],
          [6.23, -13.23],
        ],
        label: "",
        number: "003",
      },
      {
        kind: "r",
        pts: [
          [6.23, -13.23],
          [10.55, -11.66],
          [7.79, -4.07],
          [3.47, -5.65],
        ],
        label: "Reception and exhibition",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [12.38, -16.1],
          [15.44, -14.99],
          [14.27, -11.77],
          [11.21, -12.89],
        ],
        label: "WC",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [15.76, -15.88],
          [17.53, -15.24],
          [16.03, -11.13],
          [14.27, -11.77],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [18.48, -13.83],
          [20.07, -13.25],
          [19.35, -11.26],
          [17.75, -11.84],
        ],
        label: "Lift",
        number: "",
      },
      {
        kind: "v",
        pts: [
          [12.51, -10.74],
          [16.97, -9.11],
          [15.8, -5.9],
          [11.34, -7.52],
        ],
        label: "",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [10.14, -9.95],
          [11.98, -9.28],
          [11.34, -7.52],
          [9.5, -8.19],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [20.12, -13.37],
          [24.63, -11.73],
          [21.63, -3.51],
          [17.12, -5.15],
        ],
        label: "Print studio",
        number: "001",
      },
      {
        kind: "c",
        pts: [
          [8.44, -5.65],
          [10.44, -4.92],
          [9.67, -2.8],
          [7.68, -3.53],
        ],
        label: "WC",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [10.91, -6.21],
          [12.79, -5.53],
          [11.47, -1.89],
          [9.59, -2.57],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [12.41, -4.47],
          [16.28, -3.06],
          [15.41, -0.66],
          [11.53, -2.07],
        ],
        label: "Dark room",
        number: "002",
      },
      {
        kind: "t",
        pts: [
          [17.22, -5.11],
          [21.63, -3.51],
          [19.99, 1.0],
          [15.58, -0.6],
        ],
        label: "",
        number: "",
      },
    ],
  },
  RANG: {
    outline: [
      [-37.81, -0.82],
      [-33.47, -0.29],
      [-33.46, 0.47],
      [-26.56, 1.31],
      [-26.59, 1.56],
      [-24.73, 1.79],
      [-25.49, 6.99],
      [-24.75, 7.08],
      [-25.65, 14.4],
      [-26.64, 14.27],
      [-27.76, 22.95],
      [-40.42, 21.27],
      [-39.25, 11.77],
      [-39.72, 11.71],
      [-39.35, 8.68],
      [-39.75, 8.63],
      [-39.51, 6.65],
      [-38.74, 6.74],
    ],
    parts: [
      {
        kind: "r",
        pts: [
          [-37.81, -0.82],
          [-33.47, -0.29],
          [-33.39, 4.63],
          [-38.39, 3.89],
        ],
        label: "Weaving workshop",
        number: "001",
      },
      {
        kind: "t",
        pts: [
          [-33.46, 0.47],
          [-26.56, 1.31],
          [-26.68, 2.31],
          [-29.71, 1.93],
          [-30.3, 6.72],
          [-33.6, 6.32],
          [-33.39, 4.63],
        ],
        label: "",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [-29.69, 1.81],
          [-24.93, 2.39],
          [-25.53, 7.31],
          [-30.3, 6.72],
        ],
        label: "Storage",
        number: "002",
      },
      {
        kind: "c",
        pts: [
          [-38.39, 3.89],
          [-36.48, 4.13],
          [-36.67, 5.74],
          [-38.58, 5.5],
        ],
        label: "Lift",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [-38.83, 6.86],
          [-35.1, 7.32],
          [-35.33, 9.18],
          [-39.06, 8.72],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [-39.35, 8.68],
          [-35.33, 9.18],
          [-35.71, 12.2],
          [-39.72, 11.71],
        ],
        label: "WC",
        number: "",
      },
      {
        kind: "v",
        pts: [
          [-33.6, 6.32],
          [-28.76, 6.91],
          [-29.33, 11.55],
          [-34.17, 10.96],
        ],
        label: "",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [-28.76, 6.91],
          [-24.79, 7.4],
          [-25.65, 14.4],
          [-29.62, 13.91],
        ],
        label: "Exhibition",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [-39.25, 11.77],
          [-32.78, 12.56],
          [-33.94, 22.07],
          [-40.42, 21.27],
        ],
        label: "Weaving workshop",
        number: "004",
      },
      {
        kind: "c",
        pts: [
          [-29.6, 13.78],
          [-26.38, 14.18],
          [-26.65, 16.41],
          [-29.88, 16.02],
        ],
        label: "WC",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [-31.12, 15.87],
          [-26.4, 16.44],
          [-26.65, 18.43],
          [-31.36, 17.85],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [-33.4, 17.6],
          [-27.19, 18.36],
          [-27.76, 22.95],
          [-33.95, 22.14],
        ],
        label: "",
        number: "003",
      },
    ],
  },
  ROOH: {
    outline: [
      [-19.05, 6.73],
      [-14.62, 6.61],
      [-14.62, 6.11],
      [-12.5, 6.11],
      [-12.5, 6.41],
      [-3.12, 6.11],
      [-2.75, 19.36],
      [-7.12, 19.36],
      [-7.12, 20.73],
      [-9.0, 20.73],
      [-9.0, 19.73],
      [-13.5, 19.73],
      [-13.5, 20.56],
      [-19.45, 20.61],
      [-19.45, 16.98],
      [-18.62, 16.98],
    ],
    parts: [
      {
        kind: "r",
        pts: [
          [-19.0, 6.73],
          [-14.5, 6.61],
          [-14.5, 9.61],
          [-14.05, 9.61],
          [-13.92, 14.61],
          [-18.62, 16.56],
        ],
        label: "Clay and plaster workshop",
        number: "003",
      },
      {
        kind: "t",
        pts: [
          [-18.62, 16.56],
          [-13.92, 14.61],
          [-13.5, 14.61],
          [-13.5, 20.56],
          [-19.45, 20.61],
          [-19.45, 16.98],
        ],
        label: "Workshop extension",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [-14.5, 6.11],
          [-12.5, 6.11],
          [-12.5, 9.61],
          [-14.5, 9.61],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [-10.62, 6.23],
          [-8.62, 6.23],
          [-8.62, 9.48],
          [-10.62, 9.48],
        ],
        label: "Kiln room",
        number: "004",
      },
      {
        kind: "r",
        pts: [
          [-8.62, 6.23],
          [-5.25, 6.23],
          [-5.25, 11.23],
          [-8.62, 11.23],
        ],
        label: "",
        number: "001",
      },
      {
        kind: "v",
        pts: [
          [-12.37, 10.48],
          [-8.5, 10.48],
          [-8.5, 14.48],
          [-12.37, 14.48],
        ],
        label: "",
        number: "",
      },
      {
        kind: "t",
        pts: [
          [-8.5, 11.23],
          [-3.12, 11.23],
          [-3.12, 15.61],
          [-8.5, 15.61],
        ],
        label: "",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [-12.25, 15.98],
          [-9.12, 15.98],
          [-9.12, 19.73],
          [-12.25, 19.73],
        ],
        label: "WC",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [-9.12, 15.98],
          [-7.12, 15.98],
          [-7.12, 19.36],
          [-9.12, 19.36],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [-6.0, 15.73],
          [-4.25, 15.73],
          [-4.25, 19.36],
          [-6.0, 19.36],
        ],
        label: "Lift",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [-4.25, 15.73],
          [-2.75, 15.73],
          [-2.75, 19.36],
          [-4.25, 19.36],
        ],
        label: "Shop",
        number: "002",
      },
    ],
  },
  RAAH: {
    outline: [
      [-2.85, 5.98],
      [11.03, 5.65],
      [11.03, 5.1],
      [13.03, 5.1],
      [13.03, 5.3],
      [17.78, 5.1],
      [18.2, 18.35],
      [13.4, 18.48],
      [12.15, 18.6],
      [8.65, 18.73],
      [8.65, 18.9],
      [-2.85, 19.1],
    ],
    parts: [
      {
        kind: "r",
        pts: [
          [-2.8, 6.03],
          [4.28, 5.85],
          [4.28, 14.73],
          [2.28, 14.73],
          [2.28, 18.98],
          [-2.8, 19.05],
        ],
        label: "Exhibition and congregation",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [4.28, 5.85],
          [7.4, 5.85],
          [7.4, 10.48],
          [4.28, 10.48],
        ],
        label: "Studio",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [7.4, 5.73],
          [9.28, 5.73],
          [9.28, 8.6],
          [7.4, 8.6],
        ],
        label: "Faculty",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [9.28, 5.73],
          [11.03, 5.73],
          [11.03, 8.6],
          [9.28, 8.6],
        ],
        label: "WC",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [11.03, 5.23],
          [13.15, 5.23],
          [13.15, 8.6],
          [11.03, 8.6],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [13.15, 5.3],
          [17.78, 5.15],
          [18.15, 14.85],
          [13.4, 13.48],
        ],
        label: "Fab lab",
        number: "",
      },
      {
        kind: "v",
        pts: [
          [7.65, 9.6],
          [11.65, 9.6],
          [11.65, 13.48],
          [7.65, 13.48],
        ],
        label: "",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [4.65, 11.98],
          [7.65, 11.98],
          [7.65, 13.1],
          [4.65, 13.1],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "t",
        pts: [
          [13.4, 13.48],
          [18.15, 14.85],
          [18.2, 18.35],
          [13.4, 18.48],
        ],
        label: "Workshop extension",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [2.28, 15.3],
          [3.9, 15.3],
          [3.9, 18.9],
          [2.28, 18.9],
        ],
        label: "Store",
        number: "004",
      },
      {
        kind: "c",
        pts: [
          [3.9, 15.3],
          [5.78, 15.3],
          [5.78, 18.9],
          [3.9, 18.9],
        ],
        label: "Lift",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [6.78, 15.1],
          [8.7, 15.1],
          [8.7, 18.9],
          [6.78, 18.9],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [8.7, 15.1],
          [12.15, 15.1],
          [12.15, 18.6],
          [8.7, 18.6],
        ],
        label: "WC",
        number: "",
      },
      {
        kind: "v",
        pts: [
          [12.15, 15.1],
          [13.4, 15.1],
          [13.4, 18.48],
          [12.15, 18.48],
        ],
        label: "",
        number: "",
      },
    ],
  },
  RIZQ: {
    outline: [
      [27.77, -7.1],
      [30.45, -7.7],
      [30.85, -5.92],
      [34.83, -6.8],
      [40.41, 18.13],
      [27.47, 21.0],
      [24.34, 6.89],
      [30.61, 5.5],
      [30.0, 2.72],
      [26.65, 3.46],
      [25.2, -3.08],
      [28.5, -3.81],
    ],
    parts: [
      {
        kind: "c",
        pts: [
          [27.77, -7.1],
          [30.45, -7.7],
          [30.85, -5.92],
          [28.16, -5.32],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [29.82, -5.69],
          [34.39, -6.7],
          [35.67, -0.92],
          [31.11, 0.09],
        ],
        label: "Metal workshop",
        number: "006",
      },
      {
        kind: "c",
        pts: [
          [25.2, -3.08],
          [28.55, -3.82],
          [29.06, -1.5],
          [25.72, -0.76],
        ],
        label: "WC",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [25.72, -0.76],
          [29.06, -1.5],
          [29.56, 0.77],
          [26.22, 1.51],
        ],
        label: "Gallery",
        number: "005",
      },
      {
        kind: "c",
        pts: [
          [26.22, 1.51],
          [29.56, 0.77],
          [30.0, 2.72],
          [26.65, 3.46],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [32.45, -0.2],
          [35.67, -0.92],
          [36.1, 1.03],
          [32.88, 1.75],
        ],
        label: "Welding shop",
        number: "007",
      },
      {
        kind: "c",
        pts: [
          [32.88, 1.75],
          [36.59, 0.93],
          [37.27, 3.98],
          [33.56, 4.8],
        ],
        label: "WC",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [35.15, 4.58],
          [36.81, 4.21],
          [37.16, 5.79],
          [35.5, 6.16],
        ],
        label: "Lift",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [24.34, 6.89],
          [29.78, 5.69],
          [30.48, 8.81],
          [25.03, 10.02],
        ],
        label: "Paint shop",
        number: "004",
      },
      {
        kind: "r",
        pts: [
          [30.14, 7.3],
          [32.51, 6.77],
          [33.56, 11.51],
          [31.19, 12.03],
        ],
        label: "Store",
        number: "003",
      },
      {
        kind: "r",
        pts: [
          [25.03, 10.02],
          [30.48, 8.81],
          [31.52, 13.5],
          [26.07, 14.7],
        ],
        label: "Wood workshop",
        number: "002",
      },
      {
        kind: "c",
        pts: [
          [34.26, 7.97],
          [37.73, 7.2],
          [38.13, 9.03],
          [34.67, 9.8],
        ],
        label: "Stairs",
        number: "",
      },
      {
        kind: "c",
        pts: [
          [36.63, 10.57],
          [38.39, 10.18],
          [38.78, 11.96],
          [37.02, 12.35],
        ],
        label: "Lift",
        number: "",
      },
      {
        kind: "r",
        pts: [
          [26.07, 14.7],
          [39.01, 11.84],
          [40.41, 18.13],
          [27.47, 21.0],
        ],
        label: "Wood workshop",
        number: "001",
      },
    ],
  },
};

export const UPPER_FRAMES: Record<string, { origin: Corner; across: Corner; down: Corner }> = {
  RAQS: { origin: [-10.63, -25.32], across: [5.54, -18.88], down: [-15.48, -13.12] },
  RAS: { origin: [7.78, -17.94], across: [24.7, -11.78], down: [3.12, -5.13] },
};

/**
 * A spot fitted to the 3D campus (see spots.ts) moved onto the flat plan: the same sheet, placed without the
 * stretch the 3D fit allows.
 */
export function toFlat(x: number, z: number): Corner {
  return [1.04049 * x - 0.0533 * z + 0.2254, -0.0533 * x + 0.9678 * z - 0.1808];
}

/**
 * One floor of a block on the flat plan, or null where there's no sheet for it. The RAQS and RAS upper sheets
 * aren't to scale, so they're laid over the main block of the ground floor below: sheet y runs along the
 * block's length and sheet x back across it, as on the 3D campus.
 */
export function flatFloor(buildingId: string, floor: number): FlatFloor | null {
  const ground = GROUND_FLOORS[buildingId];
  if (!ground) return null;
  if (floor === 0) return { ...ground, pins: new Map(), alsoInUse: new Set() };
  const sheet = FLOOR_PLANS[`${buildingId}-${floor}`];
  const frame = UPPER_FRAMES[buildingId];
  if (!sheet || !frame) return null;
  const [x0, y0, x1, y1] = sheet.box;
  const at = (x: number, y: number): Corner => {
    const u = (y - y0) / (y1 - y0);
    const v = 1 - (x - x0) / (x1 - x0);
    return [
      frame.origin[0] + u * (frame.across[0] - frame.origin[0]) + v * (frame.down[0] - frame.origin[0]),
      frame.origin[1] + u * (frame.across[1] - frame.origin[1]) + v * (frame.down[1] - frame.origin[1]),
    ];
  };
  const quad = ([ax, ay, bx, by]: [number, number, number, number]): Corner[] => [
    at(ax, ay),
    at(bx, ay),
    at(bx, by),
    at(ax, by),
  ];
  return {
    outline: quad(sheet.box),
    parts: sheet.parts.map((part) => ({
      kind: part.kind,
      pts: quad(part.box),
      label: part.label,
      number: part.number,
    })),
    pins: new Map(sheet.pins.map(([n, x, y]) => [n, at(x, y)])),
    alsoInUse: new Set(sheet.alsoInUse ?? []),
  };
}

/** Whether a point is inside a polygon. */
export function insidePolygon([x, z]: Corner, pts: Corner[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i];
    const [xj, zj] = pts[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

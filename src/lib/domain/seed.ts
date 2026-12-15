/**
 * Seed data for Interpretations 2026.
 *
 * - Clusters and the 35 projects come from the Interim 2026 sign-up book (INTERIM26_Signup_book_YR3.pdf).
 * - Buildings and gates are traced from last year's ground floor plan (1 plan unit is about 1 m, unconfirmed).
 * - Building assignments, rooms and events are SAMPLE data until organisers confirm them. Every value here
 *   is editable from the team admin once Supabase is connected; this file is only the starting point and
 *   the offline fallback used by previews and tests.
 */
import type { Building, CampusEvent, Catalog, Cluster, ClusterId, Gate, MediaZone, Project, Settings } from "./types";
import { clusterColour } from "../theme.ts";

export const CLUSTERS: Cluster[] = [
  {
    id: "climate",
    name: "Climate & Ecology",
    official: "Ecology, Climate & Multispecies Worlds; nature, El Niño, landscapes, trees, plants, multispecies",
    blurb: "Landscapes, weather, trees and the creatures we share the city with.",
    color: clusterColour("climate"),
  },
  {
    id: "perf",
    name: "Performance & Participation",
    official: "Performance & Participation; theatre, live art, talk show, clowning, movement, interactive",
    blurb: "Theatre, live art and work you step into.",
    color: clusterColour("perf"),
  },
  {
    id: "memory",
    name: "Memory & Identity",
    official: "Memory, Identity & Care; archive, oral history, belonging, food, textile, care",
    blurb: "Who we are, what we keep, and looking after each other.",
    color: clusterColour("memory"),
  },
  {
    id: "sound",
    name: "Sound & Machine",
    official: "Sound & Machine; sensors, creative coding, TouchDesigner, kinetic, AI, audio, listening",
    blurb: "Sensors, code, kinetic sculpture, AI and listening.",
    color: clusterColour("sound"),
  },
  {
    id: "image",
    name: "Manipulated Image Art",
    official: "Manipulated Image Art; drawing, print, woodcut, film, animation, photography, illustration",
    blurb: "Drawing, print, film and images that bend reality.",
    color: clusterColour("image"),
  },
  {
    id: "place",
    name: "Critical Place-making",
    official: "Community & Critical Place-making; neighbourhood, public space, city, urban, community, mapping",
    blurb: "Neighbourhoods, public space and the people who make the city.",
    color: clusterColour("place"),
  },
  {
    id: "spec",
    name: "Speculative Worlds",
    official: "Histories, Language & Speculative Worlds; folklore, writing, puns, science fiction, futures",
    blurb: "Histories, language, folklore and imagined futures.",
    color: clusterColour("spec"),
  },
];

/**
 * Project numbers under each Interim cluster, from the cluster pages of the sign-up book
 * (INTERIM26_Signup_book_YR3.pdf), mapped onto the organisers' seven strands: Ecology, Climate &
 * Multispecies Worlds is Climate & Ecology, Community & Critical Place-making is Critical Place-making,
 * Histories, Language & Speculative Worlds is Speculative Worlds, Memory, Identity & Care is Memory &
 * Identity. The book's eighth cluster (Space, Communication & Material Practice) is not a strand;
 * project 14 (Interim Publications) was only in that one and sits under Manipulated Image Art until the
 * organisers say otherwise. Every project's tags can be corrected from the team admin.
 */
export const CLUSTER_MEMBERS: Record<ClusterId, number[]> = {
  climate: [1, 2, 4, 6, 7, 12, 15, 20, 32, 33],
  perf: [5, 8, 9, 11, 12, 13, 15, 16, 18, 21, 29],
  memory: [3, 8, 9, 15, 16, 19, 21, 23, 25, 27, 31, 32, 33],
  sound: [1, 2, 22, 28, 29, 30, 35],
  image: [1, 4, 6, 8, 10, 11, 12, 14, 17, 18, 20, 24, 25, 27, 28, 30, 32, 33, 34],
  place: [4, 5, 7, 8, 10, 11, 13, 16, 19, 25, 26, 27, 28, 29, 31, 35],
  spec: [3, 5, 9, 13, 16, 17, 18, 19, 21, 22, 23, 25, 26, 31],
};

const deg = (d: number) => (d * Math.PI) / 180;

export const BUILDINGS: Building[] = [
  {
    id: "RTA",
    name: "RTA",
    x: -31.43,
    z: -15.14,
    w: 16.43,
    d: 23.57,
    rotation: deg(-4),
    height: 7,
    upperFloors: 5,
    hasLift: false,
  },
  {
    id: "RAQS",
    name: "RAQS",
    x: -5.43,
    z: -14.71,
    w: 20,
    d: 14.29,
    rotation: deg(-14),
    height: 7,
    upperFloors: 5,
    hasLift: false,
  },
  {
    // RAQS and RAS are one connected block (Block B(a)): RAS starts where RAQS ends.
    id: "RAS",
    name: "RAS",
    x: 12.32,
    z: -9.36,
    w: 17.14,
    d: 13.14,
    rotation: deg(-20),
    height: 7,
    upperFloors: 5,
    hasLift: false,
  },
  {
    id: "RANG",
    name: "RANG",
    x: -30.71,
    z: 10,
    w: 17.86,
    d: 20.71,
    rotation: deg(0),
    height: 7,
    upperFloors: 5,
    hasLift: false,
  },
  {
    // ROOH and RAAH are one connected block (Block C), with the reception where they meet.
    id: "ROOH",
    name: "ROOH",
    x: -11.28,
    z: 14.14,
    w: 20.29,
    d: 15,
    rotation: deg(0),
    height: 7,
    upperFloors: 5,
    hasLift: false,
  },
  {
    id: "RAAH",
    name: "RAAH",
    x: 7.57,
    z: 14.14,
    w: 17.43,
    d: 15,
    rotation: deg(0),
    height: 7,
    upperFloors: 5,
    hasLift: false,
  },
  {
    id: "RIZQ",
    name: "RIZQ",
    x: 30.43,
    z: 8.86,
    w: 14.29,
    d: 27.14,
    rotation: deg(0),
    height: 7,
    upperFloors: 5,
    hasLift: false,
  },
];

/** Non-exhibition structures drawn on the map for orientation. */
export const LANDMARKS = [
  { id: "canteen", name: "Canteen", x: 23.29, z: -8.29, w: 6.43, d: 3.14, rotation: deg(-15), height: 3 },
];

/** The central courtyard, an ellipse in plan units. */
export const COURTYARD = { x: 0, z: 0, rx: 17.5, rz: 5.6 };

/**
 * The real entrances, from Sidd's campus map (30 Nov). Each has its own QR code at /g/<id>. Ids are
 * what the printed codes point at, so don't change them once printed.
 */
export const GATES: Gate[] = [
  {
    // Main entry: the reception where ROOH and RAAH meet in Block C, through to the courtyard.
    id: "rooh",
    name: "Rooh reception",
    path: [
      { x: -1.15, z: 26 },
      { x: -1.15, z: 4.86 },
    ],
    confirmed: true,
    active: true,
  },
  {
    // By the outer corner of RIZQ (Block B(b)), through the building to the courtyard.
    id: "rizq",
    name: "Rizq gate",
    path: [
      { x: 38.5, z: 18 },
      { x: 21.43, z: 3.43 },
    ],
    confirmed: true,
    active: true,
  },
  {
    // By the outer corner of RANG (Block A), round its end and in between RANG and RTA.
    id: "rang",
    name: "Rang gate",
    path: [
      { x: -41, z: 21 },
      { x: -42.5, z: -2 },
      { x: -21.14, z: -2 },
      { x: -17.14, z: -0.57 },
    ],
    confirmed: true,
    active: true,
  },
  {
    // Between RTA and RAQS, down the gap to the courtyard. Sidd asked us to name it.
    id: "rta-raqs",
    name: "RTA–RAQS gate",
    path: [
      { x: -21, z: -29 },
      { x: -18.57, z: -24 },
      { x: -18.14, z: -5.14 },
      { x: -15, z: -2 },
    ],
    confirmed: true,
    active: true,
  },
];

/** Sample building assignment until organisers confirm rooms: spreads projects across the seven buildings. */
const sampleBuilding = (n: number) => ["RTA", "RAQS", "RAS", "RANG", "ROOH", "RAAH", "RIZQ"][(n * 3) % 7];

const RAW: [number, string, string, string][] = [
  [
    1,
    "Teleconnections A",
    "Teleconnections: Camp A, The Nervous System",
    "An interactive installation about El Niño, built with sensors, creative coding, sound and light.",
  ],
  [
    2,
    "Teleconnections B",
    "Teleconnections: Camp B, The Body",
    "A kinetic sculpture about El Niño, made with metalwork, woodturning, laser cutting and 3D printing.",
  ],
  [3, "Miniverse", "Miniverse", "Miniatures, dioramas and automata, from model-making to 3D printing."],
  [
    4,
    "Entangled Landscapes",
    "Entangled Landscapes",
    "Walking, listening and site-based inquiry into a changing ecology.",
  ],
  [
    5,
    "Imagining Rituals",
    "Imagining Rituals: A Theatrical Approach",
    "Theatre and interaction about culture, politics and being together.",
  ],
  [
    6,
    "A Sticky Affair",
    "A Sticky Affair // Is the Medium the Message?",
    "Stickers, DIY printing and material experiments for art in public space.",
  ],
  [
    7,
    "Mapping the Invisible",
    "Mapping the Invisible: Community, Memory & the Present",
    "Mapping identity, nature and geography in the places around us.",
  ],
  [
    8,
    "Out of Place, Into Fabric",
    "Out of Place, Into Fabric",
    "Textile as archive, drawing on Siddi women's textile practice and collective making.",
  ],
  [
    9,
    "Lonely Hearts Club, IRL",
    "Lonely Hearts Club, IRL",
    "Desire, love, friendship and algorithms, explored through playful, embodied self-expression.",
  ],
  [
    10,
    "Ghost of a Garden",
    "Out of One's Place: Carving the Ghost of a Garden into the Shell of a Silicon City",
    "Woodcut prints and critical maps of the gardens a silicon city has paved over.",
  ],
  [
    11,
    "Exhibition Design",
    "Exhibition Design",
    "Layout, material, structure and flow for the exhibitions themselves.",
  ],
  [
    12,
    "Life Touching Life",
    "Life Touching Life",
    "An experimental talk show, with animation and video about multispecies worlds.",
  ],
  [
    13,
    "Urban Resonances",
    "Urban Resonances: Negotiating Diversity, Hegemony, and Performative Public Space",
    "Performance in public space, the urban commons and bottom-up urbanism.",
  ],
  [
    14,
    "Interim Publications",
    "Interim Publications: An Archive of Gestures & Encounters",
    "Graphic design, type and layout that archive the gestures of Interim.",
  ],
  [
    15,
    "Embodied Traces",
    "Embodied Traces: Negotiating Body, Land and Memory",
    "Live art about identity, belonging, memory and the urban landscape.",
  ],
  [
    16,
    "Cooking Memories",
    "Cooking Memories in a City: Sweat, Streets & Smoke",
    "Migrant foods, recipes and tasting as memory you carry in the body.",
  ],
  [17, "Drawing as Journalism", "Drawing as Journalism", "Site-specific drawing and murals as a way of reporting."],
  [
    18,
    "Gone Wild",
    "Gone Wild; In Wildness is the Preservation of the World",
    "The wild, the feral, the incomputable and the strange.",
  ],
  [
    19,
    "Neighbourhood Histories",
    "Curating Neighbourhood Histories",
    "Microhistories of an urban neighbourhood, curated from lived experience.",
  ],
  [
    20,
    "Colours That Resist",
    "Colours That Resist Homogeneity",
    "Colour made through fermentation and botanical life.",
  ],
  [21, "Bodies Out of Place", "Bodies Out of Place", "Performance art and video installation."],
  [22, "The Shape of Tomorrow", "The Shape of Tomorrow", "Generative art, algorithms, AI and fabrication."],
  [23, "Performing Pun", "Performing Pun", "Clowning, puns and embodied encounters as resistance."],
  [
    24,
    "Documenting the Interim",
    "Documenting the Interim",
    "Film, images and Instagram, recording Interim as it happens.",
  ],
  [25, "Humans Talking", "Humans Talking", "Conversations on modernity, memory, community and survival."],
  [
    26,
    "Archaeologies of the Present",
    "Archaeologies of the Present",
    "Site interventions, film and relational art that dig into the present.",
  ],
  [
    27,
    "Tenderness, Ferocity and Care",
    "How to Occupy Oneself with Tenderness, Ferocity and Care in Uncertain Times",
    "A thrivival guide about nostalgia, remembering and owning your own story.",
  ],
  [
    28,
    "Be Part of the Crew",
    "Be Part of the Crew. Make the Show Happen.",
    "The crew that produces and runs the exhibition.",
  ],
  [
    29,
    "AI/BI_DIY",
    "AI/BI_DIY (Anatomy of Abstraction)",
    "Performance and installation about AI and embodied thinking.",
  ],
  [30, "Imagine, a Sound", "Imagine, a Sound", "Sound documentary, sculpture and audio scapes built from stories."],
  [31, "Writing People", "Writing People in Creative Forms", "Writing about culture, identity, exile and dislocation."],
  [32, "Space Fish", "Space Fish", "Films from folklore, oral tradition and absurd science fiction."],
  [33, "Arborescence", "Arborescence", "Heritage trees and the people who stand up for them."],
  [34, "Interim Branding", "Interim Branding & Communication", "The visual identity and campaign for Interim 2026."],
  [
    35,
    "Listening, Sensing, Belonging",
    "Listening, Sensing, Belonging",
    "Immersive listening and spaces made together.",
  ],
];

export const PROJECTS: Project[] = (() => {
  const perBuilding: Record<string, number> = {};
  return RAW.map(([n, title, fullTitle, oneLiner]) => {
    const buildingId = sampleBuilding(n);
    perBuilding[buildingId] = (perBuilding[buildingId] ?? 0) + 1;
    const clusters = (Object.keys(CLUSTER_MEMBERS) as ClusterId[]).filter((c) => CLUSTER_MEMBERS[c].includes(n));
    return {
      n,
      id: `p${n}`,
      title,
      fullTitle,
      oneLiner,
      clusters,
      buildingId,
      // Sample: ground-floor rooms 001, 002 and so on (rooms are numbered by floor: 501 is on the 5th).
      room: `0${String(perBuilding[buildingId]).padStart(2, "0")}`,
      floor: 0,
      roomConfirmed: false,
      stepFree: true,
    };
  });
})();

const buildingOf = (n: number) => PROJECTS[n - 1].buildingId;

/** Sample live events on the first show day. Class teams replace these from the admin. */
export const EVENTS: CampusEvent[] = [
  {
    id: "e1",
    title: "Life Touching Life: live talk show",
    startsAt: "2026-12-18T11:30:00+05:30",
    durationMin: 30,
    buildingId: buildingOf(12),
    room: "Main stage",
    clusters: ["perf", "image"],
    projectN: 12,
    description: "A live episode of the experimental talk show, with guests from the multispecies world.",
    cancelled: false,
  },
  {
    id: "e2",
    title: "Performing Pun: clown walk",
    startsAt: "2026-12-18T13:00:00+05:30",
    durationMin: 30,
    buildingId: buildingOf(23),
    room: "Courtyard steps",
    clusters: ["perf"],
    projectN: 23,
    description: "A walking clown performance that ends in the courtyard.",
    cancelled: false,
  },
  {
    id: "e3",
    title: "Cooking Memories: tasting",
    startsAt: "2026-12-18T14:30:00+05:30",
    durationMin: 40,
    buildingId: buildingOf(16),
    room: "Ground floor",
    clusters: ["memory", "place"],
    projectN: 16,
    description: "Taste the recipes collected from migrant cooks across the city.",
    cancelled: false,
  },
  {
    id: "e4",
    title: "Imagine, a Sound: listening session",
    startsAt: "2026-12-18T15:30:00+05:30",
    durationMin: 30,
    buildingId: buildingOf(30),
    room: "Sound room",
    clusters: ["sound"],
    projectN: 30,
    description: "Headphones on for a guided listening of the audio scapes.",
    cancelled: false,
  },
  {
    id: "e5",
    title: "Lonely Hearts Club meet-up",
    startsAt: "2026-12-18T16:30:00+05:30",
    durationMin: 45,
    buildingId: buildingOf(9),
    room: "Lounge",
    clusters: ["perf", "memory"],
    projectN: 9,
    description: "A playful, in-person meet-up. Come alone, leave with friends.",
    cancelled: false,
  },
];

/** Areas that get 360 video and a Gaussian splat. URLs stay null (placeholder) until footage arrives. */
export const ZONES: MediaZone[] = [
  {
    id: "rizq-corridors",
    name: "RIZQ corridors",
    buildingId: "RIZQ",
    why: "A long building with rooms off several short corridors.",
    panoUrl: null,
    panoKind: null,
    splatUrl: null,
    clips: [],
  },
  {
    id: "rooh-raah-passage",
    name: "ROOH and RAAH passage",
    buildingId: "ROOH",
    why: "The main entrance passes through this block, and rooms on both sides look alike.",
    panoUrl: null,
    panoKind: null,
    splatUrl: null,
    clips: [],
  },
  {
    id: "ras-atrium",
    name: "RAS atrium",
    buildingId: "RAS",
    why: "Rooms wrap around an atrium in a building set at an angle to the courtyard.",
    panoUrl: null,
    panoKind: null,
    splatUrl: null,
    clips: [],
  },
  {
    id: "raqs-floors",
    name: "RAQS floors",
    buildingId: "RAQS",
    why: "RAQS joins RAS, and its floors look alike from the stairs.",
    panoUrl: null,
    panoKind: null,
    splatUrl: null,
    clips: [],
  },
];

export const SETTINGS: Settings = {
  // Sidd, 30 Nov: the courtyard's long side (RANG to RIZQ) is 90 m, which is 45 plan units.
  metresPerUnit: 2,
  walkMetresPerMinute: 50,
  minutesPerFloor: 1.5,
  visitMinutes: 15,
  opensAt: "10:30",
  closesAt: "18:00",
  timeZone: "Asia/Kolkata",
  minMinutesGateToBadge: 3,
  minSecondsBetweenBadges: 60,
  fairnessLambda: 1.5,
};

export const SEED_CATALOG: Catalog = {
  clusters: CLUSTERS,
  buildings: BUILDINGS,
  gates: GATES,
  projects: PROJECTS,
  events: EVENTS,
  zones: ZONES,
  settings: SETTINGS,
};

/**
 * Seed data for Interpretations 2026.
 *
 * - Clusters and the 35 projects come from the Interim 2026 sign-up book (INTERIM26_Signup_book_YR3.pdf).
 * - Buildings and gates are traced from last year's ground floor plan (1 plan unit is about 1 m, unconfirmed).
 * - Building assignments, rooms and events are SAMPLE data until organisers confirm them. Every value here
 *   is editable from the team admin once Supabase is connected; this file is only the starting point and
 *   the offline fallback used by previews and tests.
 */
import { BRIEFS } from "./briefs.ts";
import { INTERLUDE } from "./interlude.ts";
import type { Building, CampusEvent, Catalog, Cluster, ClusterId, Gate, MediaZone, Project, Settings } from "./types";
import { clusterColour } from "../theme.ts";

export const CLUSTERS: Cluster[] = [
  {
    id: "climate",
    name: "Climate & Ecology",
    official: "ecology, environment, nature, weather, El Niño, botanical, trees, multispecies",
    blurb: "Weather, land, plants and the more-than-human.",
    color: clusterColour("climate"),
  },
  {
    id: "perf",
    name: "Performance & Participation",
    official: "performance, theatre, live art, clowning, participatory, workshop, crew",
    blurb: "Live work you watch, join or help make.",
    color: clusterColour("perf"),
  },
  {
    id: "memory",
    name: "Memory & Identity",
    official: "memory, identity, oral history, archive, belonging, migration, community history",
    blurb: "Who we are and what we carry with us.",
    color: clusterColour("memory"),
  },
  {
    id: "sound",
    name: "Sound & Machine",
    official: "sound, listening, audio, sensors, kinetic, code, AI, algorithms, automata",
    blurb: "Listening, circuits and machines that move or think.",
    color: clusterColour("sound"),
  },
  {
    id: "image",
    name: "Manipulated Image Art",
    official: "film, video, animation, print, drawing, photography, graphic design, publication",
    blurb: "Images printed, drawn, cut, filmed and remade.",
    color: clusterColour("image"),
  },
  {
    id: "place",
    name: "Critical Place-making",
    official: "public space, city, site, mapping, neighbourhood, urbanism, spatial design",
    blurb: "Questioning the places we live in and pass through.",
    color: clusterColour("place"),
  },
  {
    id: "speculative",
    name: "Speculative Worlds",
    official: "speculative design, science fiction, futures, folklore, miniatures, rituals, generative",
    blurb: "Other worlds, imagined futures and strange fictions.",
    color: clusterColour("speculative"),
  },
];

/**
 * Project numbers under each of Interim's seven journeys ("Choose your journey"), the organisers' edit of
 * the sign-up book's original clusters. A DRAFT tagged from each project's description in the sign-up
 * book (INTERIM26_Signup_book_YR3.pdf), not confirmed by the students or faculty yet: every project's
 * tags can be corrected from the team admin.
 */
export const CLUSTER_MEMBERS: Record<ClusterId, number[]> = {
  climate: [1, 2, 4, 10, 12, 18, 20, 33],
  perf: [5, 8, 9, 12, 13, 15, 16, 21, 23, 28, 29, 35],
  memory: [7, 8, 9, 14, 15, 16, 19, 25, 27, 30, 31],
  sound: [1, 2, 3, 22, 29, 30, 35],
  image: [6, 10, 12, 14, 17, 21, 24, 26, 32, 34],
  place: [4, 6, 7, 10, 11, 13, 17, 19, 26, 33],
  speculative: [3, 5, 18, 22, 32],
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
    // The only entrance for the exhibitions: the reception where ROOH and RAAH meet in Block C,
    // through to the courtyard. The other three gates stay on file but are closed to visitors.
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
    active: false,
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
    active: false,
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
    active: false,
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
  [
    22,
    "Computationally Yours",
    "Computationally Yours (The Shape of Tomorrow)",
    "Generative art, algorithms, AI and fabrication.",
  ],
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

/**
 * Where each Interim project is shown, from the organisers' "Interim project / exhibition spaces" sheet
 * (14 December 2026), corrected from the floor plans the organisers sent on 16 December (ground, 1st,
 * 4th and 5th floors): building, floor and the room or spot. Where the two disagree, the sheet wins (Sidd's
 * call, 16 December); the plans still place the rooms within each floor.
 * Projects missing from both keep a sample room until the organisers place them. RASA is the RAS block.
 */
const SPACES: Record<number, { building: string; floor: number; room: string }> = {
  1: { building: "RAQS", floor: 0, room: "003" },
  2: { building: "RAQS", floor: 0, room: "003" },
  3: { building: "RAAH", floor: 0, room: "Courtyard, on the lawn beside RAAH" },
  4: { building: "ROOH", floor: 0, room: "Mezzanine and staircase behind the clay studio" },
  5: { building: "RAS", floor: 5, room: "504" },
  6: { building: "RAS", floor: 0, room: "003, and the outside wall" },
  7: { building: "RAS", floor: 4, room: "401, and four bamboo poles in the courtyard" },
  8: { building: "ROOH", floor: 0, room: "Wall outside the clay studio, or the ROOH–RANG bridge" },
  9: { building: "RAQS", floor: 4, room: "402" },
  10: { building: "RAQS", floor: 1, room: "1st floor landing, next to the EVS box" },
  12: { building: "RAQS", floor: 0, room: "Near 003" },
  13: { building: "RAQS", floor: 5, room: "504" },
  14: { building: "RAAH", floor: 0, room: "001" },
  15: { building: "RAS", floor: 0, room: "Dark room, and outside the ROOH clay studio" },
  16: { building: "RTA", floor: 0, room: "002" },
  17: { building: "RAQS", floor: 4, room: "4th floor wall" },
  18: { building: "RAS", floor: 5, room: "501 to 503" },
  19: { building: "RAAH", floor: 0, room: "Courtyard, beside RAAH" },
  20: { building: "ROOH", floor: 0, room: "Garden outside the ROOH foyer, and between RAAH and RIZQ" },
  21: { building: "RTA", floor: 0, room: "003" },
  // "Computationally Yours" (Ujjwal Agarwal) on the organisers' list: prints in 403, screenings in 402.
  22: { building: "RAS", floor: 4, room: "403 (prints) and 402 (screenings)" },
  23: { building: "RAQS", floor: 0, room: "003 (performance), with pieces in 403" },
  24: { building: "RAAH", floor: 0, room: "Exhibition and congregation space" },
  25: { building: "ROOH", floor: 0, room: "003, clay and plaster workshop" },
  26: { building: "RAS", floor: 0, room: "Wall opposite the paint studio" },
  27: { building: "RAS", floor: 1, room: "104" },
  29: { building: "RAS", floor: 0, room: "Reception and exhibition space, where RAQS meets RAS" },
  30: { building: "RAQS", floor: 1, room: "101" },
  31: { building: "RAQS", floor: 0, room: "Courtyard by the library" },
  32: { building: "RAQS", floor: 5, room: "506, screening room" },
  33: { building: "ROOH", floor: 0, room: "Courtyard entry wall, and a mural wall on RAQS 5th floor" },
  35: { building: "RAQS", floor: 0, room: "001" },
};

/** Where Intersections is shown: the ground floors of RTA and RANG (see supabase/migrations/20261217000001_intersections_spaces.sql). */
const INTERSECTIONS_SPACES: { n: number; title: string; fullTitle: string; oneLiner: string; buildingId: string }[] = [
  {
    n: 39,
    title: "Intersections at RTA",
    fullTitle: "Intersections, RTA ground floor",
    oneLiner: "Intersections is on the ground floor of RTA.",
    buildingId: "RTA",
  },
  {
    n: 40,
    title: "Intersections at RANG",
    fullTitle: "Intersections, RANG ground floor",
    oneLiner: "Intersections is on the ground floor of RANG.",
    buildingId: "RANG",
  },
];

export const PROJECTS: Project[] = (
  (() => {
    const perBuilding: Record<string, number> = {};
    return RAW.map(([n, title, fullTitle, oneLiner]) => {
      const placed = SPACES[n];
      const buildingId = placed?.building ?? sampleBuilding(n);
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
        // Unplaced projects get a sample ground-floor room: 001, 002 and so on.
        room: placed?.room ?? `0${String(perBuilding[buildingId]).padStart(2, "0")}`,
        floor: placed?.floor ?? 0,
        roomConfirmed: !!placed,
        stepFree: !placed || placed.floor === 0 || !!BUILDINGS.find((b) => b.id === buildingId)?.hasLift,
        brief: BRIEFS[n] ?? null,
      };
    });
  })() as Project[]
)
  .concat(
    // Interlude's classes: no rooms allocated yet, so visitors see the building only.
    INTERLUDE.map((p) => ({
      ...p,
      id: `p${p.n}`,
      room: "",
      floor: 0,
      roomConfirmed: false,
      stepFree: true,
      exhibition: "interlude" as const,
    })),
  )
  .concat(
    // Intersections has no project list in the catalog yet, so its visitors are guided to where the show
    // is hung: the ground floors of RTA and RANG. Each is a stop on the route, not a student project.
    INTERSECTIONS_SPACES.map((p) => ({
      ...p,
      id: `p${p.n}`,
      clusters: [],
      room: "",
      floor: 0,
      roomConfirmed: false,
      stepFree: true,
      brief: null,
      exhibition: "intersections" as const,
    })),
  );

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
    clusters: ["memory"],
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

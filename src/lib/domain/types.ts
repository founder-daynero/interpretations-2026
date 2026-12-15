/**
 * Core domain types shared by the visitor app, the team admin and the database layer.
 * Campus coordinates are in "plan units": the ground floor plan traced into the prototype,
 * where one unit is roughly one metre. `Settings.metresPerUnit` corrects this once a real
 * site measurement is known.
 */
import type { ExhibitionId } from "./exhibitions";

/**
 * Interim's seven journeys ("Choose your journey"): the organisers' edit of the sign-up book's original
 * clusters. Each project carries one to three. They replaced the 14 disciplines on 14 December 2026; the
 * colour coding, icons and map work the same way on the new set.
 */
export const CLUSTER_IDS = ["climate", "perf", "memory", "sound", "image", "place", "speculative"] as const;
export type ClusterId = (typeof CLUSTER_IDS)[number];

export interface Cluster {
  id: ClusterId;
  /** The journey as shown on the interest picker and filters. */
  name: string;
  /** Other words people search for, such as "HCI, UX, tangible interfaces". Matched by the map's find box. */
  official: string;
  blurb: string;
  color: string;
}

export interface Point {
  x: number;
  z: number;
}

export interface Building {
  id: string;
  name: string;
  /** Centre of the footprint in plan units. */
  x: number;
  z: number;
  /** Footprint width (along x) and depth (along z) in plan units. */
  w: number;
  d: number;
  /** Rotation around the vertical axis in radians. */
  rotation: number;
  /** Height of the 3D block in plan units. */
  height: number;
  /** Floors above the ground floor (every SMI block has ground plus floors 1 to 5). */
  upperFloors: number;
  hasLift: boolean;
}

export interface Gate {
  id: string;
  name: string;
  /** Walking path from the gate into the courtyard; path[0] is the gate itself. */
  path: Point[];
  /** False while the gate is a guess from the plan rather than confirmed on site. */
  confirmed: boolean;
  active: boolean;
}

export interface Project {
  /** Number in the sign-up book (1 to 35). */
  n: number;
  /** Stable id, "p" + n. */
  id: string;
  title: string;
  fullTitle: string;
  oneLiner: string;
  clusters: ClusterId[];
  buildingId: string;
  room: string;
  /** 0 = ground floor, up to 5. Rooms are numbered by floor: 501 is on floor 5. */
  floor: number;
  /** False until organisers confirm the room. Visitors then see the building only. */
  roomConfirmed: boolean;
  stepFree: boolean;
  /** Mascot artwork from the branding class; null shows a generated placeholder. */
  mascotUrl?: string | null;
  /** Instagram poster; null until the branding class delivers templates. */
  posterUrl?: string | null;
  /** Where the room's door is in the 360° footage, pinned from the team dashboard. Null until pinned. */
  roomPin?: RoomPin | null;
  /** Which of the three shows it is in; missing means Interim, like the first 35. */
  exhibition?: ExhibitionId | null;
  /** The class brief its artists and facilitators wrote. Null until the content sheet has one. */
  brief?: ProjectBrief | null;
}

/** A class brief from the content sheet, as the artists and facilitators wrote it. */
export interface ProjectBrief {
  facilitators: { name: string; practice: string; bio: string }[];
  /** The title on the wall, which can differ from the sign-up title (Residue for Imagine, a Sound). */
  exhibitTitle: string;
  /** The poster abstract, about 150 words. Can be empty. */
  abstract: string;
  keywords: string[];
  /** Practice, mediums and modes, about 50 words. */
  medium: string;
  /** How it came together, up to 200 words. */
  reflection: string;
}

/** A room's door, pinned by standing at it in street view. */
export interface RoomPin {
  /** Walk video id, e.g. "ras-2". */
  walk: string;
  /** Seconds into that video: the stop nearest the door. */
  t: number;
  /** That stop on the campus plan, in plan units. */
  x: number;
  z: number;
  /** The way you faced the door: a plan bearing in radians, atan2(dz, dx). */
  heading: number;
  /** Building and floor of that footage. A pin that no longer matches the project's room is ignored. */
  building: string;
  floor: number;
}

/** The project's pin, if it still matches the project's building and floor. */
export function currentPin(p: Pick<Project, "roomPin" | "buildingId" | "floor">): RoomPin | null {
  const pin = p.roomPin;
  return pin && pin.building === p.buildingId && pin.floor === p.floor ? pin : null;
}

export interface CampusEvent {
  id: string;
  title: string;
  description: string;
  /** ISO timestamp with offset. */
  startsAt: string;
  durationMin: number;
  buildingId: string;
  room: string;
  clusters: ClusterId[];
  projectN: number | null;
  cancelled: boolean;
}

/** One 360° take inside a zone, e.g. one floor of a building. */
export interface MediaClip {
  /** Shown on the picker, e.g. "Ground floor" or "Stairs, ground to 1st". */
  label: string;
  /** Equirectangular (2:1) JPEG or MP4. */
  url: string;
  kind: "image" | "video";
}

/** A 3D scan / 360 video zone shown in confusing areas. */
export interface MediaZone {
  id: string;
  name: string;
  buildingId: string;
  why: string;
  /** Equirectangular 360 still or video URL; null shows the placeholder. */
  panoUrl: string | null;
  panoKind: "image" | "video" | null;
  /** Gaussian splat (.ply / .splat / .spz) URL; null shows the placeholder. */
  splatUrl: string | null;
  /** Per-floor 360° takes. When set, the viewer shows a picker and uses these instead of panoUrl. */
  clips: MediaClip[];
}

export interface Settings {
  /** Metres per plan unit. 1 until Sidd provides a real measurement. */
  metresPerUnit: number;
  /** Average walking pace in a crowded show, metres per minute. */
  walkMetresPerMinute: number;
  /** Extra minutes per floor climbed (stairs or lift). */
  minutesPerFloor: number;
  /** Minutes spent at each project. */
  visitMinutes: number;
  /** Opening and closing time, "HH:MM" in the show's time zone. */
  opensAt: string;
  closesAt: string;
  timeZone: string;
  /** Minimum minutes between a visitor's gate scan and their first badge (anti scan-and-leave). */
  minMinutesGateToBadge: number;
  /** Minimum seconds between two badge collections by one visitor. */
  minSecondsBetweenBadges: number;
  /** Strength of the footfall balance in curation (0 = interests only). 1.5 keeps all 35 within ~22% in simulation. */
  fairnessLambda: number;
}

export interface Catalog {
  clusters: Cluster[];
  buildings: Building[];
  gates: Gate[];
  projects: Project[];
  events: CampusEvent[];
  zones: MediaZone[];
  settings: Settings;
}

export type Preference = "love" | "like" | "skip";
export type Preferences = Partial<Record<ClusterId, Preference>>;

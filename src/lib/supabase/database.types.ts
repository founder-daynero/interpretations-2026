/**
 * Row shapes for the tables the app reads. Hand-written to match supabase/migrations; once the
 * Supabase project is linked these can be regenerated with `supabase gen types typescript`.
 */
import type { ProjectBrief, RoomPin } from "@/lib/domain/types";

export interface ClusterRow {
  id: string;
  name: string;
  official: string;
  blurb: string;
  color: string;
  sort: number;
}
export interface BuildingRow {
  id: string;
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  rotation: number;
  height: number;
  upper_floors: number;
  has_lift: boolean;
}
export interface GateRow {
  id: string;
  name: string;
  path: { x: number; z: number }[];
  confirmed: boolean;
  active: boolean;
}
export interface ProjectRow {
  n: number;
  id: string;
  title: string;
  full_title: string;
  one_liner: string;
  building_id: string;
  room: string;
  floor: number;
  room_confirmed: boolean;
  step_free: boolean;
  mascot_url: string | null;
  poster_url: string | null;
  /** Where the room's door is in the 360° footage; see Project.roomPin. */
  room_pin: RoomPin | null;
  /** interim, intersections or interlude; added by the exhibitions migration. */
  exhibition?: string;
  /** The class brief, added by the project_briefs migration. */
  brief?: ProjectBrief | null;
  project_clusters?: { cluster_id: string }[];
}
export interface EventRow {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  duration_min: number;
  building_id: string;
  room: string;
  clusters: string[];
  project_n: number | null;
  cancelled: boolean;
}
export interface MediaZoneRow {
  id: string;
  name: string;
  building_id: string;
  why: string;
  pano_url: string | null;
  pano_kind: "image" | "video" | null;
  splat_url: string | null;
  clips: unknown;
}

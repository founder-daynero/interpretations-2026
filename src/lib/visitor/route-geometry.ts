import { buildingPoint, door, projectPosition, type Placed } from "@/lib/domain/campus";
import type { Plan } from "@/lib/domain/routing";
import type { Building, Catalog, Point } from "@/lib/domain/types";
import { BRAND, clusterColour } from "@/lib/theme";

/** Polyline for one leg, following the walking model: out through a door, across, in through a door. */
export function legPoints(a: Placed, b: Placed, buildings: Building[]): Point[] {
  if (a.buildingId && a.buildingId === b.buildingId) return [a, b];
  const ba = a.buildingId ? buildings.find((x) => x.id === a.buildingId) : undefined;
  const bb = b.buildingId ? buildings.find((x) => x.id === b.buildingId) : undefined;
  return [a, ...(ba ? [door(ba)] : []), ...(bb ? [door(bb)] : []), b];
}

export interface RouteStopPoint extends Placed {
  index: number;
  kind: "project" | "event";
  id: string;
  label: string;
  /** The stop's cluster colour (a project's first discipline), the same as on its project tile. */
  color: string;
}

export function routeGeometry(plan: Plan, from: Placed, catalog: Pick<Catalog, "projects" | "buildings">) {
  const stops: RouteStopPoint[] = plan.stops.map((s, i) =>
    s.kind === "project"
      ? {
          ...projectPosition(s.project, catalog),
          index: i + 1,
          kind: "project",
          id: s.project.id,
          label: s.project.title,
          color: clusterColour(s.project.clusters[0] ?? ""),
        }
      : {
          ...buildingPoint(s.event.buildingId, catalog.buildings),
          index: i + 1,
          kind: "event",
          id: s.event.id,
          label: s.event.title,
          color: BRAND.black,
        },
  );
  const legs: Point[][] = [];
  let here = from;
  for (const s of stops) {
    legs.push(legPoints(here, s, catalog.buildings));
    here = s;
  }
  return { stops, legs };
}

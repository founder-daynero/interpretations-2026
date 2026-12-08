import { describe, expect, it } from "vitest";
import { BUILDINGS, SETTINGS } from "@/lib/domain/seed";
import { pinOfDoor, stairFoot, walkSteps } from "@/lib/streetview/doors";
import { ROOM_DOORS } from "@/lib/streetview/rooms.data";
import {
  buildStops,
  buildWalks,
  NOT_YET_LINKED,
  nearestStop,
  OUTDOORS,
  pinnedStop,
  routeGraph,
  routeTo,
} from "@/lib/streetview/walks";

describe("room doors", () => {
  const walks = buildWalks(BUILDINGS, SETTINGS.metresPerUnit);
  const stops = buildStops(walks);
  const graph = routeGraph(stops);
  const start = nearestStop(stops, { x: 0, z: 0 }, OUTDOORS, 0)!;

  it("every door sits on a filmed walk of its own floor", () => {
    for (const d of ROOM_DOORS) {
      const w = walks.find((x) => x.id === d.walk);
      expect(w, `${d.buildingId} ${d.room}`).toBeDefined();
      expect(w!.floor, `${d.buildingId} ${d.room}`).toBe(d.floor);
      expect(String(d.floor)).toBe(d.room[0]);
    }
  });

  it("routes from the courtyard reach the door, or the stairs when its floor isn't joined yet", () => {
    for (const d of ROOM_DOORS) {
      const goal = pinnedStop(stops, pinOfDoor(d, walks)!)!;
      const { end } = walkSteps(routeTo(graph, stops, goal), start);
      if (NOT_YET_LINKED.includes(d.walk)) {
        const foot = stairFoot(stops, graph, d.buildingId)!;
        expect(walkSteps(routeTo(graph, stops, foot), start).end.id, `${d.buildingId} ${d.room}`).toBe(foot.id);
      } else expect(end.id, `${d.buildingId} ${d.room}`).toBe(goal.id);
    }
  });
});

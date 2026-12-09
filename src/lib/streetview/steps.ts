import { OUTDOORS, type Leg } from "./walks";

const floorLong = (f: number) => (f === 0 ? "Ground floor" : `Floor ${f}`);

/** One leg of a route in words: "Take the lift down to the ground floor", "Out to the courtyard", "Into RIZQ". */
export function legText(l: Leg, prev: string, c: { buildingName: (id: string) => string }, prevFloor?: number): string {
  if (l.kind === "lift") {
    const ride = `lift ${l.toFloor! < l.floor ? "down" : "up"} to ${floorLong(l.toFloor!).toLowerCase()}`;
    return l.buildingId !== prev ? `Into ${c.buildingName(l.buildingId)}, ${ride}` : `Take the ${ride}`;
  }
  if (l.buildingId === OUTDOORS) return prev === OUTDOORS ? "Cross the courtyard" : "Out to the courtyard";
  if (l.buildingId !== prev) return `Into ${c.buildingName(l.buildingId)}`;
  // A walk that changes floor goes up or down a filmed staircase.
  if (prevFloor !== undefined && l.floor !== prevFloor)
    return `${l.floor > prevFloor ? "Up" : "Down"} the stairs to ${floorLong(l.floor).toLowerCase()}`;
  return l.floor === 0 ? "Along the ground floor" : `Along floor ${l.floor}`;
}

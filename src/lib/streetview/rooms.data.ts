/**
 * Classroom doors found in the 360° walks by reading the room plates (RANG numbers are red, RTA
 * green, ROOH gold). `t` is seconds into the walk at the frame where the plate was nearest; `at` is the
 * door's place across the 360° picture (0 = left edge), as in DOORS. A route to a room ends here with
 * the door in view. Read from the footage on 8 Dec; RAS, RAQS, RIZQ and RAAH have no walks to read yet.
 */
export interface RoomDoor {
  buildingId: string;
  room: string;
  floor: number;
  walk: string;
  t: number;
  at: number;
  /** Where the room plate sits in the door photo (public/doors/<building>-<room>.jpg), in % across and down. */
  plate?: [number, number];
}

export const ROOM_DOORS: RoomDoor[] = [
  { buildingId: "RANG", room: "101", floor: 1, walk: "rang-1", t: 61.0, at: 0.5, plate: [54.0, 35.6] },
  { buildingId: "RANG", room: "102", floor: 1, walk: "rang-1", t: 61.0, at: 0.771, plate: [48.8, 34.2] },
  { buildingId: "RANG", room: "105", floor: 1, walk: "rang-1", t: 39.0, at: 0.069, plate: [57.8, 32.1] },
  { buildingId: "RANG", room: "204", floor: 2, walk: "rang-2", t: 46.0, at: 0.335, plate: [57.1, 33.6] },
  { buildingId: "RANG", room: "205", floor: 2, walk: "rang-2", t: 62.0, at: 0.583, plate: [60.6, 32.1] },
  { buildingId: "RANG", room: "206", floor: 2, walk: "rang-2", t: 64.0, at: 0.596, plate: [58.5, 31.8] },
  { buildingId: "RANG", room: "207", floor: 2, walk: "rang-2", t: 31.0, at: 0.618, plate: [42.8, 30.2] },
  { buildingId: "RANG", room: "303", floor: 3, walk: "rang-3", t: 20.0, at: 0.466, plate: [38.8, 32.6] },
  { buildingId: "RANG", room: "304", floor: 3, walk: "rang-3", t: 7.0, at: 0.658, plate: [41.0, 33.9] },
  { buildingId: "RANG", room: "305", floor: 3, walk: "rang-3", t: 0.0, at: 0.837, plate: [49.9, 31.4] },
  { buildingId: "RANG", room: "306", floor: 3, walk: "rang-3", t: 34.0, at: 0.855, plate: [56.0, 35.0] },
  { buildingId: "RANG", room: "401", floor: 4, walk: "rang-4", t: 11.0, at: 0.096, plate: [54.3, 29.9] },
  { buildingId: "RANG", room: "402", floor: 4, walk: "rang-4", t: 40.0, at: 0.307, plate: [58.8, 32.9] },
  { buildingId: "RANG", room: "403", floor: 4, walk: "rang-4", t: 53.0, at: 0.641, plate: [56.3, 33.0] },
  { buildingId: "RANG", room: "404", floor: 4, walk: "rang-4", t: 56.0, at: 0.575, plate: [61.2, 31.2] },
  { buildingId: "RANG", room: "405", floor: 4, walk: "rang-4", t: 28.0, at: 0.611, plate: [41.2, 31.2] },
  { buildingId: "RANG", room: "501", floor: 5, walk: "rang-5", t: 59.0, at: 0.133, plate: [58.0, 33.9] },
  { buildingId: "RANG", room: "503", floor: 5, walk: "rang-5", t: 2.0, at: 0.784, plate: [47.1, 31.5] },
  { buildingId: "RANG", room: "507", floor: 5, walk: "rang-5", t: 36.0, at: 0.893, plate: [55.7, 34.3] },
  { buildingId: "ROOH", room: "002", floor: 0, walk: "rooh-g", t: 40.0, at: 0.974, plate: [39.9, 30.1] },
  { buildingId: "ROOH", room: "101", floor: 1, walk: "rooh-1", t: 44.0, at: 0.195 },
  { buildingId: "ROOH", room: "102", floor: 1, walk: "rooh-1", t: 57.0, at: 0.72, plate: [47.4, 30.2] },
  { buildingId: "ROOH", room: "103", floor: 1, walk: "rooh-stairs-1", t: 36.0, at: 0.452, plate: [48.5, 31.5] },
  { buildingId: "ROOH", room: "301", floor: 3, walk: "rooh-3", t: 21.0, at: 0.786, plate: [39.4, 32.6] },
  { buildingId: "ROOH", room: "303", floor: 3, walk: "rooh-3", t: 68.0, at: 0.56, plate: [56.3, 31.6] },
  { buildingId: "ROOH", room: "402", floor: 4, walk: "rooh-4", t: 2.0, at: 0.868, plate: [49.9, 30.9] },
  { buildingId: "ROOH", room: "403", floor: 4, walk: "rooh-4", t: 7.0, at: 0.021, plate: [56.4, 25.4] },
  { buildingId: "ROOH", room: "404", floor: 4, walk: "rooh-4", t: 42.0, at: 0.593 },
  { buildingId: "ROOH", room: "503", floor: 5, walk: "rooh-5", t: 24.0, at: 0.331 },
  { buildingId: "ROOH", room: "504", floor: 5, walk: "rooh-5", t: 3.0, at: 0.856, plate: [33.6, 28.1] },
  { buildingId: "RTA", room: "003", floor: 0, walk: "rang-g", t: 18.0, at: 0.791, plate: [42.9, 31.3] },
  { buildingId: "RTA", room: "201", floor: 2, walk: "rta-2", t: 12.0, at: 0.628, plate: [42.0, 36.7] },
  { buildingId: "RTA", room: "202", floor: 2, walk: "rta-2", t: 9.0, at: 0.757, plate: [45.2, 31.3] },
  { buildingId: "RTA", room: "204", floor: 2, walk: "rta-2", t: 0.0, at: 0.084 },
  { buildingId: "RTA", room: "205", floor: 2, walk: "rta-2", t: 0.0, at: 0.15, plate: [55.3, 31.0] },
  { buildingId: "RTA", room: "301", floor: 3, walk: "rta-3", t: 28.0, at: 0.546, plate: [49.4, 34.2] },
  { buildingId: "RTA", room: "303", floor: 3, walk: "rta-3", t: 39.0, at: 0.749, plate: [50.2, 33.7] },
  { buildingId: "RTA", room: "304", floor: 3, walk: "rta-3", t: 17.0, at: 0.79, plate: [45.8, 31.4] },
  { buildingId: "RTA", room: "305", floor: 3, walk: "rta-3", t: 17.0, at: 0.798, plate: [44.3, 31.2] },
  { buildingId: "RTA", room: "307", floor: 3, walk: "rta-3", t: 13.0, at: 0.974, plate: [50.8, 32.6] },
  { buildingId: "RTA", room: "401", floor: 4, walk: "rta-4", t: 13.0, at: 0.733, plate: [39.4, 29.6] },
  { buildingId: "RTA", room: "402", floor: 4, walk: "rta-4", t: 9.0, at: 0.771, plate: [45.8, 31.5] },
  { buildingId: "RTA", room: "404", floor: 4, walk: "rta-4", t: 27.0, at: 0.141, plate: [62.6, 35.2] },
  { buildingId: "RTA", room: "405", floor: 4, walk: "rta-4", t: 28.0, at: 0.293, plate: [50.0, 33.2] },
  { buildingId: "RTA", room: "504", floor: 5, walk: "rang-5", t: 93.0, at: 0.567 },
  { buildingId: "RTA", room: "505", floor: 5, walk: "rang-5", t: 88.0, at: 0.964 },
];

/** The door of `room` in `buildingId`, if it was found in the footage. */
export function roomDoor(buildingId: string, room: string): RoomDoor | undefined {
  const r = room.trim().replace(/^0+(?=\d{3})/, "");
  return ROOM_DOORS.find((d) => d.buildingId === buildingId && d.room === r);
}

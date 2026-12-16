/**
 * Where each Interim project sits on the campus plan, from the organisers' floor plans (16 December 2026).
 * Ground floor spots are where each project's label sits on the ground plan, fitted to the map by the seven
 * building centres; upper floor spots are the room's place within its block on the 1st, 4th and 5th floor
 * sheets (top block RAQS, bottom block RAS). Good to a metre or two.
 *
 * A spot counts only while the project is still in the building and on the floor it was drawn for, so a
 * team that moves its project in the admin falls back to the grid until it pins its door in street view.
 * Spots are kept inside the building's outline, so the routes still end at that building: pieces out on
 * the lawn (Miniverse, Neighbourhood Histories, Colours That Resist) sit at the wall nearest their spot.
 */
export interface PlanSpot {
  building: string;
  floor: number;
  x: number;
  z: number;
}

export const PLAN_SPOTS: Record<number, PlanSpot> = {
  // RAQS, ground floor
  1: { building: "RAQS", floor: 0, x: -13.5, z: -15.3 },
  2: { building: "RAQS", floor: 0, x: -12.2, z: -14.5 },
  12: { building: "RAQS", floor: 0, x: -3.9, z: -16.1 },
  23: { building: "RAQS", floor: 0, x: -8.8, z: -13.5 },
  31: { building: "RAQS", floor: 0, x: -0.3, z: -11.2 },
  35: { building: "RAQS", floor: 0, x: 1.6, z: -16.9 },
  // RAQS, upper floors
  10: { building: "RAQS", floor: 1, x: -3.5, z: -16.2 },
  30: { building: "RAQS", floor: 1, x: 0.7, z: -16.1 },
  5: { building: "RAS", floor: 5, x: 8.3, z: -11.9 },
  9: { building: "RAQS", floor: 4, x: -3.5, z: -10.6 },
  32: { building: "RAQS", floor: 5, x: -9.6, z: -19.1 },
  // RAS, ground floor
  6: { building: "RAS", floor: 0, x: 7.9, z: -14.6 },
  15: { building: "RAS", floor: 0, x: 13.7, z: -1.8 },
  26: { building: "RAS", floor: 0, x: 17.4, z: -1.2 },
  29: { building: "RAS", floor: 0, x: 5.7, z: -9.2 },
  // RAS, upper floors
  27: { building: "RAS", floor: 1, x: 6.8, z: -7.8 },
  7: { building: "RAS", floor: 4, x: 17.4, z: -10.9 },
  17: { building: "RAQS", floor: 4, x: -6.5, z: -17.6 },
  22: { building: "RAS", floor: 4, x: 13.7, z: -5.4 },
  13: { building: "RAQS", floor: 5, x: -2.3, z: -15.6 },
  18: { building: "RAS", floor: 5, x: 16.8, z: -7.5 },
  // RTA
  16: { building: "RTA", floor: 0, x: -31.2, z: -24.0 },
  21: { building: "RTA", floor: 0, x: -23.5, z: -17.8 },
  // ROOH
  4: { building: "ROOH", floor: 0, x: -10.9, z: 7.9 },
  8: { building: "ROOH", floor: 0, x: -18.3, z: 13.5 },
  20: { building: "ROOH", floor: 0, x: -1.6, z: 1.5 },
  25: { building: "ROOH", floor: 0, x: -15.8, z: 12.7 },
  33: { building: "ROOH", floor: 0, x: -6.2, z: 12.2 },
  // RAAH, and the lawn beside it
  3: { building: "RAAH", floor: 0, x: 6.7, z: 1.5 },
  14: { building: "RAAH", floor: 0, x: 5.6, z: 8.9 },
  19: { building: "RAAH", floor: 0, x: 3.7, z: 1.5 },
  24: { building: "RAAH", floor: 0, x: 3.9, z: 13.1 },
};

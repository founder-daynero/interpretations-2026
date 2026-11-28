import { describe, expect, it } from "vitest";
import { earnedSpecials, points } from "@/lib/domain/badges";

describe("badges", () => {
  it("awards journey's end when all picks are collected", () => {
    expect(
      earnedSpecials({ collected: ["p1", "p2"], picks: ["p1", "p2"], attendedEvents: 0, shared: false }, 35),
    ).toEqual(["journey"]);
  });
  it("counts points without double counting repeat taps", () => {
    expect(points({ collected: ["p1", "p1"], picks: [], attendedEvents: 1, shared: true }, 35)).toBe(
      100 + 25 + 50 + 250,
    );
  });
});

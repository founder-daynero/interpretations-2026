import { describe, expect, it } from "vitest";
import { earnedSpecials, points } from "@/lib/domain/badges";

const IDS = Array.from({ length: 35 }, (_, i) => `p${i + 1}`);

describe("badges", () => {
  it("awards journey's end when all picks are collected", () => {
    expect(
      earnedSpecials({ collected: ["p1", "p2"], picks: ["p1", "p2"], attendedEvents: 0, shared: false }, IDS),
    ).toEqual(["journey"]);
  });
  it("counts points without double counting repeat taps", () => {
    expect(points({ collected: ["p1", "p1"], picks: [], attendedEvents: 1, shared: true }, IDS)).toBe(100 + 25 + 50);
  });
  it("awards Completionist for every exhibit, without needing the branding crew's badge", () => {
    const exhibits = IDS.filter((id) => id !== "p34");
    expect(earnedSpecials({ collected: exhibits, picks: [], attendedEvents: 0, shared: false }, IDS)).toEqual(["all"]);
  });
  it("awards Behind the scenes for the branding crew's QR, and nothing for sharing alone", () => {
    expect(earnedSpecials({ collected: ["p34"], picks: [], attendedEvents: 0, shared: true }, IDS)).toEqual(["bts"]);
  });
});

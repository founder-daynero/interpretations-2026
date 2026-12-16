import { describe, expect, it } from "vitest";
import { SEED_CATALOG as cat } from "@/lib/domain/seed";
import { BTS_PROJECT_ID } from "@/lib/domain/badges";
import { composePostcard } from "@/lib/postcard/compose";
import { postcardSeen } from "@/lib/visitor/postcard";

const [a, b, c, d] = cat.projects.filter((p) => p.id !== BTS_PROJECT_ID);
const base = {
  token: "0".repeat(24),
  collected: new Set<string>(),
  exhibition: "interim",
  interests: [] as string[],
  name: null,
  date: "18 December 2026",
  gate: null,
};

describe("postcard", () => {
  it("takes badges (QR or NFC) and projects marked done, once each, without the crew badge", () => {
    expect(postcardSeen({ collected: [a.id, BTS_PROJECT_ID], done: [b.id, a.id] })).toEqual([a.id, b.id]);
  });

  it("shows only the projects the visitor saw, not the rest of their plan", () => {
    const pc = composePostcard(cat, { ...base, seen: [a.id, c.id, "nope"], collected: new Set([c.id]) });
    expect(pc.stops.map((s) => s.n)).toEqual([a.n, c.n]);
    expect(pc.stops.map((s) => s.collected)).toEqual([false, true]);
    expect(pc.badges.map((m) => m.n)).toEqual([a.n, c.n]);
    expect(pc.collected).toBe(1);
    expect(pc.stops.some((s) => s.n === b.n || s.n === d.n)).toBe(false);
  });

  it("is personal: name, show, buildings and the journey most stops belong to", () => {
    const pc = composePostcard(cat, { ...base, seen: [a.id, b.id], name: "Asha" });
    expect(pc.name).toBe("Asha");
    expect(pc.exhibition).toBe("Interim");
    expect(pc.buildings).toBe(new Set([a.buildingId, b.buildingId]).size);
    const top = cat.clusters.find((k) => k.id === a.clusters[0])?.name;
    expect(pc.topJourney).toBe(top);
  });

  it("is blank until the visitor sees something", () => {
    const pc = composePostcard(cat, { ...base, seen: [] });
    expect(pc.stops).toEqual([]);
    expect(pc.topJourney).toBeNull();
  });
});

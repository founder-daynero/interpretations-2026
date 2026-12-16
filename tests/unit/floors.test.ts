import { describe, expect, it } from "vitest";
import { floorFromRoom, floorName, roomLabel } from "@/lib/domain/campus";

describe("floors from room numbers", () => {
  it("reads the floor from the first digit: 501 is the first room on the 5th floor", () => {
    expect(floorFromRoom("501")).toBe(5);
    expect(floorFromRoom("509")).toBe(5);
    expect(floorFromRoom("101")).toBe(1);
    expect(floorFromRoom("307")).toBe(3);
    expect(floorFromRoom(" RANG 504 ")).toBe(5);
  });
  it("puts ground-floor rooms on floor 0", () => {
    expect(floorFromRoom("001")).toBe(0);
    expect(floorFromRoom("G01")).toBe(0);
    expect(floorFromRoom("RANG 001")).toBe(0);
  });
  it("leaves rooms that aren't plain room numbers alone", () => {
    expect(floorFromRoom("Main stage")).toBeNull();
    expect(floorFromRoom("5011")).toBeNull();
    expect(floorFromRoom("")).toBeNull();
  });
  it("names floors the way the building counts them", () => {
    expect(floorName(0)).toBe("ground floor");
    expect(floorName(5)).toBe("floor 5");
  });
});

describe("room labels on project cards", () => {
  it("say Room and the number for a numbered room, and the spot up to its first comma otherwise", () => {
    expect(roomLabel("402")).toBe("Room 402");
    expect(roomLabel("403, faculty room")).toBe("Room 403");
    expect(roomLabel("Terrace")).toBe("Terrace");
    expect(roomLabel("Courtyard, beside RAAH")).toBe("Courtyard");
  });
});

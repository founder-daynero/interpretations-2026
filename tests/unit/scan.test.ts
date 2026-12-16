import { describe, expect, it } from "vitest";
import { tagPath } from "@/lib/visitor/scan";

describe("tagPath", () => {
  const live = "https://interpretations2026.srishtimanipalinstitute.in";
  it("accepts badge tags and gate signs on the college server", () => {
    expect(tagPath(`${live}/t/3fa9c01b22d4e5f6`)).toBe("/t/3fa9c01b22d4e5f6");
    expect(tagPath(`${live}/g/rooh`)).toBe("/g/rooh");
    expect(tagPath(` ${live}/g/rooh/ `)).toBe("/g/rooh");
  });
  it("accepts the page's own host and the project's Vercel previews", () => {
    expect(tagPath("http://localhost:3100/t/abc", "localhost:3100")).toBe("/t/abc");
    expect(tagPath("https://interpretations-2026.vercel.app/t/abc")).toBe("/t/abc");
  });
  it("refuses other websites, other paths and plain text", () => {
    expect(tagPath("https://example.com/t/abc")).toBeNull();
    expect(tagPath("https://evil-interpretations-2026.vercel.app.example.com/t/abc")).toBeNull();
    expect(tagPath(`${live}/admin`)).toBeNull();
    expect(tagPath(`${live}/t/abc/extra`)).toBeNull();
    expect(tagPath(`${live}/t/a%20b`)).toBeNull();
    expect(tagPath("javascript:alert(1)")).toBeNull();
    expect(tagPath("hello")).toBeNull();
  });
});

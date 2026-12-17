import { afterEach, describe, expect, it, vi } from "vitest";
import { LIVE_ORIGIN } from "@/lib/env";
import { publicOrigin } from "@/lib/origin";
import { safeNext } from "@/lib/safe-redirect";

const LIVE = "interpretations2026.srishtimanipalinstitute.in";

describe("publicOrigin", () => {
  it("uses the forwarded host and protocol from the proxy", () => {
    const h = new Headers({
      host: "0.0.0.0:3000",
      "x-forwarded-host": LIVE,
      "x-forwarded-proto": "https",
    });
    expect(publicOrigin(h)).toBe(`https://${LIVE}`);
  });
  it("falls back to the Host header, https unless it is local", () => {
    expect(publicOrigin(new Headers({ host: LIVE }))).toBe(`https://${LIVE}`);
    expect(publicOrigin(new Headers({ host: "localhost:3000" }))).toBe("http://localhost:3000");
  });
  afterEach(() => vi.unstubAllEnvs());
  it("accepts this project's Vercel previews, only when running on Vercel", () => {
    const host = "interpretations-2026-git-fix-secu-1f5a40-founder-7126s-projects.vercel.app";
    expect(publicOrigin(new Headers({ host }))).toBe(LIVE_ORIGIN);
    vi.stubEnv("VERCEL", "1");
    expect(publicOrigin(new Headers({ host }))).toBe(`https://${host}`);
    expect(publicOrigin(new Headers({ host: "interpretations-2026-evil.vercel.app" }))).toBe(LIVE_ORIGIN);
  });
  it("treats the container's internal 0.0.0.0 address as the live site", () => {
    expect(publicOrigin(new Headers({ host: "0.0.0.0:3000" }))).toBe(LIVE_ORIGIN);
  });
  it("never believes a forged X-Forwarded-Host", () => {
    const h = new Headers({ host: LIVE, "x-forwarded-host": "evil.example" });
    expect(publicOrigin(h)).toBe(LIVE_ORIGIN);
    expect(publicOrigin(new Headers({ host: "evil.example" }))).toBe(LIVE_ORIGIN);
    expect(publicOrigin(new Headers({ host: "interpretations-2026.vercel.app.evil.example" }))).toBe(LIVE_ORIGIN);
  });
});

describe("safeNext", () => {
  const origin = `https://${LIVE}`;
  it("keeps paths on this site, with their query and hash", () => {
    expect(safeNext("/account", origin)).toBe("/account");
    expect(safeNext("/admin?msg=hi#top", origin)).toBe("/admin?msg=hi#top");
    expect(safeNext("/projects/12", origin)).toBe("/projects/12");
  });
  it("refuses other sites, however they are spelled", () => {
    for (const bad of [
      "/\\evil.example",
      "/%5Cevil.example",
      "//evil.example",
      "///evil.example",
      "https://evil.example",
      "http://evil.example/account",
      "javascript:alert(1)",
      "evil.example",
      "/\tevil.example",
      "/%09/evil.example",
      "%2F%2Fevil.example",
    ])
      expect(safeNext(bad, origin), bad).toBe("/");
  });
  it("uses the fallback when there is nothing to go back to", () => {
    expect(safeNext(null, origin)).toBe("/");
    expect(safeNext("", origin, "/account")).toBe("/account");
    expect(safeNext("%E0%A4%A", origin)).toBe("/");
  });
});

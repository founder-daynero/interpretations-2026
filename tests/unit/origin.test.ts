import { describe, expect, it } from "vitest";
import { publicOrigin } from "@/lib/origin";

describe("publicOrigin", () => {
  it("uses the forwarded host and protocol from the proxy", () => {
    const h = new Headers({
      host: "0.0.0.0:3000",
      "x-forwarded-host": "show.example.in",
      "x-forwarded-proto": "https",
    });
    expect(publicOrigin(h)).toBe("https://show.example.in");
  });
  it("falls back to the Host header, https unless it is local", () => {
    expect(publicOrigin(new Headers({ host: "show.example.in" }))).toBe("https://show.example.in");
    expect(publicOrigin(new Headers({ host: "localhost:3000" }))).toBe("http://localhost:3000");
  });
});

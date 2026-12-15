import { describe, expect, it } from "vitest";
import { buildPostcardEmail } from "@/lib/postcard/email";
import type { PostcardData } from "@/lib/postcard/types";

const card: PostcardData = {
  token: "a".repeat(24),
  email: "v@example.com",
  date: "18 December 2026",
  gate: "Main gate",
  stops: [
    { n: 1, title: "Sound <Garden>", building: "RIZQ", collected: true },
    { n: 2, title: "Paper Cities", building: "RAAH", collected: false },
  ],
  badges: [
    { n: 1, title: "Sound <Garden>", image: "/mascots/card/1.png" },
    { n: 2, title: "Paper Cities", image: "data:image/svg+xml;base64,AA==" },
  ],
};

describe("postcard email", () => {
  it("links the image and online page, and escapes titles", () => {
    const m = buildPostcardEmail(card, "https://example.org/");
    expect(m.html).toContain(`https://example.org/postcard/${card.token}/card`);
    expect(m.html).toContain(`https://example.org/postcard/${card.token}"`);
    expect(m.html).toContain("Sound &lt;Garden&gt;");
    expect(m.html).not.toContain("<Garden>");
    expect(m.text).toContain("1. Sound <Garden> (RIZQ), badge collected");
    expect(m.text).toContain("You collected 2 badges on your journey");
  });

  it("has mascot stickers that open the postcard on their badge, and ways to share", () => {
    const m = buildPostcardEmail(card, "https://example.org/");
    expect(m.html).toContain(`https://example.org/postcard/${card.token}#badge-1`);
    expect(m.html).toContain(`src="https://example.org/mascots/card/1.png"`);
    // A generated mascot (a data: URL, which mail apps block) shows its number instead.
    expect(m.html).not.toContain("data:image");
    expect(m.html).toContain("#2</span>");
    expect(m.html).toContain("https://wa.me/?text=");
    expect(m.html).toContain(`https://example.org/postcard/${card.token}/card?format=story`);
  });
});

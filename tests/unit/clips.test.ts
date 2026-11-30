import { describe, expect, it } from "vitest";
import { asClips, formatClipLines, parseClipLines } from "@/lib/domain/clips";

describe("media zone clips", () => {
  it("parses Label | URL lines and infers the type", () => {
    const clips = parseClipLines(
      "Ground floor | https://x.supabase.co/storage/v1/object/public/media/Ras_GroundFloor_web.mp4\n\n" +
        "Atrium still|https://x.supabase.co/a.jpg\nnot a url | ftp://nope\nhttps://x.supabase.co/b.mp4?t=1",
    );
    expect(clips).toEqual([
      {
        label: "Ground floor",
        url: "https://x.supabase.co/storage/v1/object/public/media/Ras_GroundFloor_web.mp4",
        kind: "video",
      },
      { label: "Atrium still", url: "https://x.supabase.co/a.jpg", kind: "image" },
      { label: "View 3", url: "https://x.supabase.co/b.mp4?t=1", kind: "video" },
    ]);
  });

  it("round-trips through the admin text", () => {
    const clips = parseClipLines("1st floor | https://h/1.mp4\n2nd floor | https://h/2.jpg");
    expect(parseClipLines(formatClipLines(clips))).toEqual(clips);
  });

  it("drops malformed database values", () => {
    expect(asClips(null)).toEqual([]);
    expect(asClips([{ url: "javascript:alert(1)" }, { label: "", url: "https://h/v.webm" }, 3])).toEqual([
      { label: "360° view", url: "https://h/v.webm", kind: "video" },
    ]);
  });
});

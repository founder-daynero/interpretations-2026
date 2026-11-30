/**
 * Per-floor 360° clips for a media zone. Organisers edit them in the admin as one line per clip,
 * "Label | URL", and the type (photo or video) follows the file extension.
 */
import type { MediaClip } from "./types";

const VIDEO = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;

export const clipKind = (url: string): MediaClip["kind"] => (VIDEO.test(url) ? "video" : "image");

/** Reads the admin textarea. Lines without a usable http(s) URL are skipped. */
export function parseClipLines(text: string): MediaClip[] {
  const clips: MediaClip[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const bar = line.lastIndexOf("|");
    const url = (bar >= 0 ? line.slice(bar + 1) : line).trim();
    if (!/^https?:\/\/\S+$/i.test(url)) continue;
    const label = (bar >= 0 ? line.slice(0, bar) : "").trim() || `View ${clips.length + 1}`;
    clips.push({ label, url, kind: clipKind(url) });
  }
  return clips;
}

export const formatClipLines = (clips: MediaClip[]): string => clips.map((c) => `${c.label} | ${c.url}`).join("\n");

/** Validates the jsonb column; anything malformed is dropped rather than breaking the map. */
export function asClips(value: unknown): MediaClip[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) => {
    if (!v || typeof v !== "object") return [];
    const { label, url, kind } = v as Record<string, unknown>;
    if (typeof url !== "string" || !/^https?:\/\//i.test(url)) return [];
    return [
      {
        label: typeof label === "string" && label ? label : "360° view",
        url,
        kind: kind === "image" || kind === "video" ? kind : clipKind(url),
      },
    ];
  });
}

import { BTS_PROJECT_ID } from "@/lib/domain/badges";
import type { VisitorState } from "./state";

/**
 * The projects that go on the visitor's postcard: first the badges collected by
 * scanning a mascot QR code or tapping an NFC tag, then the projects marked as done. The branding crew's
 * badge is a special badge, not an exhibit, so it stays off.
 */
export function postcardSeen(s: Pick<VisitorState, "collected" | "done">): string[] {
  return [...new Set([...s.collected, ...s.done])].filter((id) => id !== BTS_PROJECT_ID);
}

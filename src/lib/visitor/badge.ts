"use client";
import { HAS_SUPABASE } from "@/lib/env";
import { collectBadge, type BadgeStatus } from "./sync";
import type { VisitorState } from "./state";

export interface BadgeResult {
  status: BadgeStatus | "offline";
  projectN: number | null;
  waitSeconds: number;
}

/** Demo tags (only without Supabase): /t/demo-12 collects project 12, so previews and tests work. */
const DEMO = /^demo-(\d{1,3})$/;

/**
 * Resolve a tag token. With Supabase the server checks the token and the timing rules; without it,
 * only demo tokens work and the same timing rules run on the phone.
 */
export async function resolveBadge(
  token: string,
  state: VisitorState,
  minSecondsBetween: number,
): Promise<BadgeResult> {
  if (HAS_SUPABASE) {
    const r = await collectBadge(token);
    return r ?? { status: "offline", projectN: null, waitSeconds: 0 };
  }
  const m = DEMO.exec(token);
  if (!m) return { status: "invalid", projectN: null, waitSeconds: 0 };
  const n = Number(m[1]);
  if (state.collected.includes(`p${n}`)) return { status: "already", projectN: n, waitSeconds: 0 };
  const last = lastCollectedAt();
  const wait = Math.ceil(minSecondsBetween - (Date.now() - last) / 1000);
  if (last && wait > 0) return { status: "too_fast", projectN: n, waitSeconds: wait };
  rememberCollectedAt();
  return { status: "collected", projectN: n, waitSeconds: 0 };
}

const LAST_KEY = "interp26-last-badge";
function lastCollectedAt(): number {
  try {
    return Number(localStorage.getItem(LAST_KEY) ?? 0);
  } catch {
    return 0;
  }
}
function rememberCollectedAt() {
  try {
    localStorage.setItem(LAST_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}

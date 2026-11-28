"use client";
import posthog from "posthog-js";

/**
 * Show-day product events. Anonymous: no names, emails or free text, only ids and counts.
 * A no-op unless NEXT_PUBLIC_POSTHOG_KEY is set.
 */
export type AnalyticsEvent =
  | { name: "gate_scanned"; gate: string }
  | { name: "journey_built"; likes: number; skips: number; favourites: number }
  | { name: "badge_tap"; status: string; project: number | null }
  | { name: "event_attend"; attending: boolean }
  | { name: "poster_shared"; project: number; channel: string }
  | { name: "signin_chosen"; method: "email" | "google" | "apple" | "guest" };

export function track(e: AnalyticsEvent): void {
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  const { name, ...props } = e;
  try {
    posthog.capture(name, props);
  } catch {
    /* analytics must never break the app */
  }
}

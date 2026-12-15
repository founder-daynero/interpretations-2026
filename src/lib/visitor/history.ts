"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * The screens visited in this tab, so a back button can tell "back to the last screen here" from
 * "back out of the guide". `history.length` can't: it counts the search page or chat the QR link was
 * opened from, and router.back() would leave the site. Kept per tab, so a reload keeps it.
 */
const KEY = "interp26-trail";

function read(): string[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function write(trail: string[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(trail.slice(-50)));
  } catch {
    // Private mode: back then falls back to the parent screen, which is still somewhere sensible.
  }
}

let replacing = false;
// Only the browser's own back and forward fire popstate, so a link to the screen two back still counts
// as a new visit (Start over from the map, say), while the back arrow or the phone's gesture rewinds.
let popping = false;
if (typeof window !== "undefined") addEventListener("popstate", () => (popping = true));
/** Call just before router.replace(), so the screen it replaces leaves the trail too. */
export function replacingScreen() {
  replacing = true;
}

/** Call once, from the shell, so every screen change is recorded. */
export function useRecordTrail() {
  const path = usePathname();
  useEffect(() => {
    const trail = read();
    const replaced = replacing;
    const popped = popping;
    replacing = popping = false;
    if (trail.at(-1) === path) return;
    if (replaced) trail.pop();
    if (popped && trail.at(-2) === path) trail.pop();
    else trail.push(path);
    write(trail);
    dispatchEvent(new Event(KEY));
  }, [path]);
}

/** Where back goes when there's no earlier screen in this tab: one level up, and from the plan, the welcome. */
export function parentOf(path: string): string | null {
  if (path === "/") return "/start";
  if (path === "/start") return null;
  if (path.startsWith("/projects/")) return "/projects";
  return "/";
}

/**
 * router.back(), with a way out when the browser doesn't move. Some embedded previews (the artifact
 * viewer inside the Claude apps, a few in-app browsers) swallow a frame's history.back(), which left
 * the back arrow doing nothing. If the address hasn't changed shortly after, go to `fallback` instead.
 */
export function backOr(router: { back: () => void; replace: (href: string) => void }, fallback: string) {
  const before = location.href;
  router.back();
  setTimeout(() => {
    if (location.href === before) {
      replacingScreen();
      router.replace(fallback);
    }
  }, 350);
}

/**
 * Back for every screen: the previous screen if this tab has one, otherwise the parent screen.
 * `canGoBack` is false only where neither exists (the welcome, opened fresh).
 */
export function useBack(fallback?: string | null) {
  const router = useRouter();
  const path = usePathname();
  const [hasEarlier, setHasEarlier] = useState(false);
  useEffect(() => {
    const update = () => setHasEarlier(read().length > 1);
    update();
    addEventListener(KEY, update);
    return () => removeEventListener(KEY, update);
  }, [path]);
  const parent = fallback === undefined ? parentOf(path) : fallback;
  return {
    canGoBack: hasEarlier || parent !== null,
    back: () => {
      const trail = read();
      if (hasEarlier) backOr(router, trail.at(-2) ?? parent ?? "/");
      else if (parent) {
        replacingScreen();
        router.replace(parent);
      }
    },
  };
}

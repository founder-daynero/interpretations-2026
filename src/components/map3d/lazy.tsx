"use client";
import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";

const load = () => import("./CampusScene");

/** The 3D campus, loaded only in the browser and only when a page asks for it. */
export const LazyCampusScene = dynamic(load, {
  ssr: false,
  loading: () => <p className="grid h-full place-items-center text-[#9a9a9a]">Loading the 3D campus…</p>,
});

let webgl: boolean | undefined;
function webglAvailable(): boolean {
  if (webgl === undefined) {
    try {
      const c = document.createElement("canvas");
      webgl = Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const noSubscribe = () => () => {};

/** True or false once known in the browser; null while rendering on the server. */
export function useWebgl(): boolean | null {
  return useSyncExternalStore(noSubscribe, webglAvailable, () => null);
}

/**
 * Fetches the 3D map's code in the background, so a page can show the flat plan straight away and
 * switch to 3D once it is ready. True when the code has arrived.
 */
export function usePreload3D(enabled: boolean): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void load().then(
      () => live && setReady(true),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [enabled]);
  return ready;
}

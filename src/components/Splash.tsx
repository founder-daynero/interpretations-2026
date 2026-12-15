"use client";
/* eslint-disable @next/next/no-img-element -- one small static brand file */
import { useEffect, useState } from "react";
import { SPLASH_KEY } from "@/lib/splash";

/**
 * The first-load animation, "Colour chain" (loader lab #33): Interim's pink slides in from the left,
 * Intersections' teal from the top, Interlude's purple from the right, then the black panel rises with
 * the logo and the whole thing fades onto the app. Once per session. It never takes a tap: clicks go
 * straight through to the page underneath. The show names are drawn from data attributes so they
 * stay out of the page's text and out of screen readers. Reduced motion gets the logo on black only.
 */
export function Splash() {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    // Already seen this session: CSS hides it, and it leaves the page straight away.
    const seen = document.documentElement.classList.contains("splash-seen");
    try {
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {}
    const t = setTimeout(() => setGone(true), seen ? 0 : 2100);
    return () => clearTimeout(t);
  }, []);
  if (gone) return null;
  return (
    <div className="splash" aria-hidden>
      <i className="splash-k splash-p" data-n="Interim" />
      <i className="splash-k splash-t" data-n="Intersections" />
      <i className="splash-k splash-u" data-n="Interlude" />
      <div className="splash-blk">
        <img src="/brand/logo-on-dark.png" alt="" width={1000} height={458} />
      </div>
    </div>
  );
}

/** Marks the session as having seen the first-load splash (see components/Splash.tsx). */
export const SPLASH_KEY = "i26-splash";

/**
 * Runs before the splash is painted: a visitor who has already seen it this session (a reload, or a
 * QR code scanned later) gets the app straight away instead of the animation again.
 */
export const SPLASH_SCRIPT = `try{if(sessionStorage.getItem("${SPLASH_KEY}"))document.documentElement.classList.add("splash-seen")}catch(e){}`;

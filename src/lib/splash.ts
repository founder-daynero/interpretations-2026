/** Marks this device as having seen the first-load splash (see components/Splash.tsx). */
export const SPLASH_KEY = "i26-splash";

/**
 * Runs before the splash is painted: a visitor who has already seen it on this device (a reload, a
 * QR code scanned later, or a visit next day) gets the app straight away instead of the animation again.
 */
export const SPLASH_SCRIPT = `try{if(localStorage.getItem("${SPLASH_KEY}"))document.documentElement.classList.add("splash-seen")}catch(e){}`;

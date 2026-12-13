/**
 * Test build switch: NEXT_PUBLIC_CURATED_FLOW=1 sends onboarding to a "curated for you" screen, then My
 * plan, then the map, so visitors see the curation before the route. Off, onboarding goes straight to
 * the map.
 */
export const CURATED_FLOW = process.env.NEXT_PUBLIC_CURATED_FLOW === "1";

/**
 * Test build switch: NEXT_PUBLIC_FRESH_START=1 forgets any saved visit every time the page loads, so a
 * shared prototype always opens on the first onboarding page and never on a plan left over from an
 * earlier run.
 */
export const FRESH_START = process.env.NEXT_PUBLIC_FRESH_START === "1";

/**
 * Test build switch: NEXT_PUBLIC_CURATED_FLOW=1 sends onboarding to a "curated for you" screen, then My
 * plan, then the map, so visitors see the curation before the route. Off, onboarding goes straight to
 * the map.
 */
export const CURATED_FLOW = process.env.NEXT_PUBLIC_CURATED_FLOW === "1";

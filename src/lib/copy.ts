/**
 * Visitor-facing wording for the sign-in step and the journey postcard, kept in one place so it can
 * be rewritten for the final brand without touching the screens.
 */
export const SIGNIN_COPY = {
  heading: "Before you wander off…",
  intro: "Sign in so your badges are kept safe, or carry on as a guest. Either way works.",
  emailLabel: "Your email",
  emailButton: "Continue with email",
  guestButton: "Continue as a guest",
  /** Consent line. Keep it honest: the email is only used to sign in. */
  fineprint: "We only use your email to sign you in. No newsletters, no sharing.",
} as const;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const POSTCARD_COPY = {
  heading: "Greetings from Interpretations 2026",
  /** The pill above the headline: "Asha's postcard", or "A postcard for you" for guests. */
  kicker: (name: string | null) => (name ? `${name}'s postcard` : "A postcard for you"),
  cheer: (seen: number) =>
    seen >= 10 ? "What a day out!" : seen >= 5 ? "You got around!" : seen === 1 ? "A first stop!" : "You did it!",
  /** One line that sums up their visit, built only from what they saw. */
  intro: (d: {
    seen: number;
    buildings: number;
    collected: number;
    exhibition: string | null;
    topJourney: string | null;
  }) =>
    [
      `You saw ${plural(d.seen, "project")} across ${plural(d.buildings, "building")}${d.exhibition ? ` at ${d.exhibition}` : ""}`,
      d.collected ? `and met ${plural(d.collected, "mascot")} in person` : "",
    ]
      .filter(Boolean)
      .join(" ") + (d.topJourney ? `. Your day was mostly ${d.topJourney}.` : "."),
  /** Shown when nothing has been marked done or collected yet. */
  emptyHeading: "Your postcard is still blank",
  emptyIntro:
    "It fills up with the projects you actually see. At each one, tap “Done, I've seen it” on My plan, scan the mascot's QR code, or tap your phone on its NFC tag. Then come back here.",
  journeyHeading: "Where I went",
  sashLabel: "My crew",
  tapMascot: "Tap a mascot to say hi",
  tapPostcard: "Tap the postcard to open it, flip it and play",
  shareHeading: "Show it off",
  shareIntro: "Send it to a friend, put it on your story, or keep it for yourself.",
  shareWhatsapp: "Send it on WhatsApp",
  shareStory: "Get the story-sized picture",
  shareText: (seen: number, exhibition: string | null) =>
    `I saw ${plural(seen, "project")} at Interpretations 2026${exhibition ? `, the SMI ${exhibition} show` : ""}. Here's my postcard!`,
} as const;

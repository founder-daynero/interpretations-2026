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

export const POSTCARD_COPY = {
  heading: "Greetings from Interpretations 2026",
  intro: (badges: number, stops: number) =>
    badges === 0
      ? `Thanks for coming to Interpretations. Here's the journey we planned for you, with ${stops} stops.`
      : `Thanks for coming to Interpretations. You collected ${badges} badge${badges === 1 ? "" : "s"} on your journey. Here's your sash.`,
  journeyHeading: "Your journey",
  sashLabel: "Your sash",
  kicker: "A postcard for you",
  cheer: (badges: number) => (badges === 0 ? "Thanks for coming!" : badges >= 10 ? "What a haul!" : "You did it!"),
  tapMascot: "Tap a mascot to say hi",
  tapPostcard: "Tap the postcard to open it, flip it and play",
  shareHeading: "Show it off",
  shareIntro: "Send it to a friend, put it on your story, or keep it for yourself.",
  shareWhatsapp: "Send it on WhatsApp",
  shareStory: "Get the story-sized picture",
  shareText: "My journey through Interpretations, the SMI Interim show. Look who I collected!",
} as const;

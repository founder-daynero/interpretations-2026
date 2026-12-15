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
  /** The cheeky hint. Shown above the email box. */
  surprise:
    "Psst. Sign in with your email or Google and something special lands in your inbox after the show. We won't say what. (It's good.)",
  /** Consent line. Keep it honest: this is the only thing the email is used for. */
  fineprint:
    "We only use your email to send you your Interpretations keepsake once, after the show. No newsletters, no sharing. Change your mind any time on the Account page.",
  savedAs: (email: string) => `Your surprise goes to ${email}.`,
} as const;

export const POSTCARD_COPY = {
  subject: "Your Interpretations 2026 postcard",
  heading: "Greetings from Interpretations 2026",
  intro: (badges: number, stops: number) =>
    badges === 0
      ? `Thanks for coming to Interpretations. Here's the journey we planned for you, with ${stops} stops.`
      : `Thanks for coming to Interpretations. You collected ${badges} badge${badges === 1 ? "" : "s"} on your journey. Here's your sash.`,
  journeyHeading: "Your journey",
  sashLabel: "Your sash",
  viewOnline: "Open your postcard",
  kicker: "A postcard for you",
  cheer: (badges: number) => (badges === 0 ? "Thanks for coming!" : badges >= 10 ? "What a haul!" : "You did it!"),
  preheader: (badges: number) =>
    badges === 0
      ? "Your journey through Interpretations, on a postcard."
      : `Your ${badges} mascot${badges === 1 ? "" : "s"} are waiting for you on a postcard.`,
  tapMascot: "Tap a mascot to say hi",
  tapPostcard: "Tap the postcard to open it, flip it and play",
  shareHeading: "Show it off",
  shareIntro: "Send it to a friend, put it on your story, or keep it for yourself.",
  shareWhatsapp: "Send it on WhatsApp",
  shareStory: "Get the story-sized picture",
  shareText: "My journey through Interpretations, the SMI Interim show. Look who I collected!",
  footer:
    "You're getting this because you signed in at the SMI Interim Exhibition, Interpretations 2026. It's a one-off: we won't email you again.",
} as const;

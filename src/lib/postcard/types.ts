/** What a journey postcard shows. Built on the server from what the visitor actually saw. */
export interface PostcardStop {
  n: number;
  title: string;
  building: string;
  /** True when the visitor collected its badge (mascot QR code or NFC tag), not just marked it done. */
  collected: boolean;
}
export interface PostcardBadge {
  n: number;
  title: string;
  /** Mascot artwork URL, or a data: URL of the generated placeholder. */
  image: string;
}
export interface PostcardData {
  token: string;
  /** First name from a Google or Apple sign-in, or null. */
  name: string | null;
  /** The show the visitor came for, e.g. "Interim", or null. */
  exhibition: string | null;
  /** Date of the visit, e.g. "18 December 2026". */
  date: string;
  gate: string | null;
  /** The projects the visitor saw, in order. */
  stops: PostcardStop[];
  /** A mascot for every project the visitor saw. */
  badges: PostcardBadge[];
  /** How many of the stops had their badge collected. */
  collected: number;
  /** How many buildings the visitor's stops were in. */
  buildings: number;
  /** The journey most of their stops belong to, e.g. "Climate & Ecology". */
  topJourney: string | null;
  /** The journeys they said they love or like, by name. */
  interests: string[];
}

/** What a journey postcard shows. Built on the server from the visitor's journey and badges. */
export interface PostcardStop {
  n: number;
  title: string;
  building: string;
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
  email: string;
  /** Date of the visit, e.g. "18 December 2026". */
  date: string;
  gate: string | null;
  stops: PostcardStop[];
  badges: PostcardBadge[];
}

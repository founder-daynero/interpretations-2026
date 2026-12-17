import type { Metadata } from "next";
import { CrewDesk } from "./CrewDesk";

export const metadata: Metadata = {
  title: "Crew help desk",
  robots: { index: false },
};

/**
 * The crew's Help desk: sign in with the crew code, then keep this page open on a phone at the
 * reception. It rings when a visitor taps Help, with the code and colour their phone is showing.
 */
export default function CrewPage() {
  return <CrewDesk />;
}

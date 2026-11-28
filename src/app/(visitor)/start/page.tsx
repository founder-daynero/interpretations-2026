import type { Metadata } from "next";
import { Onboarding } from "./Onboarding";

export const metadata: Metadata = { title: "Welcome" };

export default function StartPage() {
  return <Onboarding />;
}

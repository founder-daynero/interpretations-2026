import type { Metadata } from "next";
import { DirectionsView } from "./DirectionsView";

export const metadata: Metadata = { title: "Directions to a classroom" };

export default function DirectionsPage() {
  return <DirectionsView />;
}

import type { Metadata } from "next";
import { MapView } from "./MapView";

export const metadata: Metadata = { title: "Campus map" };

export default function MapPage() {
  return <MapView />;
}

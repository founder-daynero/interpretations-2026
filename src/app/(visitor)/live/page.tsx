import type { Metadata } from "next";
import { LiveView } from "./LiveView";

export const metadata: Metadata = { title: "Live events" };

export default function LivePage() {
  return <LiveView />;
}

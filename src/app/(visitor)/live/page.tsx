import type { Metadata } from "next";
import { LiveView } from "./LiveView";

export const metadata: Metadata = { title: "Events" };

export default function LivePage() {
  return <LiveView />;
}

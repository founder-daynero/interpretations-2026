import type { Metadata } from "next";
import { ScrapbookView } from "./ScrapbookView";

export const metadata: Metadata = { title: "My badges" };

export default function ScrapbookPage() {
  return <ScrapbookView />;
}

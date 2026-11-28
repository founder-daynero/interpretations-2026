import type { Metadata } from "next";
import { ScrapbookView } from "./ScrapbookView";

export const metadata: Metadata = { title: "Scrapbook" };

export default function ScrapbookPage() {
  return <ScrapbookView />;
}

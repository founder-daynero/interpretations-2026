import type { Metadata } from "next";
import { BadgeTap } from "./BadgeTap";

export const metadata: Metadata = { title: "Collect a badge", robots: { index: false } };

/** Target of each project's NFC tag and printed QR code, for example /t/3f9c2a1b7d4e8f60. */
export default async function BadgePage({ params }: PageProps<"/t/[token]">) {
  const { token } = await params;
  return <BadgeTap token={token} />;
}

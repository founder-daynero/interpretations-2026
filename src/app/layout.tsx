import type { Metadata, Viewport } from "next";
import { Anton, Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import { THEME_COLOR } from "@/lib/theme";

// Stand-ins for the brand fonts (see docs/design.md): Anton for Abolition (headlines), Barlow Condensed
// for Acumin Condensed (subheads, labels) and Barlow for Acumin Regular (body text).
const heading = Anton({ variable: "--font-heading", subsets: ["latin"], weight: "400" });
const sub = Barlow_Condensed({ variable: "--font-sub", subsets: ["latin"], weight: ["500", "600", "700"] });
const body = Barlow({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "Interpretations 2026", template: "%s · Interpretations 2026" },
  description: "Your guide to the SMI Interim exhibition, 18 and 19 December 2026.",
  applicationName: "Interpretations 2026",
};

export const viewport: Viewport = {
  themeColor: THEME_COLOR,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${heading.variable} ${sub.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}

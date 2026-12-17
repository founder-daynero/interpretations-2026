import type { Metadata, Viewport } from "next";
import { Anton } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { LIVE_ORIGIN } from "@/lib/env";
import { THEME_COLOR } from "@/lib/theme";
import { HelpTab } from "@/components/HelpTab";

// The brand fonts from the Visual Identity Guidelines (see docs/design.md):
// - Abolition for headlines. The supplied file is the trial build ("Abolition Test"), which has
//   letters, digits and , - . only, so Anton fills in any other character.
// - Acumin Variable Concept for everything else: Regular for text, Condensed (font-stretch 75%) for
//   subheads, buttons and labels. Trimmed to weights 300-800 and widths 60-100% to keep it small.
const abolition = localFont({
  src: "../fonts/AbolitionTest-Regular.woff2",
  variable: "--font-abolition",
  weight: "400",
  adjustFontFallback: false,
  preload: true,
});
const anton = Anton({ variable: "--font-anton", subsets: ["latin"], weight: "400", adjustFontFallback: false });
const acumin = localFont({
  src: "../fonts/AcuminVariableConcept.woff2",
  variable: "--font-acumin",
  weight: "300 800",
  declarations: [{ prop: "font-stretch", value: "60% 100%" }],
  fallback: ["Arial Narrow", "Arial", "sans-serif"],
});

export const metadata: Metadata = {
  // Relative og:image and other metadata URLs resolve against the live site. Without this, Next uses
  // http://localhost:3000 off Vercel, which broke every shared postcard's preview picture.
  metadataBase: new URL(LIVE_ORIGIN),
  title: { default: "Interpretations 2026", template: "%s · Interpretations 2026" },
  description: "Your guide to Interpretations 2026: Interim, Intersections and Interlude, 18 and 19 December 2026.",
  applicationName: "Interpretations 2026",
};

export const viewport: Viewport = {
  themeColor: THEME_COLOR,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // The splash script adds "splash-seen" here before React loads.
      suppressHydrationWarning
      className={`${abolition.variable} ${anton.variable} ${acumin.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {children}
        {/* Help is one tap away on every screen: it sends the visitor to the reception. */}
        <HelpTab />
      </body>
    </html>
  );
}

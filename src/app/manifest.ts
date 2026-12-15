import type { MetadataRoute } from "next";

/** Lets visitors add the guide to their Home Screen, which iPhones need before they allow push reminders. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Interim · Interpretations 2026",
    short_name: "Interim",
    description: "Your guide to Interim, part of Interpretations 2026 at SMI, 18 and 19 December 2026.",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}

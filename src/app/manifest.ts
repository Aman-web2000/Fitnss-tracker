import type { MetadataRoute } from "next";

/** Web app manifest: lets you "Add to Home Screen" and run full-screen on mobile. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PPL Fitness",
    short_name: "PPL Fitness",
    description: "Push / Pull / Legs training, football, diet and progress tracking.",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0c0e12",
    theme_color: "#0c0e12",
    categories: ["health", "fitness", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Today", url: "/today" },
      { name: "Check in", url: "/progress#checkin" },
    ],
  };
}

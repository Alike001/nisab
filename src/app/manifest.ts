import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nisab: zakat for your Solana wallet",
    short_name: "Nisab",
    description: "Weigh your Solana wallet at what it could actually sell for, and pay zakat in one signature.",
    start_url: "/app",
    display: "standalone",
    background_color: "#f3ede1",
    theme_color: "#1d1a15",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

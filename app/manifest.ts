import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/**
 * Android home screen install. The icons are the favicon glyph on solid
 * white, so no transparent area turns black; the glyph stays inside the
 * central 80% that maskable shapes keep.
 */
const manifest = (): MetadataRoute.Manifest => ({
  name: site.name,
  short_name: site.name,
  description: site.description,
  start_url: "/",
  display: "standalone",
  background_color: "#ffffff",
  theme_color: "#f9fafa",
  icons: [
    {
      src: "/icon-192.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "/icon-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "/icon-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ],
});

export default manifest;

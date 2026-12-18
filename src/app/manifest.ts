import type { MetadataRoute } from "next";
import { siteConfig, toolPath } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.name} — ${siteConfig.tagline}`,
    short_name: siteConfig.name,
    description: siteConfig.description,
    start_url: toolPath,
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b72b9",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}

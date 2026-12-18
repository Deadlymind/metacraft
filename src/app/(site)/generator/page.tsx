import type { Metadata } from "next";
import { Workspace } from "@/components/tool/workspace";

export const metadata: Metadata = {
  title: "Meta tag generator",
  description:
    "Generate meta tags, Open Graph and Twitter card tags, JSON-LD, a Next.js metadata object, robots.txt and sitemap.xml, with live search and social previews. Runs in your browser.",
  alternates: { canonical: "/generator/" },
};

export default function GeneratorPage() {
  return <Workspace />;
}

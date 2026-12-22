import type { Metadata } from "next";
import { Workspace } from "@/components/tool/workspace";
import "@/styles/readers.css";
import "@/styles/essay.css";
import "@/styles/form.css";
import "@/styles/work.css";

export const metadata: Metadata = {
  title: "Generator",
  description: "Write the title, description, address and picture of a page, see it as five readers do, and copy the tags for HTML, Next.js, Nuxt, Astro, SvelteKit or PHP.",
  alternates: { canonical: "/generator/" },
  openGraph: { url: "/generator/" },
};

export default function Page() {
  return <Workspace />;
}

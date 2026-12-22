import type { Metadata } from "next";
import { ManyPages } from "@/components/pages/many";
import "@/styles/readers.css";
import "@/styles/form.css";
import "@/styles/work.css";
import "@/styles/ledger.css";

export const metadata: Metadata = {
  title: "Many pages",
  description: "Check the titles and descriptions of a whole site in one table, find the ones that are too long or appear twice, and export the tags for each page as ZIP or JSON.",
  alternates: { canonical: "/pages/" },
  openGraph: { url: "/pages/" },
};

export default function Page() {
  return <ManyPages />;
}

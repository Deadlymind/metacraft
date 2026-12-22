import type { Metadata } from "next";
import { EssayDesk } from "@/components/essay/essay";
import "@/styles/readers.css";
import "@/styles/essay.css";

export const metadata: Metadata = {
  title: "Check a page",
  description: "Paste the head of any page and get it back like a corrected essay: missing tags, wide titles, broken structured data and leftovers, marked in the line where they stand.",
  alternates: { canonical: "/check/" },
  openGraph: { url: "/check/" },
};

export default function Page() {
  return (
    <main id="content" className="check">
      <div className="check-top">
        <h1>Check a page</h1>
        <p>Paste a head or a whole page. The marks stand in the line they are about.</p>
      </div>
      <EssayDesk files />
    </main>
  );
}

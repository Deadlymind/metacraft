import type { Metadata } from "next";
import Link from "next/link";
import { faqs } from "@/lib/faq";
import "@/styles/words.css";

export const metadata: Metadata = {
  title: "Questions and answers",
  description: "How long a title may be, what size a link picture needs, how close the drawings are, what structured data can and cannot do, and where your page is kept.",
  alternates: { canonical: "/faq/" },
  openGraph: { url: "/faq/" },
};

const data = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
};

export default function Page() {
  return (
    <main id="content" className="words faq">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      <h1>Questions and answers</h1>
      <div className="faq-list">
        {faqs.map(({ q, a }, index) => (
          <details key={q} open={index === 0}>
            <summary>
              <h2>{q}</h2>
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
      <p className="words-end">
        <Link href="/generator/">Open the generator</Link>
      </p>
    </main>
  );
}

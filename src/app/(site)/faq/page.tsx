import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { faqs } from "@/lib/faq";
import { toolPath } from "@/lib/site";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers about MetaCraft, the free in-browser meta tag and Open Graph generator: privacy, title and description length, social image sizes, previews, the HTML audit and the Next.js output.",
  alternates: { canonical: "/faq/" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <p className="font-mono text-sm font-medium text-brand">&lt;faq&gt;</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight">Frequently asked questions</h1>
      <p className="mt-4 text-lg text-muted-foreground">What MetaCraft generates, how the length guidance and previews work, and where your data stays.</p>
      <Accordion type="single" collapsible defaultValue="item-0" className="mt-10 rounded-2xl border px-5">
        {faqs.map((f, i) => (
          <AccordionItem key={f.q} value={`item-${i}`}>
            <AccordionTrigger className="text-base">{f.q}</AccordionTrigger>
            <AccordionContent className="text-[15px] leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <div className="mt-12 flex flex-col items-start gap-3 rounded-2xl border bg-muted/30 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="font-medium">Still curious?</div>
          <div className="text-sm text-muted-foreground">The quickest way to find out is to open a preset and change it.</div>
        </div>
        <Button asChild className="bg-brand text-brand-foreground hover:bg-brand/90">
          <Link href={`${toolPath}?preset=blog`}>
            Try the blog post preset <ArrowRight />
          </Link>
        </Button>
      </div>
    </div>
  );
}

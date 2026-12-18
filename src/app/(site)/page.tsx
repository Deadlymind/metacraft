import Link from "next/link";
import {
  ArrowRight,
  Braces,
  Crop,
  FileCode2,
  FileText,
  FolderOpen,
  ImagePlus,
  LayoutTemplate,
  ListChecks,
  MessageSquareShare,
  PencilLine,
  Ruler,
  ScanSearch,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { faqs } from "@/lib/faq";
import { presets } from "@/lib/meta/presets";
import { siteConfig, toolPath } from "@/lib/site";

const features = [
  { icon: PencilLine, title: "One form, every tag", text: "Title, description, canonical, language, author, theme colour, Open Graph, Twitter cards and icon links, written once and kept in step." },
  { icon: Ruler, title: "Length in pixels, not guesses", text: "Character and approximate pixel-width counters show where search results usually cut a title or description." },
  { icon: Search, title: "Search result previews", text: "See the desktop and mobile result side by side, truncated the way a results page would truncate it." },
  { icon: Share2, title: "Link card previews", text: "A large card, a compact card and a chat unfurl, in light and dark, drawn as neutral mock-ups." },
  { icon: Crop, title: "Image crop check", text: "Drop in your social image to see what survives at 1200 × 630 and at a square, before anyone shares the page." },
  { icon: ImagePlus, title: "Built-in image maker", text: "Compose a 1200 × 630 PNG from a title, subtitle and logo with four layouts and gradient or solid backgrounds." },
  { icon: SlidersHorizontal, title: "Robots directives", text: "index, follow, max-snippet, max-image-preview and the rest, with warnings when two of them contradict each other." },
  { icon: Braces, title: "JSON-LD with small forms", text: "WebSite, Organization, Article, Product, FAQPage and BreadcrumbList, filled in from what you already entered." },
  { icon: FileCode2, title: "Next.js metadata", text: "The same tags as a typed metadata export for the App Router, ready to paste into a layout or page." },
  { icon: FileText, title: "robots.txt and sitemap.xml", text: "A sensible starting robots.txt and a minimal sitemap, generated from the same project." },
  { icon: ScanSearch, title: "Import and audit", text: "Paste a page's HTML to load its tags into the form and get a score with what is missing or duplicated." },
  { icon: FolderOpen, title: "Projects and presets", text: "Save projects in your browser, or start from a blog post, product page, landing page or portfolio." },
];

const steps = [
  { icon: LayoutTemplate, title: "Start from a preset or your own page", text: "Pick an example, begin with a blank form, or paste existing HTML and let the audit fill it in." },
  { icon: ListChecks, title: "Fix what the checks flag", text: "Watch the previews update as you type, and clear the warnings about length, missing tags and conflicts." },
  { icon: Copy, title: "Copy the code", text: "Take the head block, the Next.js object, the JSON-LD, robots.txt or sitemap.xml. Copy or download each." },
];

const formats = ["HTML <head>", "Next.js metadata", "JSON-LD", "robots.txt", "sitemap.xml", "1200 × 630 PNG"];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: siteConfig.name,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Any (web browser)",
  description: siteConfig.description,
  url: siteConfig.url,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  featureList: features.map((f) => f.title),
};

const brandButton = "h-11 bg-brand px-5 text-base text-brand-foreground hover:bg-brand/90";

function HeroArt() {
  return (
    <div className="relative mx-auto w-full max-w-[540px]" aria-hidden="true">
      <div className="rounded-xl border bg-card shadow-xl shadow-brand/10">
        <div className="flex items-center gap-1.5 border-b px-3.5 py-2.5">
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="ml-2 font-mono text-[11px] text-muted-foreground">head.html</span>
        </div>
        <pre className="overflow-hidden p-4 font-mono text-[11.5px] leading-[1.75] text-muted-foreground sm:text-[12.5px]">
          <span className="text-brand">&lt;title&gt;</span>
          <span className="text-foreground">Tallybook: Shared Expense Tracking</span>
          <span className="text-brand">&lt;/title&gt;</span>
          {"\n"}
          <span className="text-brand">&lt;meta</span> name=<span className="text-foreground">&quot;description&quot;</span> content=<span className="text-foreground">&quot;Snap a receipt…&quot;</span>
          <span className="text-brand">&gt;</span>
          {"\n"}
          <span className="text-brand">&lt;link</span> rel=<span className="text-foreground">&quot;canonical&quot;</span> href=<span className="text-foreground">&quot;https://www.example.com/&quot;</span>
          <span className="text-brand">&gt;</span>
          {"\n"}
          <span className="text-brand">&lt;meta</span> property=<span className="text-foreground">&quot;og:image&quot;</span> content=<span className="text-foreground">&quot;…/og.png&quot;</span>
          <span className="text-brand">&gt;</span>
          {"\n"}
          <span className="text-brand">&lt;meta</span> name=<span className="text-foreground">&quot;twitter:card&quot;</span> content=<span className="text-foreground">&quot;summary_large_image&quot;</span>
          <span className="text-brand">&gt;</span>
        </pre>
      </div>
      <div className="relative -mt-6 ml-auto w-[78%] overflow-hidden rounded-xl border bg-card shadow-xl shadow-brand/10 sm:-mt-8">
        <div className="bg-grid relative flex aspect-[1200/630] flex-col justify-end bg-gradient-to-br from-[#0b3a5e] to-[#0b72b9] p-4 sm:p-5">
          <span className="mb-2 block h-1 w-9 rounded-full bg-[#7fd4ff]" />
          <span className="font-heading text-base leading-tight font-bold text-white sm:text-xl">Shared expense tracking for small teams</span>
          <span className="mt-1 text-[11px] text-white/75 sm:text-xs">Free for up to five people</span>
        </div>
        <div className="space-y-0.5 px-3.5 py-2.5">
          <div className="text-[10px] tracking-wide text-muted-foreground uppercase">example.com</div>
          <div className="truncate text-sm font-semibold">Tallybook: Shared Expense Tracking for Small Teams</div>
          <div className="truncate text-xs text-muted-foreground">Snap a receipt, split it with the team, and export clean reports.</div>
        </div>
      </div>
      <div className="absolute top-[46%] -left-2 hidden rounded-lg border bg-card px-3 py-2 shadow-lg sm:block">
        <div className="flex items-center gap-2 text-xs font-medium">
          <span className="size-2 rounded-full bg-ok" /> Title fits · 471px of 580px
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-center lg:pt-20">
          <div className="min-w-0 space-y-7">
            <p className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 font-mono text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5 text-brand" /> runs in your browser · nothing uploaded
            </p>
            <h1 className="text-4xl leading-[1.05] font-bold tracking-tight sm:text-5xl lg:text-[3.6rem]">
              Meta tags that look right <span className="text-brand">before you ship them.</span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
              Write a page&apos;s meta, Open Graph and Twitter card tags in one form. Check the lengths, preview the search result and the link
              cards, then copy the code as HTML, a Next.js metadata object or JSON-LD.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild className={brandButton}>
                <Link href={toolPath}>
                  Open the generator <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-11 px-5 text-base">
                <Link href={`${toolPath}?import=1`}>
                  <ScanSearch /> Audit existing HTML
                </Link>
              </Button>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <li>Free, no account</li>
              <li>Search and social previews</li>
              <li>1200 × 630 image maker</li>
            </ul>
          </div>
          <HeroArt />
        </div>
      </section>

      {/* Output formats */}
      <section className="border-y bg-muted/30" aria-label="Output formats">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-5 sm:px-6">
          <span className="mr-2 text-sm font-medium">One project, six outputs:</span>
          {formats.map((f) => (
            <span key={f} className="rounded-md border bg-background px-2.5 py-1 font-mono text-xs">
              {f}
            </span>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
        <p className="font-mono text-sm font-medium text-brand">&lt;features&gt;</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">Everything between &lt;head&gt; and &lt;/head&gt;, checked as you type</h2>
        <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="space-y-2 bg-background p-6">
              <f.icon className="size-5 text-brand" aria-hidden="true" />
              <h3 className="text-base font-semibold">{f.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <p className="font-mono text-sm font-medium text-brand">&lt;how-it-works&gt;</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Three steps, no sign-up</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="rounded-2xl border bg-background p-6">
                <div className="flex items-center gap-3">
                  <span className="tabular flex size-8 items-center justify-center rounded-lg bg-brand font-mono text-sm font-bold text-brand-foreground">{i + 1}</span>
                  <s.icon className="size-5 text-muted-foreground" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Presets */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <p className="font-mono text-sm font-medium text-brand">&lt;presets&gt;</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Start from something close</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">Each preset fills the form with a realistic example, including the structured data that suits that kind of page.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {presets.map((p) => (
            <Link
              key={p.id}
              href={`${toolPath}?preset=${p.id}`}
              className="group rounded-2xl border p-5 transition-colors outline-none hover:border-brand/60 hover:bg-brand-soft/40 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">{p.name}</h3>
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden="true" />
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground">{p.blurb}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Privacy */}
      <section className="border-y bg-muted/30">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 md:grid-cols-[auto_1fr] md:items-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-brand text-brand-foreground">
            <ShieldCheck className="size-7" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Your drafts never leave your device</h2>
            <p className="mt-2 max-w-3xl leading-relaxed text-muted-foreground">
              MetaCraft is a static site with no backend. The tags are generated, the HTML is audited and the image is drawn by your own
              browser. Projects are saved in local storage, and the social image you add for the preview stays in the tab&apos;s memory.{" "}
              <Link href="/privacy/" className="font-medium text-foreground underline underline-offset-4">
                Read the privacy policy
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      {/* FAQ teaser */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <p className="font-mono text-sm font-medium text-brand">&lt;faq&gt;</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Questions people ask first</h2>
            <Button asChild variant="outline" className="mt-6">
              <Link href="/faq/">
                All questions <ArrowRight />
              </Link>
            </Button>
          </div>
          <dl className="divide-y rounded-2xl border">
            {faqs.slice(0, 4).map((f) => (
              <div key={f.q} className="p-5">
                <dt className="flex items-start gap-2 font-semibold">
                  <MessageSquareShare className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                  {f.q}
                </dt>
                <dd className="mt-1.5 pl-6 text-sm leading-relaxed text-muted-foreground">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-foreground px-6 py-14 text-center text-background sm:px-12">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" />
          <div className="relative">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">See your link the way everyone else will</h2>
            <p className="mx-auto mt-3 max-w-xl text-background/70">Open the generator, pick a preset, and have a checked head block in a couple of minutes.</p>
            <Button asChild className={`${brandButton} mt-7`}>
              <Link href={toolPath}>
                Open the generator <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

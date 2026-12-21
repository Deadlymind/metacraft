"use client";

import type { ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { MetaState, SchemaState } from "@/lib/meta/types";
import { AreaField, Field, SectionTitle, TextField, ToggleRow } from "./fields";

type Update = (updater: (schema: SchemaState) => SchemaState) => void;

function SchemaCard({
  id,
  title,
  blurb,
  on,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  blurb: string;
  on: boolean;
  onToggle: (value: boolean) => void;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border" aria-labelledby={`${id}-title`}>
      <div className="flex items-start justify-between gap-4 p-4">
        <div className="space-y-0.5">
          <h4 id={`${id}-title`} className="font-mono text-[13px] font-semibold">
            {title}
          </h4>
          <p className="text-xs text-muted-foreground">{blurb}</p>
        </div>
        <Switch checked={on} onCheckedChange={onToggle} aria-labelledby={`${id}-title`} className="mt-0.5" />
      </div>
      {on ? <div className="space-y-4 border-t p-4">{children}</div> : null}
    </section>
  );
}

export function SchemaTab({ schema, meta, update }: { schema: SchemaState; meta: MetaState; update: Update }) {
  const patch = <K extends "website" | "organization" | "article" | "product">(key: K, value: Partial<SchemaState[K]>) =>
    update((s) => ({ ...s, [key]: { ...s[key], ...value } }));
  const fallback = (value: string, label: string) => (value.trim() ? value : `Uses the ${label} when empty`);

  return (
    <div className="space-y-5">
      <SectionTitle hint="JSON-LD describes the page to search engines and can unlock rich results. Empty fields reuse what you entered on the other tabs.">
        Structured data
      </SectionTitle>
      <ToggleRow
        id="s-inhead"
        label="Include in the head block"
        hint="Off keeps the JSON-LD on its own tab only."
        checked={schema.inHead}
        onChange={(v) => update((s) => ({ ...s, inHead: v }))}
      />

      <SchemaCard id="s-website" title="WebSite" blurb="The site's name, and its search box if it has one." on={schema.website.on} onToggle={(on) => patch("website", { on })}>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="s-website-name" label="Name" value={schema.website.name} onChange={(v) => patch("website", { name: v })} rawPlaceholder={!!meta.siteName.trim()} placeholder={fallback(meta.siteName, "site name")} />
          <TextField id="s-website-url" label="URL" value={schema.website.url} onChange={(v) => patch("website", { url: v })} placeholder="Uses the canonical domain when empty" mono inputMode="url" />
        </div>
        <TextField
          id="s-website-search"
          label="Search URL template"
          value={schema.website.searchUrl}
          onChange={(v) => patch("website", { searchUrl: v })}
          placeholder="https://www.example.com/search?q={search_term_string}"
          mono
          hint="Optional. Keep {search_term_string} where the query goes."
        />
      </SchemaCard>

      <SchemaCard id="s-org" title="Organization" blurb="Who is behind the site: name, logo and profiles." on={schema.organization.on} onToggle={(on) => patch("organization", { on })}>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="s-org-name" label="Name" value={schema.organization.name} onChange={(v) => patch("organization", { name: v })} rawPlaceholder={!!meta.siteName.trim()} placeholder={fallback(meta.siteName, "site name")} />
          <TextField id="s-org-url" label="URL" value={schema.organization.url} onChange={(v) => patch("organization", { url: v })} placeholder="Uses the canonical domain when empty" mono inputMode="url" />
        </div>
        <TextField id="s-org-logo" label="Logo URL" value={schema.organization.logo} onChange={(v) => patch("organization", { logo: v })} placeholder="https://www.example.com/logo.png" mono inputMode="url" />
        <AreaField id="s-org-same" label="Profiles" value={schema.organization.sameAs} onChange={(v) => patch("organization", { sameAs: v })} placeholder={"https://www.linkedin.com/company/…\nhttps://github.com/…"} rows={3} mono hint="Social and directory profile URLs, one per line." />
      </SchemaCard>

      <SchemaCard id="s-article" title="Article" blurb="For posts, news and guides." on={schema.article.on} onToggle={(on) => patch("article", { on })}>
        <Field id="s-article-type" label="Type">
          <Select value={schema.article.type} onValueChange={(v) => patch("article", { type: v as SchemaState["article"]["type"] })}>
            <SelectTrigger id="s-article-type" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Article">Article</SelectItem>
              <SelectItem value="BlogPosting">BlogPosting</SelectItem>
              <SelectItem value="NewsArticle">NewsArticle</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <TextField id="s-article-headline" label="Headline" value={schema.article.headline} onChange={(v) => patch("article", { headline: v })} placeholder="Uses the social title when empty" maxLength={200} />
        <TextField id="s-article-image" label="Image URL" value={schema.article.image} onChange={(v) => patch("article", { image: v })} placeholder="Uses the social image when empty" mono inputMode="url" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="s-article-published" label="Published" value={schema.article.datePublished} onChange={(v) => patch("article", { datePublished: v })} rawPlaceholder={!!meta.articlePublished} placeholder={meta.articlePublished || "2026-03-14T09:30:00Z"} mono maxLength={40} />
          <TextField id="s-article-modified" label="Modified" value={schema.article.dateModified} onChange={(v) => patch("article", { dateModified: v })} rawPlaceholder={!!meta.articleModified} placeholder={meta.articleModified || "Optional"} mono maxLength={40} />
          <TextField id="s-article-author" label="Author name" value={schema.article.authorName} onChange={(v) => patch("article", { authorName: v })} rawPlaceholder={!!meta.author.trim()} placeholder={fallback(meta.author, "author")} />
          <TextField id="s-article-author-url" label="Author URL" value={schema.article.authorUrl} onChange={(v) => patch("article", { authorUrl: v })} placeholder="Optional" mono inputMode="url" />
          <TextField id="s-article-publisher" label="Publisher name" value={schema.article.publisherName} onChange={(v) => patch("article", { publisherName: v })} rawPlaceholder={!!meta.siteName.trim()} placeholder={fallback(meta.siteName, "site name")} />
          <TextField id="s-article-publisher-logo" label="Publisher logo URL" value={schema.article.publisherLogo} onChange={(v) => patch("article", { publisherLogo: v })} placeholder="Optional" mono inputMode="url" />
        </div>
      </SchemaCard>

      <SchemaCard id="s-product" title="Product" blurb="Price, availability and rating for one product." on={schema.product.on} onToggle={(on) => patch("product", { on })}>
        <TextField id="s-product-name" label="Name" value={schema.product.name} onChange={(v) => patch("product", { name: v, exampleName: false })} placeholder="Uses the social title when empty" maxLength={200} />
        <AreaField id="s-product-description" label="Description" value={schema.product.description} onChange={(v) => patch("product", { description: v })} placeholder="Uses the social description when empty" rows={2} />
        <TextField id="s-product-image" label="Image URL" value={schema.product.image} onChange={(v) => patch("product", { image: v })} placeholder="Uses the social image when empty" mono inputMode="url" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="s-product-brand" label="Brand" value={schema.product.brand} onChange={(v) => patch("product", { brand: v })} rawPlaceholder={!!meta.productBrand} placeholder={meta.productBrand || "Optional"} />
          <TextField id="s-product-sku" label="SKU" value={schema.product.sku} onChange={(v) => patch("product", { sku: v })} placeholder="Optional" mono maxLength={80} />
          <TextField id="s-product-price" label="Price" value={schema.product.price} onChange={(v) => patch("product", { price: v })} rawPlaceholder={!!meta.productPrice} placeholder={meta.productPrice || "49.00"} mono inputMode="decimal" maxLength={20} />
          <TextField id="s-product-currency" label="Currency" value={schema.product.currency} onChange={(v) => patch("product", { currency: v })} rawPlaceholder={!!meta.productCurrency} placeholder={meta.productCurrency || "USD"} mono maxLength={3} />
          <Field id="s-product-availability" label="Availability">
            <Select value={schema.product.availability || "InStock"} onValueChange={(v) => patch("product", { availability: v })}>
              <SelectTrigger translate="no" id="s-product-availability" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["InStock", "OutOfStock", "PreOrder", "BackOrder", "Discontinued", "LimitedAvailability", "SoldOut"].map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
                {schema.product.availability && !["InStock", "OutOfStock", "PreOrder", "BackOrder", "Discontinued", "LimitedAvailability", "SoldOut"].includes(schema.product.availability) ? (
                  <SelectItem translate="no" value={schema.product.availability}>{schema.product.availability}</SelectItem>
                ) : null}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="s-product-rating" label="Rating value" value={schema.product.ratingValue} onChange={(v) => patch("product", { ratingValue: v })} placeholder="4.6" mono inputMode="decimal" maxLength={6} hint="Only add ratings that are shown on the page." />
          <TextField id="s-product-reviews" label="Review count" value={schema.product.reviewCount} onChange={(v) => patch("product", { reviewCount: v })} placeholder="128" mono inputMode="numeric" maxLength={9} />
        </div>
      </SchemaCard>

      <SchemaCard id="s-faq" title="FAQPage" blurb="Questions and answers that appear on the page." on={schema.faq.on} onToggle={(on) => update((s) => ({ ...s, faq: { ...s.faq, on } }))}>
        <ol className="space-y-4">
          {schema.faq.items.map((item, index) => (
            <li key={index} className="space-y-2 rounded-lg bg-muted/40 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Question {index + 1}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove question ${index + 1}`}
                  disabled={schema.faq.items.length === 1}
                  onClick={() => update((s) => ({ ...s, faq: { ...s.faq, items: s.faq.items.filter((_, i) => i !== index) } }))}
                >
                  <Trash2 />
                </Button>
              </div>
              <TextField
                id={`s-faq-q-${index}`}
                label="Question"
                value={item.q}
                onChange={(v) => update((s) => ({ ...s, faq: { ...s.faq, items: s.faq.items.map((it, i) => (i === index ? { ...it, q: v, exampleQ: false } : it)) } }))}
                maxLength={300}
              />
              <AreaField
                id={`s-faq-a-${index}`}
                label="Answer"
                value={item.a}
                onChange={(v) => update((s) => ({ ...s, faq: { ...s.faq, items: s.faq.items.map((it, i) => (i === index ? { ...it, a: v, exampleA: false } : it)) } }))}
                rows={2}
              />
            </li>
          ))}
        </ol>
        <Button type="button" variant="outline" size="sm" disabled={schema.faq.items.length >= 50} onClick={() => update((s) => ({ ...s, faq: { ...s.faq, items: [...s.faq.items, { q: "", a: "" }] } }))}>
          <Plus /> Add a question
        </Button>
      </SchemaCard>

      <SchemaCard id="s-crumbs" title="BreadcrumbList" blurb="The trail from the home page to this page." on={schema.breadcrumbs.on} onToggle={(on) => update((s) => ({ ...s, breadcrumbs: { ...s.breadcrumbs, on } }))}>
        <ol className="space-y-3">
          {schema.breadcrumbs.items.map((item, index) => (
            <li key={index} className="flex items-end gap-2">
              <span className="tabular w-5 pb-2 text-xs text-muted-foreground">{index + 1}.</span>
              <TextField
                id={`s-crumb-name-${index}`}
                label="Name"
                className="w-2/5"
                value={item.name}
                onChange={(v) => update((s) => ({ ...s, breadcrumbs: { ...s.breadcrumbs, items: s.breadcrumbs.items.map((it, i) => (i === index ? { ...it, name: v, exampleName: false } : it)) } }))}
                maxLength={200}
              />
              <TextField
                id={`s-crumb-url-${index}`}
                label="URL"
                className="min-w-0 flex-1"
                value={item.url}
                placeholder={index === schema.breadcrumbs.items.length - 1 ? "Optional for the last step" : "https://…"}
                onChange={(v) => update((s) => ({ ...s, breadcrumbs: { ...s.breadcrumbs, items: s.breadcrumbs.items.map((it, i) => (i === index ? { ...it, url: v } : it)) } }))}
                mono
                inputMode="url"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove step ${index + 1}`}
                disabled={schema.breadcrumbs.items.length === 1}
                onClick={() => update((s) => ({ ...s, breadcrumbs: { ...s.breadcrumbs, items: s.breadcrumbs.items.filter((_, i) => i !== index) } }))}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ol>
        <Button type="button" variant="outline" size="sm" disabled={schema.breadcrumbs.items.length >= 30} onClick={() => update((s) => ({ ...s, breadcrumbs: { ...s.breadcrumbs, items: [...s.breadcrumbs.items, { name: "", url: "" }] } }))}>
          <Plus /> Add a step
        </Button>
      </SchemaCard>
    </div>
  );
}

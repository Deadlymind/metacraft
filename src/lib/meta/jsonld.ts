import type { Project, SchemaKind } from "./types";
import { originOf, splitLines } from "./url";

export interface JsonLdBlock {
  kind: SchemaKind;
  label: string;
  data: Record<string, unknown>;
}

export const schemaLabels: Record<SchemaKind, string> = {
  website: "WebSite",
  organization: "Organization",
  article: "Article",
  product: "Product",
  faq: "FAQPage",
  breadcrumbs: "BreadcrumbList",
};

/** Removes empty strings, empty arrays and objects that only hold an `@type`. */
function prune(value: unknown): unknown {
  if (typeof value === "string") {
    const v = value.trim();
    return v === "" ? undefined : v;
  }
  if (Array.isArray(value)) {
    const items = value.map(prune).filter((v) => v !== undefined);
    return items.length ? items : undefined;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const p = prune(v);
      if (p !== undefined) out[k] = p;
    }
    const keys = Object.keys(out).filter((k) => !k.startsWith("@"));
    return keys.length ? out : undefined;
  }
  return value ?? undefined;
}

function block(kind: SchemaKind, data: Record<string, unknown>): JsonLdBlock | null {
  const pruned = prune(data) as Record<string, unknown> | undefined;
  if (!pruned) return null;
  return { kind, label: schemaLabels[kind], data: { "@context": "https://schema.org", ...pruned } };
}

function numberOrText(value: string): number | string {
  const v = value.trim();
  return /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v;
}

export function buildJsonLd({ meta, schema }: Project): JsonLdBlock[] {
  const origin = originOf(meta.canonical);
  const title = meta.ogTitle.trim() || meta.title.trim();
  const description = meta.ogDescription.trim() || meta.description.trim();
  const blocks: (JsonLdBlock | null)[] = [];

  if (schema.website.on) {
    const s = schema.website;
    const searchUrl = s.searchUrl.trim();
    blocks.push(
      block("website", {
        "@type": "WebSite",
        name: s.name || meta.siteName,
        url: s.url || origin,
        potentialAction: searchUrl
          ? {
              "@type": "SearchAction",
              target: { "@type": "EntryPoint", urlTemplate: searchUrl },
              "query-input": "required name=search_term_string",
            }
          : undefined,
      }),
    );
  }

  if (schema.organization.on) {
    const s = schema.organization;
    blocks.push(
      block("organization", {
        "@type": "Organization",
        name: s.name || meta.siteName,
        url: s.url || origin,
        logo: s.logo,
        sameAs: splitLines(s.sameAs),
      }),
    );
  }

  if (schema.article.on) {
    const s = schema.article;
    blocks.push(
      block("article", {
        "@type": s.type,
        headline: s.headline || title,
        description,
        image: [s.image || meta.ogImage],
        datePublished: s.datePublished || meta.articlePublished,
        dateModified: s.dateModified || meta.articleModified,
        author: { "@type": "Person", name: s.authorName || meta.author, url: s.authorUrl },
        publisher: {
          "@type": "Organization",
          name: s.publisherName || meta.siteName,
          logo: { "@type": "ImageObject", url: s.publisherLogo },
        },
        mainEntityOfPage: meta.canonical,
      }),
    );
  }

  if (schema.product.on) {
    const s = schema.product;
    const price = s.price || meta.productPrice;
    const availability = (s.availability || "").trim();
    const hasRating = s.ratingValue.trim() !== "" && s.reviewCount.trim() !== "";
    blocks.push(
      block("product", {
        "@type": "Product",
        name: s.name || title,
        description: s.description || description,
        image: [s.image || meta.ogImage],
        sku: s.sku,
        brand: { "@type": "Brand", name: s.brand || meta.productBrand },
        offers: price.trim()
          ? {
              "@type": "Offer",
              url: meta.canonical,
              price: numberOrText(price),
              priceCurrency: (s.currency || meta.productCurrency).toUpperCase(),
              availability: availability ? `https://schema.org/${availability}` : undefined,
            }
          : undefined,
        aggregateRating: hasRating
          ? { "@type": "AggregateRating", ratingValue: numberOrText(s.ratingValue), reviewCount: numberOrText(s.reviewCount) }
          : undefined,
      }),
    );
  }

  if (schema.faq.on) {
    const items = schema.faq.items.filter((i) => i.q.trim() && i.a.trim());
    blocks.push(
      block("faq", {
        "@type": "FAQPage",
        mainEntity: items.map((i) => ({
          "@type": "Question",
          name: i.q,
          acceptedAnswer: { "@type": "Answer", text: i.a },
        })),
      }),
    );
  }

  if (schema.breadcrumbs.on) {
    const items = schema.breadcrumbs.items.filter((i) => i.name.trim());
    blocks.push(
      block("breadcrumbs", {
        "@type": "BreadcrumbList",
        itemListElement: items.map((i, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: i.name,
          item: i.url || (index === 0 ? origin : ""),
        })),
      }),
    );
  }

  return blocks.filter((b): b is JsonLdBlock => b !== null);
}

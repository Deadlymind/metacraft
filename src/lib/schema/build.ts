// Turns the forms into JSON-LD. Blank fields fall back to what the rest of the page already says.
import type { Project, SchemaKind } from "@/lib/meta/types";
import { originOf, splitLines } from "@/lib/meta/url";

export interface JsonLdBlock {
  kind: SchemaKind;
  data: Record<string, unknown>;
}

export const typeNames: Record<SchemaKind, string> = {
  website: "WebSite",
  organization: "Organization",
  article: "Article",
  product: "Product",
  event: "Event",
  recipe: "Recipe",
  faq: "FAQPage",
  breadcrumbs: "BreadcrumbList",
};
export const kinds = Object.keys(typeNames) as SchemaKind[];

/** Removes empty strings, empty lists and objects that only hold an `@type`. */
function prune(value: unknown): unknown {
  if (typeof value === "string") return value.trim() || undefined;
  if (Array.isArray(value)) {
    const items = value.map(prune).filter((one) => one !== undefined);
    return items.length ? items : undefined;
  }
  if (value && typeof value === "object") {
    const kept = Object.entries(value).flatMap(([key, one]) => {
      const clean = prune(one);
      return clean === undefined ? [] : [[key, clean] as const];
    });
    return kept.some(([key]) => !key.startsWith("@")) ? Object.fromEntries(kept) : undefined;
  }
  return value ?? undefined;
}

/** A plain number as a number, everything else as it was typed. */
function amount(value: string): number | string {
  const clean = value.trim();
  return /^-?\d+(\.\d+)?$/.test(clean) ? Number(clean) : clean;
}

const onSchemaOrg = (word: string): string | undefined => (word.trim() ? `https://schema.org/${word.trim()}` : undefined);

/** `95` minutes as ISO 8601 writes them: `PT1H35M`. Anything that is not a number of minutes stays as typed. */
export function duration(minutes: string): string {
  const clean = minutes.trim();
  if (!/^\d+$/.test(clean)) return clean;
  const all = Number(clean);
  if (!all) return "";
  const hours = Math.floor(all / 60);
  return `PT${hours ? `${hours}H` : ""}${all % 60 ? `${all % 60}M` : ""}`;
}

const rating = (value: string, count: string) => (value.trim() && count.trim() ? { "@type": "AggregateRating", ratingValue: amount(value), reviewCount: amount(count) } : undefined);

type Maker = (project: Project, page: { origin: string; title: string; description: string }) => Record<string, unknown>;

const makers: Record<SchemaKind, Maker> = {
  website: ({ meta, schema: { website: own } }, { origin }) => ({
    "@type": "WebSite",
    name: own.name || meta.siteName,
    url: own.url || origin,
    potentialAction: own.searchUrl.trim() ? { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: own.searchUrl }, "query-input": "required name=search_term_string" } : undefined,
  }),
  organization: ({ meta, schema: { organization: own } }, { origin }) => ({
    "@type": "Organization",
    name: own.name || meta.siteName,
    url: own.url || origin,
    logo: own.logo,
    sameAs: splitLines(own.sameAs),
  }),
  article: ({ meta, schema: { article: own } }, { title, description }) => ({
    "@type": own.type,
    headline: own.headline || title,
    description,
    image: [own.image || meta.ogImage],
    datePublished: own.datePublished || meta.articlePublished,
    dateModified: own.dateModified || meta.articleModified,
    author: { "@type": "Person", name: own.authorName || meta.author, url: own.authorUrl },
    publisher: { "@type": "Organization", name: own.publisherName || meta.siteName, logo: { "@type": "ImageObject", url: own.publisherLogo } },
    mainEntityOfPage: meta.canonical,
  }),
  product: ({ meta, schema: { product: own } }, { title, description }) => {
    const price = own.price || meta.productPrice;
    return {
      "@type": "Product",
      name: own.name || title,
      description: own.description || description,
      image: [own.image || meta.ogImage],
      sku: own.sku,
      brand: { "@type": "Brand", name: own.brand || meta.productBrand },
      offers: price.trim() ? { "@type": "Offer", url: meta.canonical, price: amount(price), priceCurrency: (own.currency || meta.productCurrency).toUpperCase(), availability: onSchemaOrg(own.availability) } : undefined,
      aggregateRating: rating(own.ratingValue, own.reviewCount),
    };
  },
  event: ({ meta, schema: { event: own } }, { title, description }) => ({
    "@type": "Event",
    name: own.name || title,
    description: own.description || description,
    image: [own.image || meta.ogImage],
    startDate: own.startDate,
    endDate: own.endDate,
    eventStatus: onSchemaOrg(own.status),
    previousStartDate: own.status === "EventRescheduled" ? own.previousStartDate : undefined,
    location: { "@type": "Place", name: own.placeName, address: { "@type": "PostalAddress", streetAddress: own.street, addressLocality: own.city, postalCode: own.postalCode, addressCountry: own.country } },
    organizer: { "@type": "Organization", name: own.organizerName || meta.siteName, url: own.organizerUrl },
    performer: { "@type": "PerformingGroup", name: own.performer },
    offers: own.price.trim() || own.ticketUrl.trim() ? { "@type": "Offer", url: own.ticketUrl, price: own.price.trim() ? amount(own.price) : undefined, priceCurrency: own.currency.toUpperCase(), availability: onSchemaOrg(own.availability), validFrom: own.ticketsFrom } : undefined,
  }),
  recipe: ({ meta, schema: { recipe: own } }, { title, description }) => {
    const both = [own.prepMinutes, own.cookMinutes].map((one) => one.trim());
    const total = both.every((one) => /^\d+$/.test(one)) ? String(Number(both[0]) + Number(both[1])) : "";
    return {
      "@type": "Recipe",
      name: own.name || title,
      description: own.description || description,
      image: [own.image || meta.ogImage],
      author: { "@type": "Person", name: own.author || meta.author },
      datePublished: own.datePublished || meta.articlePublished,
      prepTime: duration(own.prepMinutes),
      cookTime: duration(own.cookMinutes),
      totalTime: duration(total),
      recipeYield: own.servings,
      recipeCategory: own.category,
      recipeCuisine: own.cuisine,
      nutrition: { "@type": "NutritionInformation", calories: /^\d+$/.test(own.calories.trim()) ? `${own.calories.trim()} calories` : own.calories },
      recipeIngredient: splitLines(own.ingredients),
      recipeInstructions: splitLines(own.steps).map((text) => ({ "@type": "HowToStep", text })),
      aggregateRating: rating(own.ratingValue, own.reviewCount),
    };
  },
  faq: ({ schema }) => ({
    "@type": "FAQPage",
    mainEntity: schema.faq.items.filter((one) => one.q.trim() && one.a.trim()).map((one) => ({ "@type": "Question", name: one.q, acceptedAnswer: { "@type": "Answer", text: one.a } })),
  }),
  breadcrumbs: ({ schema }, { origin }) => ({
    "@type": "BreadcrumbList",
    itemListElement: schema.breadcrumbs.items.filter((one) => one.name.trim()).map((one, index) => ({ "@type": "ListItem", position: index + 1, name: one.name, item: one.url || (index === 0 ? origin : "") })),
  }),
};

/** The JSON-LD of one kind, whether it is switched on or not, or null while its form says nothing. */
export function buildOne(project: Project, kind: SchemaKind): JsonLdBlock | null {
  const { meta } = project;
  const data = prune(makers[kind](project, { origin: originOf(meta.canonical), title: meta.ogTitle.trim() || meta.title.trim(), description: meta.ogDescription.trim() || meta.description.trim() }));
  return data ? { kind, data: { "@context": "https://schema.org", ...(data as Record<string, unknown>) } } : null;
}

export const buildJsonLd = (project: Project): JsonLdBlock[] => kinds.filter((kind) => project.schema[kind].on).flatMap((kind) => buildOne(project, kind) ?? []);

export type OgType = "website" | "article" | "product" | "profile";
export type TwitterCard = "summary_large_image" | "summary";
export type ImagePreview = "" | "none" | "standard" | "large";

/** Everything the head form edits. Flat on purpose, so one setter covers every field. */
export interface MetaState {
  title: string;
  description: string;
  canonical: string;
  siteName: string;
  /** BCP 47 language tag for `<html lang>`, for example `en` or `en-GB`. */
  lang: string;
  /** Open Graph locale, for example `en_US`. */
  locale: string;
  author: string;
  themeColor: string;
  /** Include `<meta charset>` and the viewport tag. */
  includeBasics: boolean;

  robotsIndex: boolean;
  robotsFollow: boolean;
  noarchive: boolean;
  nosnippet: boolean;
  noimageindex: boolean;
  notranslate: boolean;
  /** "" (not set), "-1" (no limit) or a number of characters. */
  maxSnippet: string;
  maxImagePreview: ImagePreview;
  /** "" (not set), "-1" (no limit) or a number of seconds. */
  maxVideoPreview: string;

  ogType: OgType;
  /** Blank means "use the page title". */
  ogTitle: string;
  /** Blank means "use the meta description". */
  ogDescription: string;
  ogImage: string;
  ogImageAlt: string;
  ogImageWidth: string;
  ogImageHeight: string;

  articlePublished: string;
  articleModified: string;
  articleAuthor: string;
  articleSection: string;
  /** Comma separated. */
  articleTags: string;

  productPrice: string;
  productCurrency: string;
  productAvailability: string;
  productBrand: string;

  profileFirstName: string;
  profileLastName: string;
  profileUsername: string;

  twitterCard: TwitterCard;
  twitterSite: string;
  twitterCreator: string;

  iconIco: string;
  iconSvg: string;
  iconApple: string;
  manifest: string;
}

export type MetaKey = keyof MetaState;
export type StringKey = { [K in MetaKey]: MetaState[K] extends string ? K : never }[MetaKey];
export type BooleanKey = { [K in MetaKey]: MetaState[K] extends boolean ? K : never }[MetaKey];

export interface FaqItem {
  exampleQ?: boolean;
  exampleA?: boolean;
  q: string;
  a: string;
}

export interface Crumb {
  exampleName?: boolean;
  name: string;
  url: string;
}

/** JSON-LD forms. Blank fields fall back to the matching head field where one exists. */
export interface SchemaState {
  /** Add the JSON-LD scripts to the generated head block. */
  inHead: boolean;
  website: { on: boolean; name: string; url: string; searchUrl: string };
  organization: { on: boolean; name: string; url: string; logo: string; sameAs: string };
  article: {
    on: boolean;
    type: "Article" | "BlogPosting" | "NewsArticle";
    headline: string;
    image: string;
    datePublished: string;
    dateModified: string;
    authorName: string;
    authorUrl: string;
    publisherName: string;
    publisherLogo: string;
  };
  product: {
    exampleName: boolean;
    on: boolean;
    name: string;
    description: string;
    image: string;
    brand: string;
    sku: string;
    price: string;
    currency: string;
    availability: string;
    ratingValue: string;
    reviewCount: string;
  };
  faq: { on: boolean; items: FaqItem[] };
  breadcrumbs: { on: boolean; items: Crumb[] };
}

export type SchemaKind = "website" | "organization" | "article" | "product" | "faq" | "breadcrumbs";

export interface FilesState {
  robotsMode: "allow" | "block";
  /** Paths to disallow, one per line. */
  disallow: string;
  includeSitemapLine: boolean;
  /** Blank means "<origin>/sitemap.xml". */
  sitemapUrl: string;
  /** URLs or paths, one per line. Blank means "just the canonical URL". */
  sitemapUrls: string;
  changefreq: "" | "daily" | "weekly" | "monthly" | "yearly";
  lastmod: boolean;
}

export interface Project {
  /** Unedited example fields are stored in English and localized only for display and export. */
  exampleFields?: string[];
  meta: MetaState;
  schema: SchemaState;
  files: FilesState;
}

export const emptyMeta: MetaState = {
  title: "",
  description: "",
  canonical: "",
  siteName: "",
  lang: "en",
  locale: "en_US",
  author: "",
  themeColor: "",
  includeBasics: true,
  robotsIndex: true,
  robotsFollow: true,
  noarchive: false,
  nosnippet: false,
  noimageindex: false,
  notranslate: false,
  maxSnippet: "",
  maxImagePreview: "",
  maxVideoPreview: "",
  ogType: "website",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  ogImageAlt: "",
  ogImageWidth: "",
  ogImageHeight: "",
  articlePublished: "",
  articleModified: "",
  articleAuthor: "",
  articleSection: "",
  articleTags: "",
  productPrice: "",
  productCurrency: "",
  productAvailability: "",
  productBrand: "",
  profileFirstName: "",
  profileLastName: "",
  profileUsername: "",
  twitterCard: "summary_large_image",
  twitterSite: "",
  twitterCreator: "",
  iconIco: "",
  iconSvg: "",
  iconApple: "",
  manifest: "",
};

export const emptySchema: SchemaState = {
  inHead: true,
  website: { on: false, name: "", url: "", searchUrl: "" },
  organization: { on: false, name: "", url: "", logo: "", sameAs: "" },
  article: {
    on: false,
    type: "Article",
    headline: "",
    image: "",
    datePublished: "",
    dateModified: "",
    authorName: "",
    authorUrl: "",
    publisherName: "",
    publisherLogo: "",
  },
  product: {
    exampleName: false,
    on: false,
    name: "",
    description: "",
    image: "",
    brand: "",
    sku: "",
    price: "",
    currency: "",
    availability: "InStock",
    ratingValue: "",
    reviewCount: "",
  },
  faq: { on: false, items: [{ q: "", a: "" }] },
  breadcrumbs: { on: false, items: [{ name: "Home", url: "", exampleName: true }] },
};

export const emptyFiles: FilesState = {
  robotsMode: "allow",
  disallow: "",
  includeSitemapLine: true,
  sitemapUrl: "",
  sitemapUrls: "",
  changefreq: "",
  lastmod: true,
};

export function emptyProject(): Project {
  return structuredCloneSafe({ meta: emptyMeta, schema: emptySchema, files: emptyFiles });
}

export function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Rebuilds a project from untrusted JSON (localStorage), keeping only known keys with the
 * right types, so an old or hand-edited save can never crash the form.
 */
export function coerceProject(input: unknown): Project {
  const base = emptyProject();
  if (!input || typeof input !== "object") return base;
  const src = input as Record<string, unknown>;
  mergeKnown(base.meta as unknown as Record<string, unknown>, src.meta);
  mergeKnown(base.files as unknown as Record<string, unknown>, src.files);
  if (Array.isArray(src.exampleFields)) {
    base.exampleFields = src.exampleFields.filter((v): v is string => typeof v === "string").slice(0, 16);
  }
  const schema = src.schema;
  if (schema && typeof schema === "object") {
    const s = schema as Record<string, unknown>;
    if (typeof s.inHead === "boolean") base.schema.inHead = s.inHead;
    for (const key of ["website", "organization", "article", "product"] as const) {
      mergeKnown(base.schema[key] as unknown as Record<string, unknown>, s[key]);
    }
    const faq = s.faq as { on?: unknown; items?: unknown } | undefined;
    if (faq && typeof faq === "object") {
      if (typeof faq.on === "boolean") base.schema.faq.on = faq.on;
      if (Array.isArray(faq.items)) {
        const items = faq.items
          .filter((i): i is Record<string, unknown> => !!i && typeof i === "object")
          .map((i) => ({ exampleQ: i.exampleQ === true, exampleA: i.exampleA === true, q: typeof i.q === "string" ? i.q : "", a: typeof i.a === "string" ? i.a : "" }));
        if (items.length) base.schema.faq.items = items.slice(0, 50);
      }
    }
    const crumbs = s.breadcrumbs as { on?: unknown; items?: unknown } | undefined;
    if (crumbs && typeof crumbs === "object") {
      if (typeof crumbs.on === "boolean") base.schema.breadcrumbs.on = crumbs.on;
      if (Array.isArray(crumbs.items)) {
        const items = crumbs.items
          .filter((i): i is Record<string, unknown> => !!i && typeof i === "object")
          .map((i) => ({ exampleName: i.exampleName === true, name: typeof i.name === "string" ? i.name : "", url: typeof i.url === "string" ? i.url : "" }));
        if (items.length) base.schema.breadcrumbs.items = items.slice(0, 30);
      }
    }
  }
  if (!["website", "article", "product", "profile"].includes(base.meta.ogType)) base.meta.ogType = "website";
  if (!["summary", "summary_large_image"].includes(base.meta.twitterCard)) base.meta.twitterCard = "summary_large_image";
  if (!["", "none", "standard", "large"].includes(base.meta.maxImagePreview)) base.meta.maxImagePreview = "";
  if (!["allow", "block"].includes(base.files.robotsMode)) base.files.robotsMode = "allow";
  if (!["", "daily", "weekly", "monthly", "yearly"].includes(base.files.changefreq)) base.files.changefreq = "";
  if (!["Article", "BlogPosting", "NewsArticle"].includes(base.schema.article.type)) base.schema.article.type = "Article";
  return base;
}

function mergeKnown(target: Record<string, unknown>, source: unknown) {
  if (!source || typeof source !== "object") return;
  const src = source as Record<string, unknown>;
  for (const key of Object.keys(target)) {
    if (typeof src[key] === typeof target[key]) target[key] = src[key];
  }
}

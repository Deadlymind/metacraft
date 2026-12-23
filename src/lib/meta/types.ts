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
  /** "" or the ISO 8601 day after which search engines should drop the page. */
  unavailableAfter: string;
  /** Bing's own rules for AI, which replace noarchive and nocache there in 2027. */
  bingTraining: "" | "disallow";
  bingGrounding: "" | "disallow" | "disallowextended";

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
  event: {
    on: boolean;
    name: string;
    description: string;
    image: string;
    startDate: string;
    endDate: string;
    status: "EventScheduled" | "EventRescheduled" | "EventPostponed" | "EventCancelled";
    previousStartDate: string;
    placeName: string;
    street: string;
    city: string;
    postalCode: string;
    country: string;
    organizerName: string;
    organizerUrl: string;
    performer: string;
    price: string;
    currency: string;
    availability: string;
    ticketUrl: string;
    ticketsFrom: string;
  };
  recipe: {
    on: boolean;
    name: string;
    description: string;
    image: string;
    author: string;
    datePublished: string;
    prepMinutes: string;
    cookMinutes: string;
    servings: string;
    category: string;
    cuisine: string;
    calories: string;
    /** One per line. */
    ingredients: string;
    /** One per line. */
    steps: string;
    ratingValue: string;
    reviewCount: string;
  };
  faq: { on: boolean; items: FaqItem[] };
  breadcrumbs: { on: boolean; items: Crumb[] };
}

export type SchemaKind = "website" | "organization" | "article" | "product" | "event" | "recipe" | "faq" | "breadcrumbs";
/** The kinds whose form is one flat object. */
export type FlatKind = Exclude<SchemaKind, "faq" | "breadcrumbs">;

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

export interface LanguageVersion {
  /** hreflang value, such as `de` or `pt-BR`. */
  lang: string;
  url: string;
}

/** Other language versions of the same page. */
export interface LanguagesState {
  items: LanguageVersion[];
  /** Address for everybody whose language is not in the list, or "". */
  fallback: string;
}

export interface Project {
  /**
   * Fields of an example that nobody has edited yet, as paths ("title", "schema.event.name"). Their texts are
   * stored in English and shown and exported in the language of the visitor.
   */
  exampleFields?: string[];
  meta: MetaState;
  schema: SchemaState;
  files: FilesState;
  languages: LanguagesState;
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
  unavailableAfter: "",
  bingTraining: "",
  bingGrounding: "",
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
  event: {
    on: false,
    name: "",
    description: "",
    image: "",
    startDate: "",
    endDate: "",
    status: "EventScheduled",
    previousStartDate: "",
    placeName: "",
    street: "",
    city: "",
    postalCode: "",
    country: "",
    organizerName: "",
    organizerUrl: "",
    performer: "",
    price: "",
    currency: "",
    availability: "InStock",
    ticketUrl: "",
    ticketsFrom: "",
  },
  recipe: {
    on: false,
    name: "",
    description: "",
    image: "",
    author: "",
    datePublished: "",
    prepMinutes: "",
    cookMinutes: "",
    servings: "",
    category: "",
    cuisine: "",
    calories: "",
    ingredients: "",
    steps: "",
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
  // A date nobody checked is worse than none, so it is written only when somebody asks for it.
  lastmod: false,
};

export const emptyLanguages: LanguagesState = { items: [], fallback: "" };

const copyOf = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export function emptyProject(): Project {
  return copyOf({ meta: emptyMeta, schema: emptySchema, files: emptyFiles, languages: emptyLanguages });
}

export const most = { questions: 50, crumbs: 30, languages: 60 } as const;

export const flatKinds = ["website", "organization", "article", "product", "event", "recipe"] as const satisfies readonly FlatKind[];

type Loose = Record<string, unknown>;
const isObject = (value: unknown): value is Loose => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const word = (value: unknown): string => (typeof value === "string" ? value : "");

/** Takes over the known keys that hold the right type, and nothing else. */
function takeKnown(target: object, source: unknown): void {
  if (!isObject(source)) return;
  const into = target as Loose;
  for (const key of Object.keys(into)) if (typeof source[key] === typeof into[key]) into[key] = source[key];
}

/** A value from a fixed list, or the first one. */
function oneOf<T extends string>(value: string, list: readonly T[]): T {
  return (list as readonly string[]).includes(value) ? (value as T) : list[0];
}

/**
 * Rebuilds a project from untrusted JSON, keeping only known keys with the right types, so an old
 * or hand-edited save can never crash the form. Everything the first version of MetaCraft wrote
 * has the same shape, only without the newer parts.
 */
export function coerceProject(input: unknown): Project {
  const base = emptyProject();
  if (!isObject(input)) return base;
  takeKnown(base.meta, input.meta);
  takeKnown(base.files, input.files);
  if (Array.isArray(input.exampleFields)) base.exampleFields = input.exampleFields.filter((one): one is string => typeof one === "string").slice(0, 120);
  if (isObject(input.schema)) {
    const from = input.schema;
    if (typeof from.inHead === "boolean") base.schema.inHead = from.inHead;
    for (const kind of flatKinds) takeKnown(base.schema[kind], from[kind]);
    if (isObject(from.faq)) {
      if (typeof from.faq.on === "boolean") base.schema.faq.on = from.faq.on;
      const items = (Array.isArray(from.faq.items) ? from.faq.items : []).filter(isObject).map((one) => ({ exampleQ: one.exampleQ === true, exampleA: one.exampleA === true, q: word(one.q), a: word(one.a) }));
      if (items.length) base.schema.faq.items = items.slice(0, most.questions);
    }
    if (isObject(from.breadcrumbs)) {
      if (typeof from.breadcrumbs.on === "boolean") base.schema.breadcrumbs.on = from.breadcrumbs.on;
      const items = (Array.isArray(from.breadcrumbs.items) ? from.breadcrumbs.items : []).filter(isObject).map((one) => ({ exampleName: one.exampleName === true, name: word(one.name), url: word(one.url) }));
      if (items.length) base.schema.breadcrumbs.items = items.slice(0, most.crumbs);
    }
  }
  if (isObject(input.languages)) {
    base.languages.fallback = word(input.languages.fallback);
    base.languages.items = (Array.isArray(input.languages.items) ? input.languages.items : []).filter(isObject).map((one) => ({ lang: word(one.lang), url: word(one.url) })).slice(0, most.languages);
  }
  const { meta, files, schema } = base;
  meta.ogType = oneOf(meta.ogType, ["website", "article", "product", "profile"]);
  meta.twitterCard = oneOf(meta.twitterCard, ["summary_large_image", "summary"]);
  meta.maxImagePreview = oneOf(meta.maxImagePreview, ["", "none", "standard", "large"]);
  meta.bingTraining = oneOf(meta.bingTraining, ["", "disallow"]);
  meta.bingGrounding = oneOf(meta.bingGrounding, ["", "disallow", "disallowextended"]);
  files.robotsMode = oneOf(files.robotsMode, ["allow", "block"]);
  files.changefreq = oneOf(files.changefreq, ["", "daily", "weekly", "monthly", "yearly"]);
  schema.article.type = oneOf(schema.article.type, ["Article", "BlogPosting", "NewsArticle"]);
  schema.event.status = oneOf(schema.event.status, ["EventScheduled", "EventRescheduled", "EventPostponed", "EventCancelled"]);
  return base;
}

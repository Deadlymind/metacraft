// Reads a head that somebody pasted into the form.
import { t } from "@/i18n";
import { attribute } from "@/lib/head/scan";
import { charsets, everything, type Head, isJsonLd, jsonBlocks, link, links, meta, metas, titles } from "@/lib/head/read";
import { familyOf, nodesOf, typesOf } from "@/lib/schema/check";
import { alternates } from "./languages";
import { emptyProject, most, type OgType, type Project, type SchemaState } from "./types";
import { isSvg, plainUrl } from "./url";

export type Imported = { project: Project; notes: string[] };

type Node = Record<string, unknown>;
const first = (value: unknown): unknown => (Array.isArray(value) ? value[0] : value);
const node = (value: unknown): Node => {
  const one = first(value);
  return one && typeof one === "object" ? (one as Node) : {};
};
const text = (value: unknown): string => {
  const one = first(value);
  return typeof one === "string" ? one.trim() : typeof one === "number" ? String(one) : "";
};
const nameOf = (value: unknown): string => text(value) || text(node(value).name);
const addressOf = (value: unknown): string => text(value) || text(node(value).url) || text(node(value).contentUrl) || text(node(value)["@id"]);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]);
const word = (value: unknown): string => text(value).replace(/^(https?:\/\/)?schema\.org\//i, "");

/** `PT1H30M` as `90`, or "" when it is no length of time. */
export function minutesOf(value: string): string {
  const parts = value.trim().match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+(?:\.\d+)?S)?)?$/);
  if (!parts || !/\d/.test(value)) return "";
  return String(Number(parts[1] ?? 0) * 1440 + Number(parts[2] ?? 0) * 60 + Number(parts[3] ?? 0));
}

/** All rules in one or more robots tags. A date may contain commas of its own. */
export function robotsRules(contents: readonly string[]): string[] {
  return contents.flatMap((content) => {
    const rules: string[] = [];
    for (const part of content.split(",")) {
      const rule = part.trim();
      const last = rules.at(-1);
      if (last && /^unavailable_after\s*:/i.test(last) && !/^[a-z_-]+(\s*:|$)/i.test(rule)) rules[rules.length - 1] = `${last}, ${rule}`;
      else if (rule) rules.push(rule);
    }
    return rules;
  });
}

/** Reads the rules into the form and gives back those it has no field for. */
function readRobots({ meta: m }: Project, contents: readonly string[]): string[] {
  return robotsRules(contents).filter((rule) => {
    const [, name, value = ""] = rule.match(/^([^:]+?)\s*(?::\s*(.*))?$/) ?? [];
    const key = (name ?? "").toLowerCase();
    if (key === "noindex" || key === "none") m.robotsIndex = false;
    if (key === "nofollow" || key === "none") m.robotsFollow = false;
    if (key === "noarchive" || key === "nosnippet" || key === "noimageindex" || key === "notranslate") m[key] = true;
    if (key === "max-snippet") m.maxSnippet = value;
    if (key === "max-video-preview") m.maxVideoPreview = value;
    if (key === "max-image-preview" && (value === "none" || value === "standard" || value === "large")) m.maxImagePreview = value;
    if (key === "unavailable_after") m.unavailableAfter = value;
    return !/^(all|index|follow|none|no(index|follow|archive|snippet|imageindex|translate)|max-(snippet|video-preview)|unavailable_after)$/.test(key) && !(key === "max-image-preview" && m.maxImagePreview === value);
  });
}

function readSchema(project: Project, nodes: readonly Node[], notes: string[]) {
  const s = project.schema;
  const taken = new Set<string>();
  const others = new Set<string>();
  for (const n of nodes) {
    const type = typesOf(n)[0] ?? "";
    const family = familyOf(n);
    const kind = family === "localbusiness" ? "organization" : family;
    if (!kind || !(kind in s) || taken.has(kind)) {
      if (type) others.add(type);
      continue;
    }
    taken.add(kind);
    const offer = node(n.offers);
    const price = text(offer.price) || text(node(offer.priceSpecification).price) || text(offer.lowPrice);
    const currency = text(offer.priceCurrency) || text(node(offer.priceSpecification).priceCurrency);
    const rating = node(n.aggregateRating);
    const base = { on: true, name: text(n.name), description: text(n.description), image: addressOf(n.image) };
    const stars = { ratingValue: text(rating.ratingValue), reviewCount: text(rating.reviewCount) || text(rating.ratingCount) };
    if (kind === "website") {
      const target = first(node(n.potentialAction).target);
      s.website = { on: true, name: text(n.name), url: text(n.url), searchUrl: text(target) || text(node(target).urlTemplate) };
    } else if (kind === "organization") {
      s.organization = { on: true, name: text(n.name), url: text(n.url), logo: addressOf(n.logo), sameAs: list(n.sameAs).filter((one) => typeof one === "string").join("\n") };
      if (type !== "Organization") notes.push(t("{type} was read as {known}. The form has no fields of its own for it.", { type, known: "Organization" }));
    } else if (kind === "article") {
      const known = type === "BlogPosting" || type === "NewsArticle" ? type : "Article";
      if (known !== type) notes.push(t("{type} was read as {known}. The form has no fields of its own for it.", { type, known }));
      s.article = {
        on: true,
        type: known,
        headline: text(n.headline) || text(n.name),
        image: addressOf(n.image),
        datePublished: text(n.datePublished),
        dateModified: text(n.dateModified),
        authorName: nameOf(n.author),
        authorUrl: text(node(n.author).url),
        publisherName: nameOf(n.publisher),
        publisherLogo: addressOf(node(n.publisher).logo),
      };
    } else if (kind === "product") {
      s.product = { ...base, ...stars, exampleName: false, brand: nameOf(n.brand), sku: text(n.sku), price, currency, availability: word(offer.availability) || "InStock" };
    } else if (kind === "event") {
      if (type !== "Event") notes.push(t("{type} was read as {known}. The form has no fields of its own for it.", { type, known: "Event" }));
      const place = node(list(n.location).find((one) => !typesOf(one).includes("VirtualLocation")));
      const address = node(place.address);
      const status = word(n.eventStatus);
      s.event = {
        ...base,
        startDate: text(n.startDate),
        endDate: text(n.endDate),
        status: status === "EventRescheduled" || status === "EventPostponed" || status === "EventCancelled" ? status : "EventScheduled",
        previousStartDate: text(n.previousStartDate),
        placeName: text(place.name),
        street: text(address.streetAddress) || text(place.address),
        city: text(address.addressLocality),
        postalCode: text(address.postalCode),
        country: nameOf(address.addressCountry),
        organizerName: nameOf(n.organizer),
        organizerUrl: text(node(n.organizer).url),
        performer: nameOf(n.performer),
        price,
        currency,
        availability: word(offer.availability) || "InStock",
        ticketUrl: text(offer.url),
        ticketsFrom: text(offer.validFrom),
      };
    } else if (kind === "recipe") {
      const steps = (value: unknown): string[] => list(value).flatMap((one) => (typeof one === "string" ? [one] : Array.isArray(node(one).itemListElement) ? steps(node(one).itemListElement) : [text(node(one).text) || text(node(one).name)]));
      s.recipe = {
        ...base,
        ...stars,
        author: nameOf(n.author),
        datePublished: text(n.datePublished),
        prepMinutes: minutesOf(text(n.prepTime)),
        cookMinutes: minutesOf(text(n.cookTime)) || (text(n.prepTime) ? "" : minutesOf(text(n.totalTime))),
        servings: text(n.recipeYield),
        category: text(n.recipeCategory),
        cuisine: text(n.recipeCuisine),
        calories: text(node(n.nutrition).calories).replace(/\D+$/, ""),
        ingredients: list(n.recipeIngredient).filter((one) => typeof one === "string").join("\n"),
        steps: steps(n.recipeInstructions).filter(Boolean).join("\n"),
      };
    } else if (kind === "faq") {
      const items = list(n.mainEntity).map((one) => ({ q: text(node(one).name), a: text(node(node(one).acceptedAnswer).text) })).filter(({ q, a }) => q || a);
      if (items.length > most.questions) notes.push(t("The form holds {count} questions. The rest was left out.", { count: most.questions }));
      if (items.length) s.faq = { on: true, items: items.slice(0, most.questions) };
    } else if (kind === "breadcrumbs") {
      const items = list(n.itemListElement).map((one) => ({ name: text(node(one).name) || text(node(node(one).item).name), url: addressOf(node(one).item) })).filter(({ name, url }) => name || url);
      if (items.length > most.crumbs) notes.push(t("The form holds {count} steps of a breadcrumb trail. The rest was left out.", { count: most.crumbs }));
      if (items.length) s.breadcrumbs = { on: true, items: items.slice(0, most.crumbs) };
    }
  }
  if (others.size) notes.push(t("Structured data that the form has no place for: {types}.", { types: [...others].join(", ") }));
}

/** Tags that the form writes. Everything else a page may have is named to the visitor, not dropped in silence. */
const known = /^(description|viewport|robots|googlebot|bingbot|author|theme-color|application-name|og:(title|description|url|type|site_name|locale|image(:(url|secure_url|width|height|alt))?|price:(amount|currency)|availability)|article:(published_time|modified_time|author|section|tag)|product:(price:(amount|currency)|availability|brand)|profile:(first_name|last_name|username)|twitter:(card|site|creator|title|description|image(:(src|alt))?|url|domain))$/;

/** Names of tags that are not taken over, each once. */
export function leftOut(head: Head): string[] {
  const names = everything(head).flatMap((part) => {
    if (part.name === "meta") {
      const name = (attribute(part, "property") ?? attribute(part, "name") ?? attribute(part, "http-equiv") ?? "").trim();
      // Rules for Google alone are read only when there are none for everybody.
      const second = /^googlebot$/i.test(name) && metas(head, "robots").length > 0;
      return name && (second || !known.test(name.toLowerCase())) && !/^(content-type|x-ua-compatible)$/i.test(name) ? [name] : [];
    }
    const rel = (attribute(part, "rel") ?? "").toLowerCase();
    if (part.name === "link") return rel && !/\b(canonical|icon|apple-touch-icon(-precomposed)?|manifest|stylesheet|preload|modulepreload|preconnect|dns-prefetch|prefetch)\b/.test(rel) && !(rel === "alternate" && attribute(part, "hreflang")) ? [`rel="${rel}"`] : [];
    return [];
  });
  return [...new Set(names)];
}

export function fromHead(head: Head): Imported {
  const project = emptyProject();
  project.exampleFields = [];
  const notes: string[] = [];
  const m = project.meta;
  const get = (...keys: string[]) => meta(head, ...keys);

  m.title = titles(head).find(({ value }) => value)?.value ?? "";
  m.description = get("description");
  m.canonical = link(head, "canonical") || get("og:url");
  m.siteName = get("og:site_name", "application-name");
  // A bare head has no language of its own: its og:locale says more than the "en" of a blank form.
  m.lang = head.lang?.trim() || (head.hasHtml ? "" : get("og:locale").replace(/_/g, "-") || m.lang);
  m.locale = get("og:locale");
  m.author = get("author");
  const colours = metas(head, "theme-color");
  m.themeColor = (colours.find(({ part }) => attribute(part, "media") === null) ?? colours[0])?.value ?? "";
  const [charset] = charsets(head);
  // One of the two is enough to know that nothing else on the page adds them.
  m.includeBasics = Boolean(charset || get("viewport"));
  const encoding = charset ? (attribute(charset, "charset") ?? /charset=\s*([\w-]+)/i.exec(attribute(charset, "content") ?? "")?.[1] ?? "").trim() : "";
  if (encoding && !/^utf-?8$/i.test(encoding)) notes.push(t("The page is written in {charset}. The new head says utf-8, so save the file as UTF-8 as well.", { charset: encoding }));

  const own = metas(head, "robots").map(({ value }) => value);
  const strange = readRobots(project, own.length ? own : metas(head, "googlebot").map(({ value }) => value));
  if (strange.length) notes.push(t("Rules for crawlers that the form has no field for: {rules}.", { rules: strange.join(", ") }));
  for (const rule of robotsRules(metas(head, "bingbot").map(({ value }) => value)).map((one) => one.toLowerCase().replace(/\s/g, ""))) {
    if (rule === "ai-training:disallow") m.bingTraining = "disallow";
    if (rule === "ai-grounding:disallow" || rule === "ai-grounding:disallowextended") m.bingGrounding = rule.slice(13) as typeof m.bingGrounding;
  }

  const type = get("og:type").toLowerCase();
  if ((["website", "article", "product", "profile"] satisfies OgType[] as string[]).includes(type)) m.ogType = type as OgType;
  else if (type) notes.push(t('og:type "{type}" is not one of the four types the form covers, so it was read as website.', { type }));

  const shared = { title: get("og:title", "twitter:title"), description: get("og:description", "twitter:description") };
  m.ogTitle = shared.title && shared.title !== m.title ? shared.title : "";
  m.ogDescription = shared.description && shared.description !== m.description ? shared.description : "";
  m.ogImage = get("og:image", "og:image:secure_url", "og:image:url", "twitter:image", "twitter:image:src");
  m.ogImageAlt = get("og:image:alt", "twitter:image:alt");
  m.ogImageWidth = get("og:image:width");
  m.ogImageHeight = get("og:image:height");
  if (metas(head, "og:image").length > 1) notes.push(t("The page lists more than one og:image. The form keeps the first."));

  m.articlePublished = get("article:published_time");
  m.articleModified = get("article:modified_time");
  m.articleAuthor = get("article:author");
  m.articleSection = get("article:section");
  m.articleTags = metas(head, "article:tag").map(({ value }) => value).filter(Boolean).join(", ");
  m.productPrice = get("product:price:amount", "og:price:amount");
  m.productCurrency = get("product:price:currency", "og:price:currency");
  m.productAvailability = get("product:availability", "og:availability");
  m.productBrand = get("product:brand");
  m.profileFirstName = get("profile:first_name");
  m.profileLastName = get("profile:last_name");
  m.profileUsername = get("profile:username");

  const card = get("twitter:card").toLowerCase();
  if (card === "summary" || card === "summary_large_image") m.twitterCard = card;
  else if (card) notes.push(t('twitter:card "{card}" is not covered by the form, so it was read as summary_large_image.', { card }));
  m.twitterSite = get("twitter:site");
  m.twitterCreator = get("twitter:creator");

  for (const { part, value } of links(head, "icon")) {
    if (!value) continue;
    const drawn = /svg/i.test(attribute(part, "type") ?? "") || isSvg(value);
    if (drawn) m.iconSvg ||= value;
    else m.iconIco ||= value;
  }
  m.iconApple = link(head, "apple-touch-icon") || link(head, "apple-touch-icon-precomposed");
  m.manifest = link(head, "manifest");

  const here = plainUrl(m.canonical);
  const versions = alternates(head);
  project.languages = {
    items: versions.filter(({ lang, url }) => lang.toLowerCase() !== "x-default" && !(here && plainUrl(url) === here)).slice(0, most.languages),
    fallback: versions.find(({ lang }) => lang.toLowerCase() === "x-default")?.url ?? "",
  };

  const nodes: Node[] = [];
  for (const block of jsonBlocks(head)) {
    try {
      nodes.push(...nodesOf(JSON.parse(block.text)));
    } catch {
      notes.push(t("The structured data in line {line} cannot be read, so it was left out.", { line: block.part.line }));
    }
  }
  readSchema(project, nodes, notes);
  if (!nodes.length) project.schema = { ...project.schema, inHead: true } satisfies SchemaState;

  const rest = leftOut(head);
  if (rest.length) notes.push(t("Not part of the form, so keep these by hand: {tags}.", { tags: rest.slice(0, 8).join(", ") + (rest.length > 8 ? " …" : "") }));
  return { project, notes };
}

/** Whether the text holds anything that can be read. */
export const hasTags = (head: Head): boolean => everything(head).some((part) => part.name === "title" || part.name === "meta" || part.name === "link" || isJsonLd(part));

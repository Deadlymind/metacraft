import { plural, t } from "@/i18n";
import { characterCount, descriptionReport, titleReport } from "./measure";
import { emptyProject, type OgType, type Project } from "./types";
import { isAbsoluteUrl } from "./url";

export type CheckStatus = "pass" | "warn" | "fail";

export interface AuditCheck {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
  weight: number;
}

export interface Duplicate {
  label: string;
  count: number;
  values: string[];
}

export interface ImportResult {
  project: Project;
  checks: AuditCheck[];
  duplicates: Duplicate[];
  /** Labels of the checks that failed, for the "missing" list. */
  missing: string[];
  score: number;
  /** How many title, meta, link and JSON-LD elements were read. */
  tagCount: number;
  jsonLdTypes: string[];
  notes: string[];
}

interface Found {
  titles: string[];
  /** name / property / http-equiv (lower case) → contents in document order. */
  meta: Map<string, string[]>;
  /** rel token (lower case) → elements. */
  links: Map<string, Element[]>;
  charsetCount: number;
  lang: string | null;
  hasHtmlElement: boolean;
  jsonLd: unknown[];
  jsonLdErrors: number;
  jsonLdCount: number;
}

function collect(html: string): Found {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const found: Found = {
    titles: [],
    meta: new Map(),
    links: new Map(),
    charsetCount: 0,
    lang: doc.documentElement.getAttribute("lang"),
    // Comments are left out: MetaCraft's own output starts with one that mentions <html lang="en">.
    hasHtmlElement: /<html[\s>]/i.test(html.replace(/<!--[\s\S]*?-->/g, "")),
    jsonLd: [],
    jsonLdErrors: 0,
    jsonLdCount: 0,
  };

  for (const el of doc.querySelectorAll("title")) {
    if (el.closest("svg")) continue;
    found.titles.push((el.textContent ?? "").replace(/\s+/g, " ").trim());
  }

  for (const el of doc.querySelectorAll("meta")) {
    if (el.hasAttribute("charset")) {
      found.charsetCount += 1;
      continue;
    }
    const httpEquiv = el.getAttribute("http-equiv");
    if (httpEquiv && httpEquiv.toLowerCase() === "content-type" && /charset=/i.test(el.getAttribute("content") ?? "")) {
      found.charsetCount += 1;
      continue;
    }
    // One tag may carry both: <meta name="description" property="og:description" content="...">.
    const keys = [...new Set([el.getAttribute("property"), el.getAttribute("name")].map((k) => (k ?? "").trim().toLowerCase()).filter(Boolean))];
    for (const key of keys) {
      // A theme colour per colour scheme is legitimate, so only the unconditional one is recorded.
      if (key === "theme-color" && el.hasAttribute("media")) continue;
      const list = found.meta.get(key) ?? [];
      list.push((el.getAttribute("content") ?? "").trim());
      found.meta.set(key, list);
    }
  }

  for (const el of doc.querySelectorAll("link[rel]")) {
    for (const rel of (el.getAttribute("rel") ?? "").toLowerCase().split(/\s+/).filter(Boolean)) {
      const list = found.links.get(rel) ?? [];
      list.push(el);
      found.links.set(rel, list);
    }
  }

  for (const el of doc.querySelectorAll('script[type="application/ld+json" i]')) {
    found.jsonLdCount += 1;
    try {
      const data: unknown = JSON.parse(el.textContent ?? "");
      const push = (node: unknown) => {
        if (Array.isArray(node)) node.forEach(push);
        else if (node && typeof node === "object") {
          const graph = (node as Record<string, unknown>)["@graph"];
          if (Array.isArray(graph)) graph.forEach(push);
          else found.jsonLd.push(node);
        }
      };
      push(data);
    } catch {
      found.jsonLdErrors += 1;
    }
  }

  return found;
}

const first = (found: Found, ...keys: string[]): string => {
  for (const key of keys) {
    const value = found.meta.get(key)?.find((v) => v !== "");
    if (value) return value;
  }
  return "";
};

const href = (found: Found, rel: string): string => found.links.get(rel)?.[0]?.getAttribute("href")?.trim() ?? "";

function str(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

function obj(value: unknown): Record<string, unknown> {
  const v = Array.isArray(value) ? value[0] : value;
  return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
}

/** A name from either a plain string or a `{ name }` node. */
function nameOf(value: unknown): string {
  const v = Array.isArray(value) ? value[0] : value;
  return typeof v === "string" ? v : str(obj(v).name);
}

function imageOf(value: unknown): string {
  const v = Array.isArray(value) ? value[0] : value;
  return typeof v === "string" ? v : str(obj(v).url);
}

function typesOf(node: unknown): string[] {
  const t = obj(node)["@type"];
  if (Array.isArray(t)) return t.filter((x): x is string => typeof x === "string");
  return typeof t === "string" ? [t] : [];
}

function applyRobots(project: Project, content: string) {
  const m = project.meta;
  for (const raw of content.split(",")) {
    const token = raw.trim().toLowerCase();
    if (!token) continue;
    if (token === "noindex") m.robotsIndex = false;
    else if (token === "nofollow") m.robotsFollow = false;
    else if (token === "none") {
      m.robotsIndex = false;
      m.robotsFollow = false;
    } else if (token === "noarchive") m.noarchive = true;
    else if (token === "nosnippet") m.nosnippet = true;
    else if (token === "noimageindex") m.noimageindex = true;
    else if (token === "notranslate") m.notranslate = true;
    else if (token.startsWith("max-snippet:")) m.maxSnippet = token.slice(12).trim();
    else if (token.startsWith("max-video-preview:")) m.maxVideoPreview = token.slice(18).trim();
    else if (token.startsWith("max-image-preview:")) {
      const v = token.slice(18).trim();
      if (v === "none" || v === "standard" || v === "large") m.maxImagePreview = v;
    }
  }
}

function applyJsonLd(project: Project, nodes: unknown[]): string[] {
  const s = project.schema;
  const types: string[] = [];
  for (const node of nodes) {
    const n = obj(node);
    for (const type of typesOf(node)) {
      types.push(type);
      if (type === "WebSite") {
        const action = obj(n.potentialAction);
        const target = action.target;
        s.website = {
          on: true,
          name: str(n.name),
          url: str(n.url),
          searchUrl: typeof target === "string" ? target : str(obj(target).urlTemplate),
        };
      } else if (type === "Organization") {
        const sameAs = Array.isArray(n.sameAs) ? n.sameAs.filter((x): x is string => typeof x === "string") : str(n.sameAs) ? [str(n.sameAs)] : [];
        s.organization = { on: true, name: str(n.name), url: str(n.url), logo: imageOf(n.logo), sameAs: sameAs.join("\n") };
      } else if (type === "Article" || type === "BlogPosting" || type === "NewsArticle") {
        const author = obj(n.author);
        const publisher = obj(n.publisher);
        s.article = {
          on: true,
          type,
          headline: str(n.headline),
          image: imageOf(n.image),
          datePublished: str(n.datePublished),
          dateModified: str(n.dateModified),
          authorName: nameOf(n.author),
          authorUrl: str(author.url),
          publisherName: nameOf(n.publisher),
          publisherLogo: imageOf(publisher.logo),
        };
      } else if (type === "Product") {
        const offer = obj(n.offers);
        const rating = obj(n.aggregateRating);
        s.product = {
          exampleName: false,
          on: true,
          name: str(n.name),
          description: str(n.description),
          image: imageOf(n.image),
          brand: nameOf(n.brand),
          sku: str(n.sku),
          price: str(offer.price),
          currency: str(offer.priceCurrency),
          availability: str(offer.availability).replace(/^https?:\/\/schema\.org\//i, "") || "InStock",
          ratingValue: str(rating.ratingValue),
          reviewCount: str(rating.reviewCount) || str(rating.ratingCount),
        };
      } else if (type === "FAQPage") {
        const entities = Array.isArray(n.mainEntity) ? n.mainEntity : n.mainEntity ? [n.mainEntity] : [];
        const items = entities
          .map((q) => ({ q: str(obj(q).name), a: str(obj(obj(q).acceptedAnswer).text) }))
          .filter((i) => i.q || i.a)
          .slice(0, 50);
        if (items.length) s.faq = { on: true, items };
      } else if (type === "BreadcrumbList") {
        const elements = Array.isArray(n.itemListElement) ? n.itemListElement : [];
        const items = elements
          .map((el) => {
            const e = obj(el);
            const item = e.item;
            return {
              name: str(e.name) || str(obj(item).name),
              url: typeof item === "string" ? item : str(obj(item)["@id"]) || str(obj(item).url),
            };
          })
          .filter((i) => i.name)
          .slice(0, 30);
        if (items.length) s.breadcrumbs = { on: true, items };
      }
    }
  }
  return [...new Set(types)];
}

const SINGLETONS: [key: string, label: string][] = [
  ["description", 'meta name="description"'],
  ["viewport", 'meta name="viewport"'],
  ["robots", 'meta name="robots"'],
  ["theme-color", 'meta name="theme-color"'],
  ["og:title", "og:title"],
  ["og:description", "og:description"],
  ["og:url", "og:url"],
  ["og:type", "og:type"],
  ["og:site_name", "og:site_name"],
  ["og:locale", "og:locale"],
  ["twitter:card", "twitter:card"],
  ["twitter:title", "twitter:title"],
  ["twitter:description", "twitter:description"],
  ["twitter:site", "twitter:site"],
  ["twitter:creator", "twitter:creator"],
];

function findDuplicates(found: Found): Duplicate[] {
  const out: Duplicate[] = [];
  if (found.titles.length > 1) out.push({ label: "<title>", count: found.titles.length, values: found.titles });
  if (found.charsetCount > 1) out.push({ label: "meta charset", count: found.charsetCount, values: [] });
  const canonicals = found.links.get("canonical") ?? [];
  if (canonicals.length > 1) {
    out.push({ label: 'link rel="canonical"', count: canonicals.length, values: canonicals.map((el) => el.getAttribute("href") ?? "") });
  }
  for (const [key, label] of SINGLETONS) {
    const values = found.meta.get(key);
    if (values && values.length > 1) out.push({ label, count: values.length, values });
  }
  return out;
}

/**
 * Reads the tags of a full page or a bare `<head>` into the form state and audits them.
 * The HTML is parsed with DOMParser, which never runs scripts or loads resources.
 */
export function importHtml(html: string): ImportResult {
  const found = collect(html);
  const project = emptyProject();
  project.exampleFields = [];
  const m = project.meta;
  const notes: string[] = [];

  m.title = found.titles[0] ?? "";
  m.description = first(found, "description");
  m.canonical = href(found, "canonical") || first(found, "og:url");
  m.siteName = first(found, "og:site_name", "application-name");
  // A bare <head> has no lang: follow its og:locale rather than keep the blank form's "en".
  m.lang = found.lang?.trim() || (found.hasHtmlElement ? "" : first(found, "og:locale").replace(/_/g, "-") || m.lang);
  m.locale = first(found, "og:locale") || "";
  m.author = first(found, "author");
  m.themeColor = first(found, "theme-color");

  const robots = found.meta.get("robots")?.join(",") ?? found.meta.get("googlebot")?.join(",") ?? "";
  if (robots) applyRobots(project, robots);

  const ogType = first(found, "og:type").toLowerCase();
  const knownTypes: OgType[] = ["website", "article", "product", "profile"];
  if (knownTypes.includes(ogType as OgType)) m.ogType = ogType as OgType;
  else if (ogType) notes.push(t('og:type "{type}" is not one of the four types the form covers, so it was read as website.', { type: ogType }));

  const ogTitle = first(found, "og:title", "twitter:title");
  const ogDescription = first(found, "og:description", "twitter:description");
  m.ogTitle = ogTitle && ogTitle !== m.title ? ogTitle : "";
  m.ogDescription = ogDescription && ogDescription !== m.description ? ogDescription : "";
  m.ogImage = first(found, "og:image", "og:image:secure_url", "og:image:url", "twitter:image", "twitter:image:src");
  m.ogImageAlt = first(found, "og:image:alt", "twitter:image:alt");
  m.ogImageWidth = first(found, "og:image:width");
  m.ogImageHeight = first(found, "og:image:height");
  if ((found.meta.get("og:image")?.length ?? 0) > 1) notes.push(t("The page lists more than one og:image. The form keeps the first."));

  m.articlePublished = first(found, "article:published_time");
  m.articleModified = first(found, "article:modified_time");
  m.articleAuthor = first(found, "article:author");
  m.articleSection = first(found, "article:section");
  m.articleTags = (found.meta.get("article:tag") ?? []).filter(Boolean).join(", ");
  m.productPrice = first(found, "product:price:amount", "og:price:amount");
  m.productCurrency = first(found, "product:price:currency", "og:price:currency");
  m.productAvailability = first(found, "product:availability", "og:availability");
  m.productBrand = first(found, "product:brand");
  m.profileFirstName = first(found, "profile:first_name");
  m.profileLastName = first(found, "profile:last_name");
  m.profileUsername = first(found, "profile:username");

  const card = first(found, "twitter:card").toLowerCase();
  if (card === "summary" || card === "summary_large_image") m.twitterCard = card;
  else if (card) notes.push(t('twitter:card "{card}" is not covered by the form, so it was read as summary_large_image.', { card }));
  m.twitterSite = first(found, "twitter:site");
  m.twitterCreator = first(found, "twitter:creator");

  for (const el of [...(found.links.get("icon") ?? []), ...(found.links.get("shortcut") ?? [])]) {
    const url = el.getAttribute("href")?.trim() ?? "";
    if (!url) continue;
    const isSvg = /svg/i.test(el.getAttribute("type") ?? "") || /\.svg(\?|#|$)/i.test(url);
    if (isSvg && !m.iconSvg) m.iconSvg = url;
    else if (!isSvg && !m.iconIco) m.iconIco = url;
  }
  m.iconApple = href(found, "apple-touch-icon") || href(found, "apple-touch-icon-precomposed");
  m.manifest = href(found, "manifest");

  const jsonLdTypes = applyJsonLd(project, found.jsonLd);

  // ---- Audit ---------------------------------------------------------------------------
  const checks: AuditCheck[] = [];
  const check = (id: string, label: string, weight: number, status: CheckStatus, detail: string) =>
    checks.push({ id, label: t(label), weight, status, detail });
  const present = (id: string, label: string, weight: number, value: string, missing: string) =>
    check(id, label, weight, value ? "pass" : "fail", value || t(missing));

  present("title", "Title", 10, m.title, "No <title> element.");
  if (m.title) {
    const r = titleReport(m.title);
    check("title-length", "Title length", 4, r.status === "good" ? "pass" : "warn", t("{length}, about {width}px. {message}", { length: characterCount(r.chars), width: r.px, message: r.message }));
  }
  present("description", "Meta description", 10, m.description, 'No <meta name="description">.');
  if (m.description) {
    const r = descriptionReport(m.description);
    check("description-length", "Description length", 4, r.status === "good" ? "pass" : "warn", t("{length}. {message}", { length: characterCount(r.chars), message: r.message }));
  }

  const canonical = href(found, "canonical");
  if (!canonical) check("canonical", "Canonical URL", 8, "fail", t('No <link rel="canonical">.'));
  else if (!isAbsoluteUrl(canonical)) check("canonical", "Canonical URL", 8, "warn", t('"{url}" is not an absolute URL.', { url: canonical }));
  else check("canonical", "Canonical URL", 8, "pass", canonical);

  present("viewport", "Viewport", 6, first(found, "viewport"), "No viewport meta tag, so the page will not scale on phones.");
  check("charset", "Character encoding", 3, found.charsetCount > 0 ? "pass" : "fail", found.charsetCount > 0 ? t("Declared.") : t("No <meta charset>."));
  if (found.lang?.trim()) check("lang", "Page language", 3, "pass", `lang="${found.lang.trim()}"`);
  else if (found.hasHtmlElement) check("lang", "Page language", 3, "fail", t("The <html> element has no lang attribute."));
  else check("lang", "Page language", 3, "warn", t("Not checked: the pasted HTML has no <html> element."));

  if (!m.robotsIndex) check("indexable", "Indexable", 4, "warn", t('robots is "{robots}", so the page is kept out of search results.', { robots }));
  else check("indexable", "Indexable", 4, "pass", robots ? `robots: ${robots}` : t("No robots meta tag, which means index, follow."));

  present("og:title", "og:title", 6, first(found, "og:title"), "Missing. Link cards fall back to guessing a title.");
  present("og:description", "og:description", 5, first(found, "og:description"), "Missing.");
  const ogImage = first(found, "og:image", "og:image:secure_url", "og:image:url");
  if (!ogImage) check("og:image", "og:image", 8, "fail", t("Missing. Shared links will have no picture."));
  else if (!isAbsoluteUrl(ogImage)) check("og:image", "og:image", 8, "warn", t('"{url}" is not an absolute URL, so most apps cannot fetch it.', { url: ogImage }));
  else check("og:image", "og:image", 8, "pass", ogImage);
  present("og:url", "og:url", 4, first(found, "og:url"), "Missing.");
  present("og:type", "og:type", 3, first(found, "og:type"), "Missing. Consumers assume website.");
  check("og:site_name", "og:site_name", 2, first(found, "og:site_name") ? "pass" : "warn", first(found, "og:site_name") || t("Missing. Optional, but cards show it when set."));
  if (ogImage) check("og:image:alt", "Social image alt text", 2, m.ogImageAlt ? "pass" : "warn", m.ogImageAlt || t("No og:image:alt."));
  present("twitter:card", "twitter:card", 5, first(found, "twitter:card"), "Missing. Without it, X shows a plain link or a small card.");

  const hasIcon = (found.links.get("icon")?.length ?? 0) > 0;
  check("favicon", "Favicon", 3, hasIcon ? "pass" : "warn", hasIcon ? m.iconIco || m.iconSvg : t('No <link rel="icon">. Browsers fall back to /favicon.ico.'));

  if (found.jsonLdErrors > 0) check("jsonld", "Structured data", 3, "fail", plural(found.jsonLdErrors, "{count} JSON-LD block is not valid JSON.", "{count} JSON-LD blocks are not valid JSON."));
  else if (found.jsonLdCount === 0) check("jsonld", "Structured data", 3, "warn", t("No JSON-LD found. Optional, but it enables rich results."));
  else check("jsonld", "Structured data", 3, "pass", jsonLdTypes.join(", ") || t("Present."));

  const duplicates = findDuplicates(found);
  check(
    "duplicates",
    "No duplicated tags",
    8,
    duplicates.length ? "fail" : "pass",
    duplicates.length ? duplicates.map((d) => `${d.label} ×${d.count}`).join(", ") : t("Every single-use tag appears once."),
  );

  const total = checks.reduce((sum, c) => sum + c.weight, 0);
  const earned = checks.reduce((sum, c) => sum + c.weight * (c.status === "pass" ? 1 : c.status === "warn" ? 0.5 : 0), 0);

  let tagCount = found.titles.length + found.charsetCount + found.jsonLdCount;
  for (const v of found.meta.values()) tagCount += v.length;
  for (const rel of ["canonical", "icon", "apple-touch-icon", "manifest"]) tagCount += found.links.get(rel)?.length ?? 0;

  return {
    project,
    checks,
    duplicates,
    missing: checks.filter((c) => c.status === "fail" && c.id !== "duplicates").map((c) => c.label),
    score: total ? Math.round((earned / total) * 100) : 0,
    tagCount,
    jsonLdTypes,
    notes,
  };
}

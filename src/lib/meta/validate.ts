import { t } from "@/i18n";
import { sitemapEntries } from "./generate";
import { descriptionReport, titleReport } from "./measure";
import { effective } from "./tags";
import type { Project } from "./types";
import { isAbsoluteUrl, parseUrl, splitLines } from "./url";

export type IssueLevel = "error" | "warn" | "tip";

export interface Issue {
  level: IssueLevel;
  /** Which form tab the fix lives on. */
  tab: "page" | "search" | "social" | "image" | "icons" | "schema" | "files";
  message: string;
}

export interface ImageFacts {
  width: number;
  height: number;
  bytes?: number;
}

const DATE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;
/** ISO 8601 in form, and a day and time that exist (not 2026-13-45 or 30 February). */
function isRealDate(v: string): boolean {
  if (!DATE.test(v)) return false;
  const [y, m, d] = v.slice(0, 10).split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d));
  if (day.getUTCMonth() !== m - 1 || day.getUTCDate() !== d) return false;
  const t = v.slice(11).match(/^(\d{2}):(\d{2})(?::(\d{2}))?/);
  return !t || (Number(t[1]) < 24 && Number(t[2]) < 60 && Number(t[3] ?? 0) < 60);
}
const COLOR = /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(rgb|hsl|oklch|oklab|lab|lch|color)a?\(.+\)|[a-z]+)$/i;

/** Missing, malformed and conflicting tags in the current form. */
export function validate(project: Project, image?: ImageFacts | null): Issue[] {
  const { meta, schema, files } = project;
  const e = effective(meta);
  const issues: Issue[] = [];
  const add = (level: IssueLevel, tab: Issue["tab"], message: string, values?: Record<string, string | number>) =>
    issues.push({ level, tab, message: t(message, values) });

  const title = titleReport(meta.title);
  if (title.status === "empty") add("error", "page", "The page has no title.");
  else if (title.status === "long") add("warn", "page", "The title is about {width}px wide and will probably be cut off in search results.", { width: title.px });
  else if (title.status === "short") add("tip", "page", "The title is short. Most pages have room for 30 to 60 characters.");

  const description = descriptionReport(meta.description);
  if (description.status === "empty") add("error", "page", "The page has no meta description.");
  else if (description.status === "long") add("warn", "page", "The description is {count} characters and will be cut off in search results.", { count: description.chars });
  else if (description.status === "short") add("tip", "page", "The description is short. Aim for 70 to 160 characters.");

  const canonical = meta.canonical.trim();
  const canonicalUrl = parseUrl(canonical);
  if (!canonical) add("warn", "page", "No canonical URL. Without it, og:url is left out and search engines choose the address themselves.");
  else if (!canonicalUrl) add("error", "page", "The canonical URL must be absolute, starting with https://.");
  else {
    if (canonicalUrl.protocol === "http:") add("warn", "page", "The canonical URL uses http://. Use https:// if the site supports it.");
    if (canonicalUrl.hash) add("warn", "page", "The canonical URL contains a #fragment, which search engines ignore.");
  }

  const lang = meta.lang.trim();
  if (!lang) add("tip", "page", "No language set. Add one so the root element can carry a lang attribute.");
  else if (!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(lang)) add("warn", "page", '"{lang}" does not look like a language tag. Use a form such as en or en-GB.', { lang });
  const locale = meta.locale.trim();
  if (locale && !/^[a-z]{2,3}_[A-Z]{2}$/.test(locale)) add("warn", "page", 'The Open Graph locale should look like en_US (language_TERRITORY), not "{locale}".', { locale });
  if (lang && locale && lang.slice(0, 2).toLowerCase() !== locale.slice(0, 2).toLowerCase()) {
    add("warn", "page", "The language ({lang}) and the Open Graph locale ({locale}) point to different languages.", { lang, locale });
  }
  const color = meta.themeColor.trim();
  if (color && !COLOR.test(color)) add("warn", "page", "The theme colour is not a valid CSS colour.");
  if (!meta.siteName.trim()) add("tip", "page", "No site name. Link cards show it above the title when it is set.");

  // Robots conflicts
  if (!meta.robotsIndex) {
    add("warn", "search", "The page is set to noindex, so it will be removed from search results.");
    if (canonicalUrl && sitemapEntries(project).includes(canonicalUrl.href.replace(/#.*$/, ""))) add("warn", "files", "The sitemap lists this page, but it is set to noindex. Remove one or the other.");
  }
  if (meta.nosnippet && meta.maxSnippet.trim() !== "") add("warn", "search", "nosnippet and max-snippet are both set. nosnippet wins, so max-snippet has no effect.");
  if (meta.nosnippet && meta.maxVideoPreview.trim() !== "") add("tip", "search", "nosnippet also removes video previews, so max-video-preview has no effect.");
  if (meta.maxSnippet.trim() === "0" && !meta.nosnippet) add("tip", "search", "max-snippet:0 behaves like nosnippet: no text snippet is shown.");
  if (meta.noimageindex && meta.maxImagePreview === "large") add("warn", "search", "noimageindex and max-image-preview:large pull in opposite directions.");
  if (!meta.robotsIndex && (meta.maxSnippet.trim() !== "" || meta.maxImagePreview !== "" || meta.maxVideoPreview.trim() !== "")) {
    add("tip", "search", "Preview limits have no effect on a noindex page.");
  }
  for (const [label, value] of [["max-snippet", meta.maxSnippet], ["max-video-preview", meta.maxVideoPreview]] as const) {
    const v = value.trim();
    if (v !== "" && (!/^-?\d+$/.test(v) || Number(v) < -1)) add("error", "search", `${label} must be a whole number, or -1 for no limit.`);
  }
  if (meta.maxImagePreview !== "" && meta.maxImagePreview !== "large" && meta.twitterCard === "summary_large_image") {
    add("tip", "search", "max-image-preview is not large, so search results may show a small thumbnail even though the social card is large.");
  }

  // Social
  if (!e.image) {
    add(meta.twitterCard === "summary_large_image" ? "error" : "warn", "image", "No social image URL. Shared links will show without a picture.");
  } else if (!isAbsoluteUrl(e.image)) {
    add("error", "image", "The social image must be an absolute URL (https://…). Relative paths are not fetched by link previews.");
  } else {
    if (e.image.startsWith("http://")) add("warn", "image", "The social image uses http://. Some apps refuse to load images that are not https.");
    if (!e.imageAlt) add("tip", "image", "Add alt text for the social image, for people using screen readers.");
    if (!meta.ogImageWidth.trim() || !meta.ogImageHeight.trim()) add("tip", "image", "Add the image width and height so link cards can lay out before the image loads.");
  }
  for (const [label, value] of [["width", meta.ogImageWidth], ["height", meta.ogImageHeight]] as const) {
    if (value.trim() !== "" && !/^\d+$/.test(value.trim())) add("error", "image", `The image ${label} must be a whole number of pixels.`);
  }
  const w = Number(meta.ogImageWidth);
  const h = Number(meta.ogImageHeight);
  if (w > 0 && h > 0) {
    if (meta.twitterCard === "summary_large_image" && (w < 600 || h < 315)) add("warn", "image", "The image is smaller than 600 × 315, so large cards may fall back to a small thumbnail.");
    if (meta.twitterCard === "summary" && (w < 144 || h < 144)) add("warn", "image", "Compact cards need an image of at least 144 × 144.");
  }
  if (image) {
    if (w > 0 && h > 0 && (w !== image.width || h !== image.height)) {
      add("warn", "image", "The tags say {tags}, but the image you added is {actual}.", { tags: `${w} × ${h}`, actual: `${image.width} × ${image.height}` });
    }
    if (image.bytes && image.bytes > 5 * 1024 * 1024) add("warn", "image", "The image is over 5 MB. Several platforms refuse social images that large.");
  }

  const handle = /^@[A-Za-z0-9_]{1,15}$/;
  if (e.twitterSite && !handle.test(e.twitterSite)) add("warn", "social", "The site handle should be letters, numbers and underscores, up to 15 characters.");
  if (e.twitterCreator && !handle.test(e.twitterCreator)) add("warn", "social", "The creator handle should be letters, numbers and underscores, up to 15 characters.");
  if ([...e.ogTitle].length > 95) add("tip", "social", "The social title is long. Link cards usually cut titles after two lines.");

  if (meta.ogType === "article") {
    if (!meta.articlePublished.trim()) add("tip", "social", "Articles should carry a published date (article:published_time).");
    for (const [label, value] of [["published", meta.articlePublished], ["modified", meta.articleModified]] as const) {
      if (value.trim() && !isRealDate(value.trim())) add("error", "social", `The ${label} date must be ISO 8601, for example 2026-03-14 or 2026-03-14T09:30:00Z.`);
    }
    const pub = meta.articlePublished.trim();
    const mod = meta.articleModified.trim();
    if (pub && mod && isRealDate(pub) && isRealDate(mod)) {
      // A date without a time is compared as a calendar date: Date.parse reads it as UTC, but a time without a zone as local.
      const earlier = pub.length === 10 || mod.length === 10 ? mod.slice(0, 10) < pub.slice(0, 10) : Date.parse(mod) < Date.parse(pub);
      if (earlier) add("warn", "social", "The modified date is earlier than the published date.");
    }
  }
  if (meta.ogType === "product") {
    const price = meta.productPrice.trim();
    const currency = meta.productCurrency.trim();
    if (!price) add("tip", "social", "Product pages usually include a price (product:price:amount).");
    else if (!/^\d+(\.\d+)?$/.test(price)) add("error", "social", "The price must be a plain number such as 49.00, without a currency symbol.");
    if (price && !currency) add("error", "social", "A price needs a currency code, for example USD.");
    if (currency && !/^[A-Za-z]{3}$/.test(currency)) add("error", "social", "The currency must be a three-letter ISO 4217 code such as USD or EUR.");
  }
  if (meta.ogType === "profile" && !meta.profileFirstName.trim() && !meta.profileUsername.trim()) {
    add("tip", "social", "Profile pages usually include a first name or a username.");
  }

  // Icons
  if (!meta.iconIco.trim() && !meta.iconSvg.trim()) add("tip", "icons", "No favicon. Browsers will request /favicon.ico on their own, but naming it avoids a guess.");

  // Structured data
  if (schema.article.on) {
    if (!(schema.article.datePublished || meta.articlePublished).trim()) add("warn", "schema", "Article structured data has no published date.");
    if (!(schema.article.authorName || meta.author).trim()) add("warn", "schema", "Article structured data has no author name.");
    if (!(schema.article.image || meta.ogImage).trim()) add("warn", "schema", "Article structured data has no image.");
    if ([...(schema.article.headline || e.ogTitle)].length > 110) add("warn", "schema", "Article headlines should stay under 110 characters.");
  }
  if (schema.product.on) {
    const p = schema.product;
    const price = (p.price || meta.productPrice).trim();
    const rating = p.ratingValue.trim() !== "" && p.reviewCount.trim() !== "";
    if (!price && !rating) add("warn", "schema", "Product structured data needs a price or a rating to qualify for rich results.");
    if (price && !(p.currency || meta.productCurrency).trim()) add("error", "schema", "Product structured data has a price but no currency.");
    if ((p.ratingValue.trim() === "") !== (p.reviewCount.trim() === "")) add("warn", "schema", "A product rating needs both a rating value and a review count.");
  }
  if (schema.faq.on && !schema.faq.items.some((i) => i.q.trim() && i.a.trim())) add("warn", "schema", "FAQ structured data is on, but no question has both a question and an answer.");
  if (schema.breadcrumbs.on) {
    const items = schema.breadcrumbs.items.filter((i) => i.name.trim());
    if (items.length < 2) add("tip", "schema", "A breadcrumb trail normally has at least two steps.");
    if (items.slice(0, -1).some((i, index) => !i.url.trim() && !(index === 0 && canonicalUrl))) add("warn", "schema", "Every breadcrumb except the last needs a URL.");
  }
  if (schema.organization.on && splitLines(schema.organization.sameAs).some((l) => !isAbsoluteUrl(l))) {
    add("warn", "schema", "Organization profile links must be absolute URLs, one per line.");
  }

  // Files
  if (files.robotsMode === "block" && meta.robotsIndex) add("warn", "files", "robots.txt blocks every crawler, but the page is set to index. Crawlers that are blocked never see the robots meta tag.");
  if (files.includeSitemapLine && !canonicalUrl && !isAbsoluteUrl(files.sitemapUrl)) add("tip", "files", "Add a canonical URL so the Sitemap line in robots.txt can point to your domain.");

  const order: Record<IssueLevel, number> = { error: 0, warn: 1, tip: 2 };
  return issues.sort((a, b) => order[a.level] - order[b.level]);
}

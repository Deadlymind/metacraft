// Everything that is missing, badly written or in conflict in the form, with a way to put it right where there is one.
import { locale as visitorLocale, plural, t } from "@/i18n";
import { buildOne, kinds } from "@/lib/schema/build";
import { checkNode } from "@/lib/schema/check";
import { countLetters } from "@/lib/text/measure";
import { emptied, valueAt, withFiles, withLanguages, withMeta, withSchema } from "./edit";
import { readSitemapLines, robotsPath, sitemapEntries, unusablePaths } from "./files";
import { isLanguageTag, languageFault, languageLinks } from "./languages";
import { descriptionReport, shortened, titleReport, withoutSiteName } from "./lengths";
import { effective, limitOf } from "./tags";
import type { Project, SchemaKind } from "./types";
import { isAbsoluteUrl, isPrivateAddress, isSvg, originOf, parseUrl, plainUrl, resolveUrl, splitLines } from "./url";
import { guessCurrency, guessDate, guessPrice, isColour, isCurrency, isRealDate, isRobotsDate } from "./values";

export type IssueLevel = "error" | "warn" | "tip";
export type Section = "page" | "social" | "picture" | "robots" | "icons" | "languages" | "data" | "files";

export type Fix = {
  label: string;
  apply: (project: Project) => Project;
  /** Somebody has to say so: what is written differently afterwards also says something else. */
  ask?: boolean;
};
export type Issue = {
  /** The same as long as the same thing is wrong, so that the list keeps its order while somebody types. */
  id: string;
  level: IssueLevel;
  section: Section;
  /** The field it is about, as the form names it. */
  field: string;
  text: string;
  fix?: Fix;
};

/** The picture somebody added from the device. */
export type ImageFacts = { width: number; height: number; bytes?: number };

const regions: Record<string, string> = {
  en: "US", fr: "FR", ar: "SA", tr: "TR", es: "ES", de: "DE", it: "IT", pt: "BR", nl: "NL", pl: "PL", ru: "RU", uk: "UA", hi: "IN", bn: "BD",
  id: "ID", vi: "VN", ja: "JP", ko: "KR", zh: "CN", ur: "PK", sv: "SE", da: "DK", nb: "NO", no: "NO", fi: "FI", cs: "CZ", el: "GR", he: "IL", hu: "HU", ro: "RO", th: "TH", fa: "IR",
};
/** `en-GB` as `en_GB`, and `de` with the country most of its readers live in, or "". */
export function localeFor(lang: string): string {
  const [language, ...rest] = lang.trim().split(/[-_]/);
  const country = rest.find((one) => /^[a-z]{2}$/i.test(one)) ?? regions[language?.toLowerCase()];
  return language && country ? `${language.toLowerCase()}_${country.toUpperCase()}` : "";
}

const handle = /^@[A-Za-z0-9_]{1,15}$/;

export type Facts = {
  picture?: ImageFacts | null;
  today?: string;
  /** Fields that still hold what an example says. */
  left?: readonly string[];
};

export function audit(project: Project, { picture = null, today = "", left = [] }: Facts = {}): Issue[] {
  const { meta, schema, files, languages } = project;
  const e = effective(meta);
  const origin = originOf(meta.canonical);
  const issues: Issue[] = [];
  const add = (level: IssueLevel, section: Section, field: string, id: string, text: string, fix?: Fix) => issues.push({ id: `${field}:${id}`, level, section, field, text, fix });
  const set = (label: string, patch: Parameters<typeof withMeta>[1]): Fix => ({ label, apply: (now) => withMeta(now, patch) });

  // What the example says about somebody else
  for (const part of ["page", "social", "picture", "data"] as const) {
    const own = left.filter((path) => partOf(path) === part);
    if (!own.length) continue;
    const says = own.slice(0, own.length > 3 ? 2 : 3).map((path) => `“${brief(valueAt(project, path))}”`);
    if (own.length > 3) says.push(plural(own.length - 2, "{count} more", "{count} more"));
    const values = new Intl.ListFormat(visitorLocale(), { type: "conjunction" }).format(says);
    issues.push({ id: `example:${part}`, level: "warn", section: part, field: own[0], text: t("Still from the example: {values}.", { values }), fix: { label: own.length > 1 ? t("Empty these fields") : t("Empty this field"), apply: (now) => emptied(now, own) } });
  }

  // What people read first
  const title = titleReport(meta.title);
  if (title.status === "empty") add("error", "page", "title", "none", t("The page has no title."));
  else if (title.status === "long") {
    const alone = withoutSiteName(meta.title, meta.siteName);
    const short = shortened(alone || meta.title, "title");
    const fix = alone && titleReport(alone).status !== "long" ? set(t("Leave out the site name"), { title: alone }) : { ...set(short.label, { title: short.text }), ask: short.torn };
    add("warn", "page", "title", "long", t("The title is about {width}px wide and will probably be cut off in search results.", { width: title.px }), fix);
  } else if (title.status === "short") add("tip", "page", "title", "short", t("The title is short. Most pages have room for 30 to 60 characters."));

  const description = descriptionReport(meta.description);
  if (description.status === "empty") add("warn", "page", "description", "none", t("The page has no meta description."));
  else if (description.status === "long") {
    const short = shortened(meta.description, "description");
    add("tip", "page", "description", "long", t("The description is {count} characters and will be cut off in search results.", { count: description.chars }), { ...set(short.label, { description: short.text }), ask: short.torn });
  } else if (description.status === "short") add("tip", "page", "description", "short", t("The description is short. Aim for 70 to 160 characters."));

  // The address
  const canonical = meta.canonical.trim();
  const address = parseUrl(canonical);
  if (!canonical) add("tip", "page", "canonical", "none", t("No canonical URL. Without it, og:url is left out and search engines choose the address themselves."));
  else if (!address) add("error", "page", "canonical", "relative", t("The canonical URL must be absolute, starting with https://."), /^[\w-]+(\.[\w-]+)+(\/|$)/.test(canonical) ? set(t("Put https:// in front"), { canonical: `https://${canonical}` }) : undefined);
  else {
    if (isPrivateAddress(canonical)) add("error", "page", "canonical", "private", t("Only your own computer or network can reach this address."));
    else if (address.protocol === "http:") add("warn", "page", "canonical", "http", t("The canonical URL uses http://. Use https:// if the site supports it."), set(t("Change it to https"), { canonical: canonical.replace(/^http:/i, "https:") }));
    if (address.hash) add("warn", "page", "canonical", "hash", t("The canonical URL contains a #fragment, which search engines ignore."), set(t("Remove the #fragment"), { canonical: canonical.replace(/#.*$/, "") }));
  }

  const lang = meta.lang.trim();
  const locale = meta.locale.trim();
  const better = localeFor(lang);
  if (!lang) add("tip", "page", "lang", "none", t("No language set. Add one so the root element can carry a lang attribute."));
  else if (!isLanguageTag(lang)) add("warn", "page", "lang", "form", t('"{lang}" does not look like a language tag. Use a form such as en or en-GB.', { lang }), isLanguageTag(lang.replaceAll("_", "-")) ? set(t("Write it as {value}", { value: lang.replaceAll("_", "-") }), { lang: lang.replaceAll("_", "-") }) : undefined);
  if (locale && !/^[a-z]{2,3}_[A-Z]{2}$/.test(locale)) add("warn", "page", "locale", "form", t('The Open Graph locale should look like en_US (language_TERRITORY), not "{locale}".', { locale }), localeFor(locale) ? set(t("Write it as {value}", { value: localeFor(locale) }), { locale: localeFor(locale) }) : undefined);
  else if (lang && locale && lang.split(/[-_]/)[0].toLowerCase() !== locale.split("_")[0].toLowerCase()) add("warn", "page", "locale", "other", t("The language ({lang}) and the Open Graph locale ({locale}) point to different languages.", { lang, locale }), better ? set(t("Write it as {value}", { value: better }), { locale: better }) : undefined);
  if (meta.themeColor.trim() && !isColour(meta.themeColor)) add("warn", "page", "themeColor", "form", t("The theme colour is not a valid CSS colour."));
  if (!meta.siteName.trim()) add("tip", "page", "siteName", "none", t("No site name. Link cards show it above the title when it is set."));

  // Rules for robots that work against each other
  if (!meta.robotsIndex) {
    add("warn", "robots", "robotsIndex", "off", t("The page is set to noindex, so it will be removed from search results."), set(t("Allow indexing"), { robotsIndex: true }));
    const own = plainUrl(canonical);
    if (own && sitemapEntries(project).includes(own)) {
      const kept = splitLines(files.sitemapUrls).filter((line) => plainUrl(resolveUrl(line, origin)) !== own);
      add("warn", "files", "sitemapUrls", "noindex", t("The sitemap lists this page, but it is set to noindex. Remove one or the other."), kept.length ? { label: t("Take it out of the sitemap"), apply: (now) => withFiles(now, { sitemapUrls: kept.join("\n") }) } : undefined);
    }
    if (meta.maxSnippet.trim() || meta.maxImagePreview || meta.maxVideoPreview.trim()) add("tip", "robots", "maxSnippet", "noindex", t("Preview limits have no effect on a noindex page."), set(t("Remove the limits"), { maxSnippet: "", maxImagePreview: "", maxVideoPreview: "" }));
  }
  const noLimit = (field: "maxSnippet" | "maxVideoPreview", text: string) => {
    if (meta[field].trim() && limitOf(meta[field]) === null) add("error", "robots", field, "form", text, set(t("Remove it"), { [field]: "" }));
  };
  noLimit("maxSnippet", t("max-snippet must be a whole number, or -1 for no limit."));
  noLimit("maxVideoPreview", t("max-video-preview must be a whole number, or -1 for no limit."));
  if (meta.nosnippet && meta.maxSnippet.trim()) add("warn", "robots", "maxSnippet", "nosnippet", t("nosnippet and max-snippet are both set. nosnippet wins, so max-snippet has no effect."), set(t("Remove max-snippet"), { maxSnippet: "" }));
  if (meta.nosnippet && meta.maxVideoPreview.trim()) add("tip", "robots", "maxVideoPreview", "nosnippet", t("nosnippet also removes video previews, so max-video-preview has no effect."), set(t("Remove max-video-preview"), { maxVideoPreview: "" }));
  if (meta.maxSnippet.trim() === "0" && !meta.nosnippet) add("tip", "robots", "maxSnippet", "zero", t("max-snippet:0 behaves like nosnippet: no text snippet is shown."));
  if (meta.noimageindex && meta.maxImagePreview === "large") add("warn", "robots", "maxImagePreview", "noimageindex", t("noimageindex and max-image-preview:large pull in opposite directions."), set(t("Remove max-image-preview"), { maxImagePreview: "" }));
  if (meta.robotsIndex && meta.maxImagePreview !== "" && meta.maxImagePreview !== "large" && meta.twitterCard === "summary_large_image") add("tip", "robots", "maxImagePreview", "small", t("max-image-preview is not large, so search results may show a small thumbnail even though the social card is large."), set(t("Allow large previews"), { maxImagePreview: "large" }));
  if (meta.noarchive) add("tip", "robots", "noarchive", "old", t("Google no longer keeps cached copies, so noarchive does nothing there. Bing reads it as a rule for AI only until March 2027."), set(t("Write Bing's new rules instead"), { noarchive: false, bingTraining: "disallow", bingGrounding: meta.bingGrounding || "disallow" }));
  const until = meta.unavailableAfter.trim();
  if (until && !isRobotsDate(until)) {
    const guess = guessDate(until);
    add("error", "robots", "unavailableAfter", "form", t("Write the last day like 2026-12-31. Crawlers ignore a date they cannot read."), guess ? set(t("Write it as {value}", { value: guess }), { unavailableAfter: guess }) : undefined);
  } else if (until && today && dayOf(until) < today) add("warn", "robots", "unavailableAfter", "past", t("The last day has passed, so search engines drop the page."), set(t("Remove the date"), { unavailableAfter: "" }));

  // The picture
  const [width, height] = [meta.ogImageWidth, meta.ogImageHeight].map((one) => Number(one.trim() || 0));
  if (!e.image) add("warn", "picture", "ogImage", "none", t("No social image URL. Shared links will show without a picture."));
  else if (!isAbsoluteUrl(e.image)) {
    const full = resolveUrl(e.image, origin);
    add("error", "picture", "ogImage", "relative", t("The social image must be an absolute URL (https://…). Relative paths are not fetched by link previews."), full ? set(t("Add the address of the site"), { ogImage: full }) : undefined);
  } else {
    if (isPrivateAddress(e.image)) add("error", "picture", "ogImage", "private", t("Only your own computer or network can reach this address."));
    else if (/^http:/i.test(e.image)) add("warn", "picture", "ogImage", "http", t("The social image uses http://. Some apps refuse to load images that are not https."), set(t("Change it to https"), { ogImage: e.image.replace(/^http:/i, "https:") }));
    if (isSvg(e.image)) add("warn", "picture", "ogImage", "svg", t("SVG is not accepted as a social image by most platforms. Export it as PNG or JPEG."));
    if (!e.imageAlt) add("tip", "picture", "ogImageAlt", "none", t("Add alt text for the social image, for people using screen readers."));
    if (!meta.ogImageWidth.trim() || !meta.ogImageHeight.trim()) add("tip", "picture", "ogImageWidth", "none", t("Add the image width and height so link cards can lay out before the image loads."), picture ? set(t("Use {size} in the tags", { size: `${picture.width} × ${picture.height}` }), { ogImageWidth: String(picture.width), ogImageHeight: String(picture.height) }) : undefined);
  }
  if (meta.ogImageWidth.trim() && !/^[1-9]\d*$/.test(meta.ogImageWidth.trim())) add("error", "picture", "ogImageWidth", "form", t("The image width must be a whole number of pixels."));
  if (meta.ogImageHeight.trim() && !/^[1-9]\d*$/.test(meta.ogImageHeight.trim())) add("error", "picture", "ogImageHeight", "form", t("The image height must be a whole number of pixels."));
  if (width > 0 && height > 0) {
    const large = meta.twitterCard === "summary_large_image";
    if (width < 200 || height < 200) add("warn", "picture", "ogImageWidth", "tiny", t("The image is smaller than 200 × 200. Facebook does not take pictures below that size."));
    else if (large && (width < 600 || height < 315)) add("warn", "picture", "ogImageWidth", "small", t("The image is smaller than 600 × 315, so large cards may fall back to a small thumbnail."));
    else if (large && (width < 1200 || height < 627)) add("tip", "picture", "ogImageWidth", "medium", t("LinkedIn asks for at least 1200 × 627 pixels for a large picture."));
  }
  if (picture) {
    if (width > 0 && height > 0 && (width !== picture.width || height !== picture.height)) add("warn", "picture", "ogImageWidth", "other", t("The tags say {tags}, but the image you added is {actual}.", { tags: `${width} × ${height}`, actual: `${picture.width} × ${picture.height}` }), set(t("Use {size} in the tags", { size: `${picture.width} × ${picture.height}` }), { ogImageWidth: String(picture.width), ogImageHeight: String(picture.height) }));
    if (picture.bytes && picture.bytes > 5_000_000) add("warn", "picture", "ogImage", "heavy", t("The image is over 5 MB. Several platforms refuse social images that large."));
    else if (picture.bytes && picture.bytes > 600_000) add("tip", "picture", "ogImage", "chat", t("WhatsApp asks for pictures below 600 KB. A larger one may be left out of the preview."));
  }

  // Cards
  if (e.twitterSite && !handle.test(e.twitterSite)) add("warn", "social", "twitterSite", "form", t("The site handle should be letters, numbers and underscores, up to 15 characters."));
  if (e.twitterCreator && !handle.test(e.twitterCreator)) add("warn", "social", "twitterCreator", "form", t("The creator handle should be letters, numbers and underscores, up to 15 characters."));
  if (countLetters(e.ogTitle) > 95) add("tip", "social", meta.ogTitle.trim() ? "ogTitle" : "title", "cards", t("The social title is long. Link cards usually cut titles after two lines."));

  if (meta.ogType === "article") {
    if (!meta.articlePublished.trim()) add("tip", "social", "articlePublished", "none", t("Articles should carry a published date (article:published_time)."));
    const [published, modified] = [meta.articlePublished.trim(), meta.articleModified.trim()];
    const noDate = (field: "articlePublished" | "articleModified", value: string, text: string) => {
      if (!value || isRealDate(value)) return;
      const guess = guessDate(value);
      add("error", "social", field, "form", text, guess ? set(t("Write it as {value}", { value: guess }), { [field]: guess }) : undefined);
    };
    noDate("articlePublished", published, t("The published date must be ISO 8601, for example 2026-03-14 or 2026-03-14T09:30:00Z."));
    noDate("articleModified", modified, t("The modified date must be ISO 8601, for example 2026-03-14 or 2026-03-14T09:30:00Z."));
    // A date without a time is compared as a calendar date: Date.parse reads it as UTC, but a time without a zone as local.
    if (isRealDate(published) && isRealDate(modified) && (published.length === 10 || modified.length === 10 ? modified.slice(0, 10) < published.slice(0, 10) : Date.parse(modified) < Date.parse(published))) add("warn", "social", "articleModified", "earlier", t("The modified date is earlier than the published date."));
  }
  if (meta.ogType === "product") {
    const price = meta.productPrice.trim();
    const currency = meta.productCurrency.trim();
    if (!price) add("tip", "social", "productPrice", "none", t("Product pages usually include a price (product:price:amount)."));
    else if (!/^\d+(\.\d+)?$/.test(price)) add("error", "social", "productPrice", "form", t("The price must be a plain number such as 49.00, without a currency symbol."), guessPrice(price) ? set(t("Write it as {value}", { value: guessPrice(price) }), { productPrice: guessPrice(price) }) : undefined);
    if (price && !currency) add("error", "social", "productCurrency", "none", t("A price needs a currency code, for example USD."));
    else if (currency && !isCurrency(currency.toUpperCase())) add("error", "social", "productCurrency", "form", t("The currency must be a three-letter ISO 4217 code such as USD or EUR."), guessCurrency(currency) ? set(t("Write it as {value}", { value: guessCurrency(currency) }), { productCurrency: guessCurrency(currency) }) : undefined);
  }
  if (meta.ogType === "profile" && !meta.profileFirstName.trim() && !meta.profileUsername.trim()) add("tip", "social", "profileFirstName", "none", t("Profile pages usually include a first name or a username."));

  // Icons
  if (!meta.iconIco.trim() && !meta.iconSvg.trim()) add("tip", "icons", "iconIco", "none", t("No favicon. Browsers will request /favicon.ico on their own, but naming it avoids a guess."), set(t("Name the usual path"), { iconIco: "/favicon.ico" }));
  else if (!meta.iconIco.trim() || isSvg(meta.iconIco)) add("tip", "icons", "iconIco", "svg", t("Google does not show SVG icons beside results. Add one as .ico or .png as well."), meta.iconIco.trim() ? undefined : set(t("Name the usual path"), { iconIco: "/favicon.ico" }));

  // Other languages
  const seen = new Map<string, number>();
  languages.items.forEach(({ lang: code, url }, index) => {
    const put = (patch: Partial<{ lang: string; url: string }>) => (now: Project) => withLanguages(now, { items: now.languages.items.map((one, at) => (at === index ? { ...one, ...patch } : one)) });
    if (!code.trim() && !url.trim()) return;
    const fault = languageFault(code);
    if (fault) add("warn", "languages", `languages.${index}.lang`, "form", fault.text, fault.better ? { label: t("Write it as {value}", { value: fault.better }), apply: put({ lang: fault.better }) } : undefined);
    if (!url.trim()) add("warn", "languages", `languages.${index}.url`, "none", t("The version “{code}” has no address yet, so it is left out.", { code: code.trim() || "?" }));
    else if (!isAbsoluteUrl(resolveUrl(url, origin))) add("error", "languages", `languages.${index}.url`, "relative", t("The address of the version “{code}” must start with https://.", { code: code.trim() || "?" }));
    const key = code.trim().toLowerCase();
    if (key && seen.has(key)) add("warn", "languages", `languages.${index}.lang`, "twice", t("The language “{code}” is in the list twice.", { code: code.trim() }));
    else if (key && key === lang.toLowerCase()) add("tip", "languages", `languages.${index}.lang`, "self", t("“{code}” is this page itself. It is written from the canonical URL, so this line is not needed.", { code: code.trim() }), { label: t("Remove the line"), apply: (now) => withLanguages(now, { items: now.languages.items.filter((_, at) => at !== index) }) });
    seen.set(key, index);
  });
  const links = languageLinks(project);
  if (links.length && !address) add("warn", "languages", "canonical", "languages", t("Every version has to name itself as well. Add the canonical URL of this page."));
  if (links.length && !lang) add("warn", "languages", "lang", "languages", t("Every version has to name itself as well. Set the language of this page."));
  if (links.length && !languages.fallback.trim()) add("tip", "languages", "languages.fallback", "none", t("There is no address for readers of all other languages (x-default)."), address ? { label: t("Use this page"), apply: (now) => withLanguages(now, { fallback: canonical }) } : undefined);

  // Structured data
  for (const kind of kinds.filter((one) => schema[one].on)) {
    const data = buildOne(project, kind)?.data;
    if (!data) {
      add("warn", "data", `schema.${kind}`, "empty", t("{type} is switched on, but its form is empty.", { type: kind === "faq" ? "FAQPage" : kind === "breadcrumbs" ? "BreadcrumbList" : kind[0].toUpperCase() + kind.slice(1) }));
      continue;
    }
    for (const finding of checkNode(data)) add(finding.level, "data", fieldOf(kind, finding.path), `${kind}:${finding.path}:${finding.level}`, finding.text, schemaFix(project, kind, finding.path));
  }
  if (schema.website.on && schema.website.searchUrl.trim()) add("tip", "data", "schema.website.searchUrl", "old", t("Google removed the search box from its results in November 2024, so this address has no effect there."), { label: t("Remove it"), apply: (now) => withSchema(now, "website", { searchUrl: "" }) });
  if (schema.website.on && address && address.pathname !== "/") add("tip", "data", "schema.website", "home", t("Google reads the name of a site only from its home page. Use WebSite there."));

  // Files
  if (files.robotsMode === "block" && meta.robotsIndex) add("warn", "files", "robotsMode", "block", t("robots.txt blocks every crawler, but the page is set to index. Crawlers that are blocked never see the robots meta tag."), { label: t("Let crawlers in"), apply: (now) => withFiles(now, { robotsMode: "allow" }) });
  if (files.robotsMode === "allow" && address) {
    const here = address.pathname + address.search;
    const blocking = splitLines(files.disallow).find((line) => blocks(robotsPath(line), here));
    if (blocking) add("warn", "files", "disallow", "self", t("robots.txt blocks this page itself through “{path}”, so crawlers never read its tags.", { path: blocking }));
  }
  const unusable = files.robotsMode === "allow" ? unusablePaths(files) : [];
  if (unusable.length) add("warn", "files", "disallow", "hash", t("Left out of robots.txt: “{line}”. A # would start a comment there.", { line: unusable[0] }));
  const entries = readSitemapLines(project);
  const unread = entries.filter(({ problem }) => problem === "unreadable");
  const foreign = entries.filter(({ problem }) => problem === "other-site");
  if (unread.length && files.sitemapUrls.trim()) add("warn", "files", "sitemapUrls", "unread", plural(unread.length, "{count} line is left out of the sitemap, because it is no address: “{line}”.", "{count} lines are left out of the sitemap, because they are no addresses. The first one: “{line}”.", { line: unread[0].line }));
  if (foreign.length) add("warn", "files", "sitemapUrls", "foreign", t("“{line}” belongs to another site. Search engines accept that only when you have proved that both are yours.", { line: foreign[0].line }));
  if (files.includeSitemapLine && !address && !isAbsoluteUrl(files.sitemapUrl)) add("tip", "files", "canonical", "sitemap", t("Add a canonical URL so the Sitemap line in robots.txt can point to your domain."));
  if (files.lastmod) add("tip", "files", "lastmod", "honest", t("Every page gets today's date. Leave it out unless all of them changed today: search engines stop believing dates that are not true."), { label: t("Leave the dates out"), apply: (now) => withFiles(now, { lastmod: false }) });

  const order: Record<IssueLevel, number> = { error: 0, warn: 1, tip: 2 };
  return issues.sort((a, b) => order[a.level] - order[b.level]);
}

/** The part of the form in which a field stands. */
const partOf = (path: string): Section => (path.startsWith("schema.") ? "data" : /^(title|description|canonical|siteName|author)$/.test(path) ? "page" : /^ogImage/.test(path) ? "picture" : "social");

/** The beginning of a value, long enough to know it again. */
function brief(value: string): string {
  const text = value.replace(/^https?:\/\/(www\.)?/i, "").replace(/\s+/g, " ").trim();
  const letters = Array.from(text);
  if (letters.length <= 36) return text;
  const start = letters.slice(0, 34).join("");
  // A sentence ends with a whole word, an address has none.
  return start.includes(" ") ? `${start.slice(0, start.lastIndexOf(" ")).replace(/[\s,;:.]+$/, "")} …` : `${start}…`;
}

/** The calendar day of a date that is written in one of the forms for robots. */
const dayOf = (value: string): string => (isRealDate(value) ? value.slice(0, 10) : new Date(Date.parse(`${value.replace(/^[a-z]+,? /i, "").replaceAll("-", " ").split(" ").slice(0, 3).join(" ")} UTC`)).toISOString().slice(0, 10));

/** Whether a rule of robots.txt covers this path: `*` stands for anything, `$` for the end. */
export function blocks(rule: string, path: string): boolean {
  if (!rule) return false;
  const pattern = rule.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replaceAll("*", ".*").replace(/\$(?!$)/g, "\\$");
  return new RegExp(`^${pattern}`).test(path);
}

/** Which field of the form holds what a check complains about. */
const fields: Partial<Record<SchemaKind, Record<string, string>>> = {
  article: { image: "image", datePublished: "datePublished", dateModified: "dateModified", "author.url": "authorUrl", mainEntityOfPage: "canonical" },
  product: { offers: "price", "offers.price": "price", "offers.priceCurrency": "currency", "offers.availability": "availability", "offers.url": "canonical", "aggregateRating.ratingValue": "ratingValue", "aggregateRating.reviewCount": "reviewCount" },
  event: { "location.address": "street", "offers.price": "price", "offers.priceCurrency": "currency", "offers.availability": "availability", "offers.url": "ticketUrl", "offers.validFrom": "ticketsFrom", "organizer.url": "organizerUrl" },
  recipe: { recipeYield: "servings", prepTime: "prepMinutes", cookTime: "cookMinutes", "aggregateRating.ratingValue": "ratingValue", "aggregateRating.reviewCount": "reviewCount" },
};
function fieldOf(kind: SchemaKind, path: string): string {
  if (path.startsWith("itemListElement") || path.startsWith("mainEntity.")) {
    const [, index = "0", part = ""] = path.split(".");
    return kind === "faq" ? `schema.faq.${index}.${part === "name" ? "q" : "a"}` : `schema.breadcrumbs.${index}.${part === "item" ? "url" : "name"}`;
  }
  const own = fields[kind]?.[path] ?? path;
  return own === "canonical" ? own : `schema.${kind}.${own}`;
}

/** Dates, prices and currencies that only need to be written differently. */
function schemaFix(project: Project, kind: SchemaKind, path: string): Fix | undefined {
  if (kind === "faq" || kind === "breadcrumbs") return undefined;
  const key = fieldOf(kind, path).split(".")[2];
  const form = project.schema[kind] as unknown as Record<string, unknown>;
  const value = key ? form[key] : undefined;
  if (typeof value !== "string" || !value.trim()) return undefined;
  const guess = /date|from/i.test(key) ? guessDate(value) : key === "price" ? guessPrice(value) : key === "currency" ? guessCurrency(value) : key === "ratingValue" && /^\d+,\d+$/.test(value.trim()) ? value.trim().replace(",", ".") : "";
  return guess && guess !== value.trim() ? { label: t("Write it as {value}", { value: guess }), apply: (now) => withSchema(now, kind, { [key]: guess }) } : undefined;
}

/** All fixes one after the other. A later one sees what an earlier one has changed. `shown` is the page as its visitor reads it, with the example texts in their language. */
export function fixAll(project: Project, facts: Facts = {}, shown: (project: Project) => Project = (one) => one): { project: Project; count: number } {
  let now = project;
  let count = 0;
  const done = new Set<string>();
  for (let round = 0; round < 80; round += 1) {
    const next = audit(shown(now), facts).find((issue) => issue.fix && isSafe(issue) && !done.has(issue.id));
    if (!next?.fix) break;
    done.add(next.id);
    now = next.fix.apply(now);
    count += 1;
  }
  return { project: now, count };
}

/** Whether a page may be found is a decision and not a mistake, and so is what becomes of an example or of half a sentence: these are only changed one by one. */
export const isSafe = (issue: Issue): boolean => !issue.fix?.ask && !issue.id.startsWith("example:") && !["robotsIndex:off", "robotsMode:block", "noarchive:old", "sitemapUrls:noindex", "unavailableAfter:past"].includes(issue.id);

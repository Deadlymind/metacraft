import { buildJsonLd } from "@/lib/schema/build";
import { languageLinks } from "./languages";
import type { MetaState, Project } from "./types";
import { normaliseHandle, splitList } from "./url";

export type Tag =
  | { kind: "comment"; text: string }
  | { kind: "title"; text: string }
  | { kind: "meta"; attrs: [string, string][] }
  | { kind: "link"; attrs: [string, string][] }
  | { kind: "jsonld"; data: unknown };

/** Values after the "blank means use the other field" fallbacks are applied. */
export function effective(meta: MetaState) {
  const title = meta.title.trim();
  const description = meta.description.trim();
  return {
    title,
    description,
    ogTitle: meta.ogTitle.trim() || title,
    ogDescription: meta.ogDescription.trim() || description,
    url: meta.canonical.trim(),
    image: meta.ogImage.trim(),
    imageAlt: meta.ogImageAlt.trim(),
    twitterSite: normaliseHandle(meta.twitterSite),
    twitterCreator: normaliseHandle(meta.twitterCreator),
  };
}

/** A limit as crawlers read it: a whole number from 0 up, or -1 for none. Anything else would be ignored by them. */
export const limitOf = (value: string): number | null => (/^(-1|\d+)$/.test(value.trim()) ? Number(value) : null);

/** The value of `<meta name="robots">`, for example `index, follow, max-image-preview:large`. */
export function robotsContent(meta: MetaState): string {
  const parts = [meta.robotsIndex ? "index" : "noindex", meta.robotsFollow ? "follow" : "nofollow"];
  for (const rule of ["noarchive", "nosnippet", "noimageindex", "notranslate"] as const) if (meta[rule]) parts.push(rule);
  const snippet = limitOf(meta.maxSnippet);
  if (snippet !== null) parts.push(`max-snippet:${snippet}`);
  if (meta.maxImagePreview) parts.push(`max-image-preview:${meta.maxImagePreview}`);
  const video = limitOf(meta.maxVideoPreview);
  if (video !== null) parts.push(`max-video-preview:${video}`);
  if (meta.unavailableAfter.trim()) parts.push(`unavailable_after: ${meta.unavailableAfter.trim()}`);
  return parts.join(", ");
}

/** Bing's rules for AI, each in a tag of its own as Microsoft shows them. */
export const bingRules = (meta: MetaState): string[] => [...(meta.bingTraining ? [`ai-training:${meta.bingTraining}`] : []), ...(meta.bingGrounding ? [`ai-grounding:${meta.bingGrounding}`] : [])];

/**
 * The size to name for the favicon, or "". An .ico holds several sizes, and naming 32x32 lets a browser that knows
 * both kinds take the SVG beside it. A .png has one size only, which nobody has told us, so nothing is claimed.
 */
export const icoSize = ({ iconIco, iconSvg }: MetaState): string => (/^[^?#]*\.ico([?#]|$)/i.test(iconIco.trim()) && iconSvg.trim() ? "32x32" : "");

const named = (name: string, content: string): Tag[] => (content.trim() ? [{ kind: "meta", attrs: [["name", name], ["content", content.trim()]] }] : []);
const property = (name: string, content: string): Tag[] => (content.trim() ? [{ kind: "meta", attrs: [["property", name], ["content", content.trim()]] }] : []);
const linked = (rel: string, href: string, more: [string, string][] = []): Tag[] => (href.trim() ? [{ kind: "link", attrs: [["rel", rel], ["href", href.trim()], ...more] }] : []);

function openGraph(meta: MetaState): Tag[] {
  const e = effective(meta);
  const picture = e.image ? [...property("og:image", e.image), ...property("og:image:width", meta.ogImageWidth), ...property("og:image:height", meta.ogImageHeight), ...property("og:image:alt", e.imageAlt)] : [];
  const more: Record<MetaState["ogType"], () => Tag[]> = {
    website: () => [],
    article: () => [
      ...property("article:published_time", meta.articlePublished),
      ...property("article:modified_time", meta.articleModified),
      ...property("article:author", meta.articleAuthor),
      ...property("article:section", meta.articleSection),
      ...splitList(meta.articleTags).flatMap((tag) => property("article:tag", tag)),
    ],
    product: () => [
      ...property("product:price:amount", meta.productPrice),
      ...property("product:price:currency", meta.productCurrency.toUpperCase()),
      ...property("product:availability", meta.productAvailability),
      ...property("product:brand", meta.productBrand),
    ],
    profile: () => [...property("profile:first_name", meta.profileFirstName), ...property("profile:last_name", meta.profileLastName), ...property("profile:username", meta.profileUsername)],
  };
  return [
    ...property("og:type", meta.ogType),
    ...property("og:title", e.ogTitle),
    ...property("og:description", e.ogDescription),
    ...property("og:url", e.url),
    ...property("og:site_name", meta.siteName),
    ...property("og:locale", meta.locale),
    ...picture,
    ...more[meta.ogType](),
  ];
}

/** The ordered list of tags for the `<head>`, grouped with comments. Every output is written from it. */
export function buildTags(project: Project): Tag[] {
  const { meta, schema } = project;
  const e = effective(meta);
  const group = (text: string, tags: Tag[]): Tag[] => (tags.length ? [{ kind: "comment", text }, ...tags] : []);
  return [
    ...(meta.includeBasics ? [{ kind: "meta", attrs: [["charset", "utf-8"]] } satisfies Tag, ...named("viewport", "width=device-width, initial-scale=1")] : []),
    ...group("Search engines", [
      ...(e.title ? [{ kind: "title", text: e.title } satisfies Tag] : []),
      ...named("description", e.description),
      ...named("author", meta.author),
      ...linked("canonical", e.url),
      ...named("robots", robotsContent(meta)),
      ...bingRules(meta).flatMap((rule) => named("Bingbot", rule)),
      ...named("theme-color", meta.themeColor),
    ]),
    ...group("Other languages", languageLinks(project).flatMap(({ lang, url }) => (url ? [{ kind: "link", attrs: [["rel", "alternate"], ["hreflang", lang], ["href", url]] } satisfies Tag] : []))),
    ...group("Open Graph", openGraph(meta)),
    ...group("Twitter / X card", [
      ...named("twitter:card", meta.twitterCard),
      ...named("twitter:site", e.twitterSite),
      ...named("twitter:creator", e.twitterCreator),
      ...named("twitter:title", e.ogTitle),
      ...named("twitter:description", e.ogDescription),
      ...(e.image ? [...named("twitter:image", e.image), ...named("twitter:image:alt", e.imageAlt)] : []),
    ]),
    ...group("Icons", [
      ...linked("icon", meta.iconIco, icoSize(meta) ? [["sizes", icoSize(meta)]] : []),
      ...linked("icon", meta.iconSvg, [["type", "image/svg+xml"]]),
      ...linked("apple-touch-icon", meta.iconApple),
      ...linked("manifest", meta.manifest),
    ]),
    ...group("Structured data", schema.inHead ? buildJsonLd(project).map(({ data }) => ({ kind: "jsonld", data }) satisfies Tag) : []),
  ];
}

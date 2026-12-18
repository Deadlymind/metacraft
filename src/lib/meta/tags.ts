import { buildJsonLd } from "./jsonld";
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

/** The value of `<meta name="robots">`, for example `index, follow, max-image-preview:large`. */
export function robotsContent(meta: MetaState): string {
  const parts = [meta.robotsIndex ? "index" : "noindex", meta.robotsFollow ? "follow" : "nofollow"];
  if (meta.noarchive) parts.push("noarchive");
  if (meta.nosnippet) parts.push("nosnippet");
  if (meta.noimageindex) parts.push("noimageindex");
  if (meta.notranslate) parts.push("notranslate");
  const snippet = meta.maxSnippet.trim();
  if (/^-?\d+$/.test(snippet)) parts.push(`max-snippet:${snippet}`);
  if (meta.maxImagePreview) parts.push(`max-image-preview:${meta.maxImagePreview}`);
  const video = meta.maxVideoPreview.trim();
  if (/^-?\d+$/.test(video)) parts.push(`max-video-preview:${video}`);
  return parts.join(", ");
}

const named = (name: string, content: string): Tag => ({ kind: "meta", attrs: [["name", name], ["content", content]] });
const property = (name: string, content: string): Tag => ({ kind: "meta", attrs: [["property", name], ["content", content]] });

function pushIf(list: Tag[], tag: Tag) {
  if (tag.kind !== "meta") return list.push(tag);
  const content = tag.attrs.find(([k]) => k === "content")?.[1] ?? "";
  if (content.trim() !== "") list.push(tag);
}

/** The ordered list of tags for the `<head>`, grouped with comments. */
export function buildTags(project: Project): Tag[] {
  const { meta, schema } = project;
  const e = effective(meta);
  const tags: Tag[] = [];

  if (meta.includeBasics) {
    tags.push({ kind: "meta", attrs: [["charset", "utf-8"]] });
    tags.push(named("viewport", "width=device-width, initial-scale=1"));
  }

  tags.push({ kind: "comment", text: "Search engines" });
  if (e.title) tags.push({ kind: "title", text: e.title });
  pushIf(tags, named("description", e.description));
  pushIf(tags, named("author", meta.author.trim()));
  if (e.url) tags.push({ kind: "link", attrs: [["rel", "canonical"], ["href", e.url]] });
  tags.push(named("robots", robotsContent(meta)));
  pushIf(tags, named("theme-color", meta.themeColor.trim()));

  const og: Tag[] = [];
  og.push(property("og:type", meta.ogType));
  pushIf(og, property("og:title", e.ogTitle));
  pushIf(og, property("og:description", e.ogDescription));
  pushIf(og, property("og:url", e.url));
  pushIf(og, property("og:site_name", meta.siteName.trim()));
  pushIf(og, property("og:locale", meta.locale.trim()));
  if (e.image) {
    og.push(property("og:image", e.image));
    pushIf(og, property("og:image:width", meta.ogImageWidth.trim()));
    pushIf(og, property("og:image:height", meta.ogImageHeight.trim()));
    pushIf(og, property("og:image:alt", e.imageAlt));
  }
  if (meta.ogType === "article") {
    pushIf(og, property("article:published_time", meta.articlePublished.trim()));
    pushIf(og, property("article:modified_time", meta.articleModified.trim()));
    pushIf(og, property("article:author", meta.articleAuthor.trim()));
    pushIf(og, property("article:section", meta.articleSection.trim()));
    for (const tag of splitList(meta.articleTags)) og.push(property("article:tag", tag));
  } else if (meta.ogType === "product") {
    pushIf(og, property("product:price:amount", meta.productPrice.trim()));
    pushIf(og, property("product:price:currency", meta.productCurrency.trim().toUpperCase()));
    pushIf(og, property("product:availability", meta.productAvailability.trim()));
    pushIf(og, property("product:brand", meta.productBrand.trim()));
  } else if (meta.ogType === "profile") {
    pushIf(og, property("profile:first_name", meta.profileFirstName.trim()));
    pushIf(og, property("profile:last_name", meta.profileLastName.trim()));
    pushIf(og, property("profile:username", meta.profileUsername.trim()));
  }
  tags.push({ kind: "comment", text: "Open Graph" }, ...og);

  const tw: Tag[] = [named("twitter:card", meta.twitterCard)];
  pushIf(tw, named("twitter:site", e.twitterSite));
  pushIf(tw, named("twitter:creator", e.twitterCreator));
  pushIf(tw, named("twitter:title", e.ogTitle));
  pushIf(tw, named("twitter:description", e.ogDescription));
  if (e.image) {
    tw.push(named("twitter:image", e.image));
    pushIf(tw, named("twitter:image:alt", e.imageAlt));
  }
  tags.push({ kind: "comment", text: "Twitter / X card" }, ...tw);

  const icons: Tag[] = [];
  const ico = meta.iconIco.trim();
  const svg = meta.iconSvg.trim();
  const apple = meta.iconApple.trim();
  const manifest = meta.manifest.trim();
  if (ico) icons.push({ kind: "link", attrs: [["rel", "icon"], ["href", ico], ["sizes", "32x32"]] });
  if (svg) icons.push({ kind: "link", attrs: [["rel", "icon"], ["href", svg], ["type", "image/svg+xml"]] });
  if (apple) icons.push({ kind: "link", attrs: [["rel", "apple-touch-icon"], ["href", apple]] });
  if (manifest) icons.push({ kind: "link", attrs: [["rel", "manifest"], ["href", manifest]] });
  if (icons.length) tags.push({ kind: "comment", text: "Icons" }, ...icons);

  if (schema.inHead) {
    const blocks = buildJsonLd(project);
    if (blocks.length) {
      tags.push({ kind: "comment", text: "Structured data" });
      for (const b of blocks) tags.push({ kind: "jsonld", data: b.data });
    }
  }

  return tags;
}

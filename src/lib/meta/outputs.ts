// The same tags for every kind of project. All of them are written from the one list in tags.ts,
// so no format can say something else than the HTML.
import { t } from "@/i18n";
import { buildJsonLd } from "@/lib/schema/build";
import { commentText, escapeAttr, escapeText, jsonForScript, oneLine, RawCode, toJs, toPhp } from "./escape";
import { renderRobotsTxt, renderSitemapXml } from "./files";
import { languageLinks } from "./languages";
import { bingRules, buildTags, effective, icoSize, limitOf, robotsContent, type Tag } from "./tags";
import type { MetaState, Project } from "./types";
import { originOf, splitList } from "./url";

type Attributes = readonly (readonly [string, string])[];
const written = (attrs: Attributes): string => attrs.map(([key, value]) => `${key}="${escapeAttr(oneLine(value))}"`).join(" ");
const script = (data: unknown): string => `<script type="application/ld+json">\n${jsonForScript(data)}\n</script>`;

function asHtml(tag: Tag): string {
  switch (tag.kind) {
    case "comment":
      return `\n<!-- ${commentText(t(tag.text))} -->`;
    case "title":
      return `<title>${escapeText(oneLine(tag.text))}</title>`;
    case "meta":
    case "link":
      return `<${tag.kind} ${written(tag.attrs)}>`;
    case "jsonld":
      return script(tag.data);
  }
}

const direction = (lang: string): string => (/^(ar|ur|fa|he|ps|sd|yi|dv|ckb|ug)(-|$)/i.test(lang) ? ' dir="rtl"' : "");
const languageOf = (project: Project): string => commentText(project.meta.lang);
const root = (project: Project): string => `<html lang="${escapeAttr(languageOf(project))}"${direction(languageOf(project))}>`;

/** The complete set of tags, ready to paste inside `<head>`. */
export function renderHead(project: Project): string {
  const intro = languageOf(project) ? `<!-- ${commentText(t("Set the language on the root element:"))} ${root(project)} -->\n` : "";
  return `${intro}${buildTags(project).map(asHtml).join("\n").replace(/^\n/, "")}\n`;
}

/** The same tags behind the root element, to compare them with those of a whole page. */
export const renderPage = (project: Project): string => `${languageOf(project) ? root(project) : "<html>"}\n${renderHead(project)}`;

/** Every JSON-LD block as its own `<script>` element. */
export const renderJsonLd = (project: Project): string => {
  const blocks = buildJsonLd(project);
  return blocks.length ? `${blocks.map(({ data }) => script(data)).join("\n\n")}\n` : "";
};

const whole = (value: string): number | undefined => (/^\d+$/.test(value.trim()) ? Number(value) : undefined);
const words = (value: string): string | undefined => oneLine(value) || undefined;
const filled = <T extends object>(value: T): T | undefined => (Object.values(value).some((one) => one !== undefined) ? value : undefined);
const structured = (project: Project): unknown[] => (project.schema.inHead ? buildJsonLd(project).map(({ data }) => data) : []);

function nextRobots(meta: MetaState): Record<string, unknown> {
  return {
    index: meta.robotsIndex,
    follow: meta.robotsFollow,
    noarchive: meta.noarchive || undefined,
    nosnippet: meta.nosnippet || undefined,
    noimageindex: meta.noimageindex || undefined,
    notranslate: meta.notranslate || undefined,
    unavailable_after: words(meta.unavailableAfter),
    "max-snippet": limitOf(meta.maxSnippet) ?? undefined,
    "max-image-preview": meta.maxImagePreview || undefined,
    "max-video-preview": limitOf(meta.maxVideoPreview) ?? undefined,
  };
}

/** A `metadata` (and, when needed, `viewport`) export for the Next.js App Router. */
export function renderNext(project: Project): string {
  const { meta } = project;
  const e = effective(meta);
  const origin = originOf(meta.canonical);
  const tags = splitList(meta.articleTags);
  const bing = bingRules(meta);
  const links = languageLinks(project).filter(({ url }) => url);
  const icon = [...(words(meta.iconIco) ? [{ url: words(meta.iconIco), sizes: words(icoSize(meta)) }] : []), ...(words(meta.iconSvg) ? [{ url: words(meta.iconSvg), type: "image/svg+xml" }] : [])];
  const metadata = {
    metadataBase: origin ? new RawCode(`new URL(${JSON.stringify(origin)})`) : undefined,
    title: words(e.title),
    description: words(e.description),
    applicationName: words(meta.siteName),
    authors: words(meta.author) ? [{ name: words(meta.author) }] : undefined,
    alternates: filled({ canonical: words(e.url), languages: links.length ? Object.fromEntries(links.map(({ lang, url }) => [lang, url])) : undefined }),
    robots: nextRobots(meta),
    openGraph: {
      type: meta.ogType === "product" ? undefined : meta.ogType,
      title: words(e.ogTitle),
      description: words(e.ogDescription),
      url: words(e.url),
      siteName: words(meta.siteName),
      locale: words(meta.locale),
      images: e.image ? [{ url: e.image, width: whole(meta.ogImageWidth), height: whole(meta.ogImageHeight), alt: words(e.imageAlt) }] : undefined,
      ...(meta.ogType === "article"
        ? { publishedTime: words(meta.articlePublished), modifiedTime: words(meta.articleModified), authors: words(meta.articleAuthor) ? [words(meta.articleAuthor)] : undefined, section: words(meta.articleSection), tags: tags.length ? tags : undefined }
        : meta.ogType === "profile"
          ? { firstName: words(meta.profileFirstName), lastName: words(meta.profileLastName), username: words(meta.profileUsername) }
          : {}),
    },
    twitter: {
      card: meta.twitterCard,
      site: words(e.twitterSite),
      creator: words(e.twitterCreator),
      title: words(e.ogTitle),
      description: words(e.ogDescription),
      images: e.image ? [words(e.imageAlt) ? { url: e.image, alt: words(e.imageAlt) } : e.image] : undefined,
    },
    icons: filled({ icon: icon.length ? icon : undefined, apple: words(meta.iconApple) }),
    manifest: words(meta.manifest),
    other: filled({
      ...(meta.ogType === "product"
        ? {
            "og:type": "product",
            "product:price:amount": words(meta.productPrice),
            "product:price:currency": words(meta.productCurrency.toUpperCase()),
            "product:availability": words(meta.productAvailability),
            "product:brand": words(meta.productBrand),
          }
        : {}),
      Bingbot: bing.length ? bing : undefined,
    }),
  };
  const themeColor = words(meta.themeColor);
  const data = structured(project);
  const lines = [`import type { Metadata${themeColor ? ", Viewport" : ""} } from "next";`, "", `// ${oneLine(t("app/layout.tsx or any page.tsx (App Router)."))}`];
  if (languageOf(project)) lines.push(`// ${oneLine(t("Set the language in the root layout:"))} ${root(project)}`);
  if (meta.ogType === "product") lines.push(`// ${oneLine(t("Next.js has no built-in Open Graph product type, so those tags go through `other`,"))}`, `// ${oneLine(t('which writes them as <meta name="…">. Add them by hand if a consumer needs property="…".'))}`);
  lines.push(`export const metadata: Metadata = ${toJs(metadata)};`);
  if (themeColor) lines.push("", `export const viewport: Viewport = ${toJs({ themeColor })};`);
  if (data.length) {
    lines.push(
      "",
      `// ${oneLine(t("Structured data is not part of the metadata. Put this into the page:"))}`,
      '// {structuredData.map((data, index) => <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\\\u003c") }} />)}',
      `const structuredData = ${toJs(data)};`,
    );
  }
  return `${lines.join("\n")}\n`;
}

/** Tags without their comments and structured data, as attributes. */
const plain = (project: Project, kind: "meta" | "link"): Record<string, string>[] => buildTags(project).flatMap((tag) => (tag.kind === kind ? [Object.fromEntries(tag.attrs.map(([key, value]) => [key, oneLine(value)]))] : []));

/** What `useSeoMeta` calls the tags it knows. The others go through `useHead`. */
const seoNames: Record<string, string> = {
  description: "description",
  author: "author",
  robots: "robots",
  "theme-color": "themeColor",
  "og:type": "ogType",
  "og:title": "ogTitle",
  "og:description": "ogDescription",
  "og:url": "ogUrl",
  "og:site_name": "ogSiteName",
  "og:locale": "ogLocale",
  "og:image": "ogImage",
  "og:image:width": "ogImageWidth",
  "og:image:height": "ogImageHeight",
  "og:image:alt": "ogImageAlt",
  "article:published_time": "articlePublishedTime",
  "article:modified_time": "articleModifiedTime",
  "article:author": "articleAuthor",
  "article:section": "articleSection",
  "article:tag": "articleTag",
  "profile:first_name": "profileFirstName",
  "profile:last_name": "profileLastName",
  "profile:username": "profileUsername",
  "twitter:card": "twitterCard",
  "twitter:site": "twitterSite",
  "twitter:creator": "twitterCreator",
  "twitter:title": "twitterTitle",
  "twitter:description": "twitterDescription",
  "twitter:image": "twitterImage",
  "twitter:image:alt": "twitterImageAlt",
};
const listed = new Set(["articleAuthor", "articleTag"]);

export function renderNuxt(project: Project): string {
  const title = words(project.meta.title);
  const seo: Record<string, unknown> = { title };
  const others: Record<string, string>[] = [];
  for (const tag of plain(project, "meta")) {
    const key = seoNames[tag.name ?? tag.property ?? ""];
    // Nuxt writes the character set and the viewport by itself.
    if (tag.charset || tag.name === "viewport") continue;
    // The types of useSeoMeta do not know the product type.
    if (!key || (key === "ogType" && tag.content === "product")) others.push(tag);
    else if (listed.has(key)) seo[key] = [...((seo[key] as string[] | undefined) ?? []), tag.content];
    else seo[key] = tag.content;
  }
  const lang = languageOf(project);
  const link = plain(project, "link");
  const data = structured(project);
  const head = filled({
    htmlAttrs: lang ? { lang, dir: direction(lang) ? "rtl" : undefined } : undefined,
    meta: others.length ? others : undefined,
    link: link.length ? link : undefined,
    script: data.length ? data.map((one) => ({ type: "application/ld+json", innerHTML: new RawCode(`JSON.stringify(${toJs(one, 3)})`) })) : undefined,
  });
  return `<script setup lang="ts">\n// ${oneLine(t("In any page or layout of Nuxt."))}\nuseSeoMeta(${toJs(seo)});\n${head ? `\nuseHead(${toJs(head)});\n` : ""}</script>\n`;
}

/** Names for the values that the templates share. */
const shared = (project: Project) => {
  const e = effective(project.meta);
  return { title: oneLine(e.title), description: oneLine(e.description) };
};

export function renderAstro(project: Project): string {
  const { title } = shared(project);
  const data = structured(project);
  // In a template, "{" would start an expression, but not inside a quoted attribute.
  const tags = buildTags(project).flatMap((tag) => (tag.kind === "comment" ? [`\n<!-- ${commentText(t(tag.text)).replace(/[{}]/g, "")} -->`] : tag.kind === "title" ? ["<title>{title}</title>"] : tag.kind === "jsonld" ? [] : [`<${tag.kind} ${written(tag.attrs)} />`]));
  const front = [
    `// ${oneLine(t("In the head of a layout or page of Astro."))}`,
    ...(languageOf(project) ? [`// ${oneLine(t("Set the language on the root element:"))} ${root(project)}`] : []),
    ...(title ? [`const title = ${toJs(title)};`] : []),
    ...(data.length ? [`const structuredData = ${toJs(data)};`] : []),
  ];
  const scripts = data.length ? ['{structuredData.map((data) => <script is:inline type="application/ld+json" set:html={JSON.stringify(data).replace(/</g, "\\\\u003c")} />)}'] : [];
  return `---\n${front.join("\n")}\n---\n${[...tags, ...scripts].join("\n").replace(/^\n/, "")}\n`;
}

export function renderSvelte(project: Project): string {
  const { title } = shared(project);
  const data = structured(project);
  // Svelte reads "{" as the start of an expression, also inside quotation marks.
  const safe = (text: string) => text.replace(/\{/g, "&#123;").replace(/\}/g, "&#125;");
  const tags = buildTags(project).flatMap((tag) => {
    if (tag.kind === "comment") return [`\n  <!-- ${safe(commentText(t(tag.text)))} -->`];
    if (tag.kind === "title") return ["  <title>{title}</title>"];
    if (tag.kind === "jsonld") return [];
    // app.html already has the character set and the viewport.
    if (tag.attrs[0][0] === "charset" || tag.attrs[0][1] === "viewport") return [];
    return [`  <${tag.kind} ${safe(written(tag.attrs))} />`];
  });
  const code = [
    `  // ${oneLine(t("In any +page.svelte or +layout.svelte of SvelteKit."))}`,
    ...(languageOf(project) ? [`  // ${oneLine(t("Set the language in src/app.html:"))} lang="${languageOf(project)}"${direction(languageOf(project))}`] : []),
    ...(title ? [`  const title = ${toJs(title)};`] : []),
    ...(data.length ? [`  const structuredData = ${toJs(data, 1)};`, "  // The closing tag is put together from two parts, because it would end this block.", '  const asScript = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\\\u003c")}<` + "/script>";'] : []),
  ];
  const scripts = data.length ? ["  {#each structuredData as data}", "    {@html asScript(data)}", "  {/each}"] : [];
  return `<script>\n${code.join("\n")}\n</script>\n\n<svelte:head>\n${[...tags, ...scripts].join("\n").replace(/^\n/, "")}\n</svelte:head>\n`;
}

export function renderPhp(project: Project): string {
  const { title, description } = shared(project);
  const e = effective(project.meta);
  const data = structured(project);
  const page: Record<string, string | undefined> = {
    title: title || undefined,
    description: description || undefined,
    shareTitle: oneLine(e.ogTitle) || undefined,
    shareDescription: oneLine(e.ogDescription) || undefined,
    url: oneLine(e.url) || undefined,
    image: oneLine(e.image) || undefined,
    imageAlt: oneLine(e.imageAlt) || undefined,
  };
  const names: Record<string, string> = {
    description: "description",
    "og:title": "shareTitle",
    "og:description": "shareDescription",
    "og:url": "url",
    "og:image": "image",
    "og:image:alt": "imageAlt",
    "twitter:title": "shareTitle",
    "twitter:description": "shareDescription",
    "twitter:image": "image",
    "twitter:image:alt": "imageAlt",
  };
  // Everything else is the same on every call and stands in the template as it is. "<?" cannot appear, "<" is escaped.
  const tags = buildTags(project).flatMap((tag) => {
    if (tag.kind === "comment") return [`\n<!-- ${commentText(t(tag.text))} -->`];
    if (tag.kind === "title") return ["<title><?= $e($page['title']) ?></title>"];
    if (tag.kind === "jsonld") return [];
    const [[first, name]] = tag.attrs;
    if (tag.kind === "link" && name === "canonical") return [`<link rel="canonical" href="<?= $e($page['url']) ?>">`];
    if (tag.kind === "meta" && names[name] && page[names[name]] !== undefined) return [`<meta ${first}="${name}" content="<?= $e($page['${names[name]}']) ?>">`];
    return [`<${tag.kind} ${written(tag.attrs)}>`];
  });
  const scripts = data.length ? ["<?php foreach ($structuredData as $data): ?>", '<script type="application/ld+json"><?= json_encode($data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?></script>', "<?php endforeach; ?>"] : [];
  const head = [
    "<?php",
    `// ${oneLine(t("Include this file inside the head of the page.")).replaceAll("?>", "")}`,
    ...(languageOf(project) ? [`// ${oneLine(t("Set the language on the root element:")).replaceAll("?>", "")} ${root(project)}`] : []),
    `$page = ${toPhp(page)};`,
    "$e = fn (string $text): string => htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');",
    ...(data.length ? [`$structuredData = ${toPhp(data)};`] : []),
    "?>",
  ];
  return `${head.join("\n")}\n${[...tags, ...scripts].join("\n").replace(/^\n/, "")}\n`;
}

export type OutputId = "html" | "next" | "nuxt" | "astro" | "svelte" | "php" | "jsonld" | "robots" | "sitemap";

export type Output = {
  id: OutputId;
  /** A name, or a word that has a translation. */
  name: string;
  file: string;
  type: string;
  /** Where it goes, as one sentence. */
  place: string;
  /** Written for the whole site and not for one page. */
  site?: boolean;
  render: (project: Project, today: string) => string;
};

export const outputs: readonly Output[] = [
  { id: "html", name: "HTML", file: "head.html", type: "text/html", place: "Paste inside the <head> of the page.", render: renderHead },
  { id: "next", name: "Next.js", file: "metadata.ts", type: "text/plain", place: "For a layout.tsx or page.tsx in the App Router.", render: renderNext },
  { id: "nuxt", name: "Nuxt", file: "head.vue", type: "text/plain", place: "For the script of a page or layout in Nuxt.", render: renderNuxt },
  { id: "astro", name: "Astro", file: "Head.astro", type: "text/plain", place: "A component for the head of an Astro layout.", render: renderAstro },
  { id: "svelte", name: "SvelteKit", file: "Head.svelte", type: "text/plain", place: "For a +page.svelte or +layout.svelte.", render: renderSvelte },
  { id: "php", name: "PHP", file: "head.php", type: "text/plain", place: "A file to include inside the head. Values are escaped when they are printed.", render: renderPhp },
  { id: "jsonld", name: "JSON-LD", file: "structured-data.html", type: "text/html", place: "One script element per type. Place them in the head or the body.", render: renderJsonLd },
  { id: "robots", name: "robots.txt", file: "robots.txt", type: "text/plain", place: "Save as /robots.txt at the root of the domain.", site: true, render: renderRobotsTxt },
  { id: "sitemap", name: "sitemap.xml", file: "sitemap.xml", type: "application/xml", place: "Save as /sitemap.xml, or wherever the Sitemap line points.", site: true, render: renderSitemapXml },
];
export const outputOf = (id: OutputId): Output => outputs.find((one) => one.id === id) as Output;
export { robotsContent };

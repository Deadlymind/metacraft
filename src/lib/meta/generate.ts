import { t } from "@/i18n";
import { commentText, escapeAttr, escapeText, escapeXml, jsonForScript, oneLine, RawCode, toJs } from "./escape";
import { buildJsonLd } from "./jsonld";
import { buildTags, effective, type Tag } from "./tags";
import type { FilesState, MetaState, Project } from "./types";
import { originOf, resolveUrl, splitLines, splitList } from "./url";

function renderTag(tag: Tag): string {
  switch (tag.kind) {
    case "comment":
      return `\n<!-- ${commentText(t(tag.text))} -->`;
    case "title":
      return `<title>${escapeText(oneLine(tag.text))}</title>`;
    case "meta":
    case "link":
      return `<${tag.kind} ${tag.attrs.map(([k, v]) => `${k}="${escapeAttr(oneLine(v))}"`).join(" ")}>`;
    case "jsonld":
      return `<script type="application/ld+json">\n${jsonForScript(tag.data)}\n</script>`;
  }
}

function direction(lang: string): string {
  return /^(ar|ur|fa|he|ps|sd|yi|dv)(-|$)/i.test(lang) ? ' dir="rtl"' : "";
}

/** The complete set of tags, ready to paste inside `<head>`. */
export function renderHead(project: Project): string {
  const lang = project.meta.lang.trim();
  const lines = buildTags(project).map(renderTag);
  const intro = lang ? `<!-- ${commentText(t("Set the language on the root element:"))} <html lang="${escapeAttr(commentText(lang))}"${direction(lang)}> -->\n` : "";
  return `${intro}${lines.join("\n").replace(/^\n/, "")}\n`;
}

/** Every JSON-LD block as its own `<script>` element. */
export function renderJsonLd(project: Project): string {
  const blocks = buildJsonLd(project);
  if (blocks.length === 0) return "";
  return `${blocks.map((b) => `<script type="application/ld+json">\n${jsonForScript(b.data)}\n</script>`).join("\n\n")}\n`;
}

function intOrUndefined(value: string): number | undefined {
  const v = value.trim();
  return /^-?\d+$/.test(v) ? Number(v) : undefined;
}

function nextRobots(meta: MetaState): Record<string, unknown> {
  return {
    index: meta.robotsIndex,
    follow: meta.robotsFollow,
    noarchive: meta.noarchive || undefined,
    nosnippet: meta.nosnippet || undefined,
    noimageindex: meta.noimageindex || undefined,
    notranslate: meta.notranslate || undefined,
    "max-snippet": intOrUndefined(meta.maxSnippet),
    "max-image-preview": meta.maxImagePreview || undefined,
    "max-video-preview": intOrUndefined(meta.maxVideoPreview),
  };
}

function text(value: string): string | undefined {
  const v = oneLine(value);
  return v === "" ? undefined : v;
}

/** A `metadata` (and, when needed, `viewport`) export for the Next.js App Router. */
export function renderNextMetadata(project: Project): string {
  const { meta } = project;
  const e = effective(meta);
  const origin = originOf(meta.canonical);

  const image = e.image
    ? [
        {
          url: e.image,
          width: intOrUndefined(meta.ogImageWidth),
          height: intOrUndefined(meta.ogImageHeight),
          alt: text(e.imageAlt),
        },
      ]
    : undefined;

  const openGraph: Record<string, unknown> = {
    type: meta.ogType === "product" ? undefined : meta.ogType,
    title: text(e.ogTitle),
    description: text(e.ogDescription),
    url: text(e.url),
    siteName: text(meta.siteName),
    locale: text(meta.locale),
    images: image,
  };
  if (meta.ogType === "article") {
    openGraph.publishedTime = text(meta.articlePublished);
    openGraph.modifiedTime = text(meta.articleModified);
    openGraph.authors = meta.articleAuthor.trim() ? [oneLine(meta.articleAuthor)] : undefined;
    openGraph.section = text(meta.articleSection);
    const tags = splitList(meta.articleTags);
    openGraph.tags = tags.length ? tags : undefined;
  } else if (meta.ogType === "profile") {
    openGraph.firstName = text(meta.profileFirstName);
    openGraph.lastName = text(meta.profileLastName);
    openGraph.username = text(meta.profileUsername);
  }

  const other: Record<string, unknown> = {};
  if (meta.ogType === "product") {
    other["og:type"] = "product";
    if (text(meta.productPrice)) other["product:price:amount"] = text(meta.productPrice);
    if (text(meta.productCurrency)) other["product:price:currency"] = text(meta.productCurrency)?.toUpperCase();
    if (text(meta.productAvailability)) other["product:availability"] = text(meta.productAvailability);
    if (text(meta.productBrand)) other["product:brand"] = text(meta.productBrand);
  }

  const iconList: Record<string, unknown>[] = [];
  if (text(meta.iconIco)) iconList.push({ url: text(meta.iconIco), sizes: "32x32" });
  if (text(meta.iconSvg)) iconList.push({ url: text(meta.iconSvg), type: "image/svg+xml" });
  const icons: Record<string, unknown> = {
    icon: iconList.length ? iconList : undefined,
    apple: text(meta.iconApple),
  };

  const metadata: Record<string, unknown> = {
    metadataBase: origin ? new RawCode(`new URL(${JSON.stringify(origin)})`) : undefined,
    title: text(e.title),
    description: text(e.description),
    applicationName: text(meta.siteName),
    authors: text(meta.author) ? [{ name: text(meta.author) }] : undefined,
    alternates: text(e.url) ? { canonical: text(e.url) } : undefined,
    robots: nextRobots(meta),
    openGraph,
    twitter: {
      card: meta.twitterCard,
      site: text(e.twitterSite),
      creator: text(e.twitterCreator),
      title: text(e.ogTitle),
      description: text(e.ogDescription),
      images: e.image ? [text(e.imageAlt) ? { url: e.image, alt: text(e.imageAlt) } : e.image] : undefined,
    },
    icons: icons.icon || icons.apple ? icons : undefined,
    manifest: text(meta.manifest),
    other: Object.keys(other).length ? other : undefined,
  };

  const themeColor = text(meta.themeColor);
  const lang = text(meta.lang);
  const lines: string[] = [];
  lines.push(`import type { Metadata${themeColor ? ", Viewport" : ""} } from "next";`, "");
  lines.push("// " + oneLine(t("app/layout.tsx or any page.tsx (App Router).")));
  if (lang) lines.push(`// ${oneLine(t("Set the language in the root layout:"))} <html lang=${JSON.stringify(lang)}${direction(lang)}>`);
  if (meta.ogType === "product") {
    lines.push("// " + oneLine(t("Next.js has no built-in Open Graph product type, so those tags go through `other`,")));
    lines.push("// " + oneLine(t("which writes them as <meta name=\"…\">. Add them by hand if a consumer needs property=\"…\".")));
  }
  lines.push(`export const metadata: Metadata = ${toJs(metadata)};`);
  if (themeColor) {
    lines.push("", `export const viewport: Viewport = ${toJs({ themeColor })};`);
  }
  return `${lines.join("\n")}\n`;
}

/** One robots.txt path: a single line that starts with `/` (or a wildcard). */
function cleanPath(value: string): string {
  // A full URL is cut down to its path. "#" starts a comment in robots.txt ("Disallow: /#/admin" reads as
  // "Disallow: /" and blocks the whole site), so a line that has one is left out.
  const path = value.trim().replace(/^(dis)?allow\s*:\s*/i, "").replace(/^https?:\/\/[^/?#]*/i, "");
  if (!path || path.includes("#")) return "";
  // A space is part of the address. Crawlers know it as "%20".
  const v = path.replace(/\s/g, "%20");
  return v.startsWith("/") || v.startsWith("*") ? v : `/${v}`;
}

export function sitemapLocation(files: FilesState, meta: MetaState): string {
  const origin = originOf(meta.canonical);
  const custom = files.sitemapUrl.trim();
  if (custom) return resolveUrl(custom, origin);
  return origin ? `${origin}/sitemap.xml` : "";
}

export function renderRobotsTxt({ files, meta }: Project): string {
  const lines = ["User-agent: *"];
  if (files.robotsMode === "block") {
    lines.push("Disallow: /");
  } else {
    const paths = [...new Set(splitLines(files.disallow).map(cleanPath).filter(Boolean))];
    if (paths.length === 0) lines.push("Allow: /");
    for (const p of paths) lines.push(`Disallow: ${p}`);
  }
  const sitemap = sitemapLocation(files, meta);
  if (files.includeSitemapLine && sitemap) lines.push("", `Sitemap: ${sitemap.replace(/\s/g, "%20")}`);
  return `${lines.join("\n")}\n`;
}

/** The absolute URLs that go into the sitemap. Lines that cannot be resolved are skipped. */
export function sitemapEntries({ files, meta }: Project): string[] {
  const origin = originOf(meta.canonical);
  const host = origin.replace(/^https?:\/\//i, "");
  const bare = (h: string) => h.replace(/^www\./i, "").toLowerCase();
  // "www.example.com/about" is the site's own address without its scheme, not a path.
  const ownHost = (l: string) => {
    const first = l.split(/[/?#]/)[0];
    return host && first.includes(".") && bare(first) === bare(host) ? `${origin}${l.slice(first.length)}` : l;
  };
  const lines = splitLines(files.sitemapUrls);
  const urls = lines.length ? lines.map((l) => resolveUrl(ownHost(l), origin)) : [meta.canonical.trim()];
  // Written the way a browser sends them (spaces and accents percent-encoded), so two spellings of one
  // address are listed once and the file stays valid.
  const normalised = urls.map((u) => {
    try {
      if (originOf(u) === "") return "";
      // A sitemap lists pages: a #fragment is not a page of its own.
      const url = new URL(u);
      url.hash = "";
      return url.href;
    } catch {
      return "";
    }
  });
  return [...new Set(normalised.filter(Boolean))];
}

export function renderSitemapXml(project: Project, today: string): string {
  const { files } = project;
  const urls = sitemapEntries(project);
  const body = urls
    .map((u) => {
      const parts = [`    <loc>${escapeXml(u)}</loc>`];
      if (files.lastmod) parts.push(`    <lastmod>${escapeXml(today)}</lastmod>`);
      if (files.changefreq) parts.push(`    <changefreq>${files.changefreq}</changefreq>`);
      return `  <url>\n${parts.join("\n")}\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}${body ? "\n" : ""}</urlset>\n`;
}

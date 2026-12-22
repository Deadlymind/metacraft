// robots.txt and sitemap.xml.
import { escapeXml } from "./escape";
import type { FilesState, MetaState, Project } from "./types";
import { originOf, parseUrl, plainUrl, resolveUrl, splitLines } from "./url";

/** One robots.txt path: a single line that starts with `/` or a wildcard, or "" when the line cannot be used. */
export function robotsPath(value: string): string {
  // "#" starts a comment in robots.txt ("Disallow: /#/admin" reads as "Disallow: /" and blocks the
  // whole site), so a line that has one is left out, and the form says so.
  const path = value.trim().replace(/^(dis)?allow\s*:\s*/i, "").replace(/^https?:\/\/[^/?#]*/i, "");
  if (!path || path.includes("#")) return "";
  // Crawlers compare with the encoded address, where a space is %20.
  const written = path.replace(/\s/g, "%20");
  return written.startsWith("/") || written.startsWith("*") ? written : `/${written}`;
}

/** Lines of the list that cannot be written into robots.txt. */
export const unusablePaths = (files: FilesState): string[] => splitLines(files.disallow).filter((line) => !robotsPath(line));

export function sitemapLocation(files: FilesState, meta: MetaState): string {
  const origin = originOf(meta.canonical);
  const custom = files.sitemapUrl.trim();
  if (custom) return resolveUrl(custom, origin);
  return origin ? `${origin}/sitemap.xml` : "";
}

export function renderRobotsTxt({ files, meta }: Project): string {
  const lines = ["User-agent: *"];
  if (files.robotsMode === "block") lines.push("Disallow: /");
  else {
    const paths = [...new Set(splitLines(files.disallow).map(robotsPath).filter(Boolean))];
    if (paths.length === 0) lines.push("Allow: /");
    for (const path of paths) lines.push(`Disallow: ${path}`);
  }
  const sitemap = sitemapLocation(files, meta);
  if (files.includeSitemapLine && sitemap) lines.push("", `Sitemap: ${sitemap.replace(/\s/g, "%20")}`);
  return `${lines.join("\n")}\n`;
}

const bare = (host: string) => host.replace(/^www\./i, "").toLowerCase();

export type SitemapEntry = { line: string; url: string; problem: "" | "unreadable" | "other-site" };

/** What becomes of each line of the page list. */
export function readSitemapLines({ files, meta }: Project): SitemapEntry[] {
  const origin = originOf(meta.canonical);
  const host = parseUrl(origin)?.host ?? "";
  const lines = splitLines(files.sitemapUrls);
  return (lines.length ? lines : [meta.canonical.trim()].filter(Boolean)).map((line) => {
    // "www.example.com/about" is the site's own address without its scheme, not a path.
    const first = line.split(/[/?#]/)[0];
    const own = host && first.includes(".") && bare(first) === bare(host) ? `${origin}${line.slice(first.length)}` : line;
    const url = plainUrl(resolveUrl(own, origin));
    const problem = !url ? "unreadable" : host && bare(parseUrl(url)?.host ?? "") !== bare(host) ? "other-site" : "";
    return { line, url, problem };
  });
}

/** The addresses that go into the sitemap, each once. Lines that cannot be read are left out. */
export const sitemapEntries = (project: Project): string[] => [...new Set(readSitemapLines(project).flatMap(({ url }) => (url ? [url] : [])))];

export function renderSitemapXml(project: Project, today: string): string {
  const { files } = project;
  const body = sitemapEntries(project)
    .map((url) => {
      const parts = [`    <loc>${escapeXml(url)}</loc>`];
      if (files.lastmod) parts.push(`    <lastmod>${escapeXml(today)}</lastmod>`);
      if (files.changefreq) parts.push(`    <changefreq>${files.changefreq}</changefreq>`);
      return `  <url>\n${parts.join("\n")}\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}${body ? "\n" : ""}</urlset>\n`;
}

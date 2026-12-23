import { describe, expect, it } from "vitest";
import { withFiles, withMeta } from "./edit";
import { readSitemapLines, renderRobotsTxt, renderSitemapXml, sitemapEntries, unusablePaths } from "./files";
import { buildPreset } from "./presets";
import type { FilesState, MetaState, Project } from "./types";

const page = (files: Partial<FilesState> = {}, meta: Partial<MetaState> = {}): Project => withMeta(withFiles(buildPreset("advice") as Project, { disallow: "", sitemapUrls: "", sitemapUrl: "", robotsMode: "allow", includeSitemapLine: true, lastmod: false, changefreq: "", ...files }), { canonical: "https://www.example.com/", ...meta });

describe("robots.txt", () => {
  it("writes every path the way crawlers compare it", () => {
    expect(renderRobotsTxt(page({ disallow: "/admin/\n my page/ \nhttps://www.example.com/cart\nDisallow: /tmp\n*.pdf$\n/admin/" }))).toBe(
      "User-agent: *\nDisallow: /admin/\nDisallow: /my%20page/\nDisallow: /cart\nDisallow: /tmp\nDisallow: *.pdf$\n\nSitemap: https://www.example.com/sitemap.xml\n",
    );
  });
  it("never lets a # shorten a rule to the whole site", () => {
    const project = page({ disallow: "/#/admin\n/ok" });
    expect(renderRobotsTxt(project)).not.toMatch(/^Disallow: \/$/m);
    expect(unusablePaths(project.files)).toEqual(["/#/admin"]);
  });
  it("allows or blocks everything when asked to", () => {
    expect(renderRobotsTxt(page({ includeSitemapLine: false }))).toBe("User-agent: *\nAllow: /\n");
    expect(renderRobotsTxt(page({ robotsMode: "block", disallow: "/a", includeSitemapLine: false }))).toBe("User-agent: *\nDisallow: /\n");
  });
  it("has no Sitemap line without an address to build it from", () => {
    expect(renderRobotsTxt(page({}, { canonical: "" }))).not.toContain("Sitemap");
    expect(renderRobotsTxt(page({ sitemapUrl: "/maps/all.xml" }))).toContain("Sitemap: https://www.example.com/maps/all.xml\n");
  });
});

describe("sitemap.xml", () => {
  const lines = "/about\nexample.com/shop\nhttps://www.example.com/a?b=1&c='2'\nmailto:x@example.com\nhttps://other.example/b\n/about#team";
  it("says what became of each line", () => {
    expect(readSitemapLines(page({ sitemapUrls: lines })).map(({ url, problem }) => [url, problem])).toEqual([
      ["https://www.example.com/about", ""],
      ["https://www.example.com/shop", ""],
      ["https://www.example.com/a?b=1&c=%272%27", ""],
      ["", "unreadable"],
      ["https://other.example/b", "other-site"],
      ["https://www.example.com/about", ""],
    ]);
  });
  it("lists every address once and escapes it", () => {
    expect(sitemapEntries(page({ sitemapUrls: lines }))).toHaveLength(4);
    const xml = renderSitemapXml(page({ sitemapUrls: lines }), "2026-12-22");
    expect(xml).toContain("<loc>https://www.example.com/a?b=1&amp;c=%272%27</loc>");
    expect(xml.match(/<url>/g)).toHaveLength(4);
    expect(xml).not.toContain("lastmod");
  });
  it("takes the page itself when there is no list, and today's date only on request", () => {
    expect(renderSitemapXml(page({ lastmod: true, changefreq: "weekly" }), "2026-12-22")).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://www.example.com/</loc>\n    <lastmod>2026-12-22</lastmod>\n    <changefreq>weekly</changefreq>\n  </url>\n</urlset>\n',
    );
    expect(renderSitemapXml(page({}, { canonical: "" }), "2026-12-22")).toContain("\n</urlset>\n");
  });
});

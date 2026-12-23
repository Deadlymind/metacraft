import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { classicPage, classicProjects, clearClassic, isUntouched } from "./classic";
import { buildPreset, presets } from "./presets";
import { coerceShelf, freeName, layIn, putBack, putIn, type SavedProject, takeOut } from "./shelf";
import { coerceProject, emptyProject } from "./types";

// What the classic design has really written, shortened. It knew no languages, events, recipes or rules for Bing.
const draft = JSON.stringify({
  meta: { title: "My soup", description: "Good soup.", canonical: "https://example.org/soup", siteName: "Pots", lang: "de", maxSnippet: "-1", maxImagePreview: "large", ogType: "article", ogImage: "https://example.org/s.jpg", ogImageWidth: "1200", ogImageHeight: "630", twitterCard: "summary", articleTags: "soup, leek", robotsIndex: false },
  schema: { inHead: true, website: { on: true, name: "Pots", url: "https://example.org/", searchUrl: "" }, faq: { on: true, items: [{ q: "Hot?", a: "Yes." }] }, breadcrumbs: { on: false, items: [] } },
  files: { robotsMode: "allow", disallow: "/admin/", sitemapUrls: "/\n/soup", lastmod: true, includeSitemapLine: true, changefreq: "", sitemapUrl: "" },
});
const projects = JSON.stringify([
  { id: "p2", name: "Soup page", savedAt: 1764900000000, data: JSON.parse(draft) },
  { id: "p1", name: "  ", savedAt: 1764800000000, data: { meta: { title: "Bread" } } },
  "broken",
]);

let kept: Map<string, string>;
beforeEach(() => {
  kept = new Map();
  vi.stubGlobal("localStorage", { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value), removeItem: (key: string) => kept.delete(key) });
});
afterEach(() => vi.unstubAllGlobals());

describe("what the classic design has saved", () => {
  it("is read with every field, and nothing of it is changed", () => {
    kept.set("metacraft:draft:v1", draft).set("metacraft:projects:v1", projects);
    const page = classicPage();
    expect(page?.meta).toMatchObject({ title: "My soup", siteName: "Pots", lang: "de", ogType: "article", twitterCard: "summary", articleTags: "soup, leek", robotsIndex: false, maxImagePreview: "large" });
    expect(page?.schema.faq.items).toMatchObject([{ q: "Hot?", a: "Yes." }]);
    expect(page?.files.sitemapUrls).toBe("/\n/soup");
    expect(classicProjects().map(({ id, name, savedAt, project }) => [id, name, savedAt, project.meta.title])).toEqual([
      ["p2", "Soup page", 1764900000000, "My soup"],
      ["p1", "Untitled", 1764800000000, "Bread"],
    ]);
    expect([kept.get("metacraft:draft:v1"), kept.get("metacraft:projects:v1")]).toEqual([draft, projects]);
  });
  it("is nothing while only an example or an empty form is open there", () => {
    const stored = (project: unknown) => kept.set("metacraft:draft:v1", JSON.stringify(project));
    for (const { id } of presets.filter((one) => one.id !== "advice")) {
      stored({ ...buildPreset(id), files: { ...buildPreset(id)?.files, lastmod: true }, languages: undefined });
      expect(classicPage()).toBeNull();
    }
    stored(emptyProject());
    expect(classicPage()).toBeNull();
    const edited = buildPreset("blog");
    if (edited) edited.meta.author = "Somebody else";
    stored(edited);
    expect(classicPage()?.meta.author).toBe("Somebody else");
  });
  it("does no harm when it is broken or closed", () => {
    kept.set("metacraft:draft:v1", "{not json").set("metacraft:projects:v1", '{"a":1}');
    expect([classicPage(), classicProjects()]).toEqual([null, []]);
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("closed");
      },
    });
    expect([classicPage(), classicProjects()]).toEqual([null, []]);
    clearClassic();
  });
  it("is deleted only on request", () => {
    kept.set("metacraft:draft:v1", draft).set("metacraft:projects:v1", projects).set("theme", "dark");
    clearClassic();
    expect([...kept.keys()]).toEqual(["theme"]);
  });
});

describe("the list of projects", () => {
  const from = (id: string, name: string, savedAt: number, title = name) => ({ id, name, savedAt, project: coerceProject({ meta: { title } }) });
  const names = (list: readonly SavedProject[]) => list.map(({ name, project }) => `${name}: ${project.meta.title}`);
  it("takes over a project once, and its newer version in the same place", () => {
    const one = layIn([], from("a", "Shop", 100, "First"));
    const two = layIn(one, from("a", "Shop", 200, "Second"));
    expect(names(two)).toEqual(["Shop: Second"]);
    expect(two[0].id).toBe(one[0].id);
  });
  it("never replaces what was changed here", () => {
    const one = layIn([], from("a", "Shop", 100, "First"));
    const mine = putIn(one, "Shop", coerceProject({ meta: { title: "Mine" } }), 150).list;
    expect(names(layIn(mine, from("a", "Shop", 200, "Second")))).toEqual(["Shop 2: Second", "Shop: Mine"]);
  });
  it("gives a name to everything only once", () => {
    const list = layIn(layIn([], from("a", "Shop", 1)), from("b", "shop", 2));
    expect(names(list)).toEqual(["shop 2: shop", "Shop: Shop"]);
    expect(freeName("New", list)).toBe("New");
  });
  it("hands back what is replaced or deleted, so that it can return", () => {
    const { list, entry, replaced } = putIn([], "Shop", emptyProject(), 5);
    expect(replaced).toBeNull();
    const next = putIn(list, " shop ", coerceProject({ meta: { title: "New" } }), 9);
    expect([next.list.length, next.entry.id, next.replaced?.savedAt]).toEqual([1, entry.id, 5]);
    expect(putBack(next.list, next.replaced as SavedProject)[0].project.meta.title).toBe("");
    expect(putBack(takeOut(next.list, entry.id), next.entry)).toEqual(next.list);
  });
  it("comes back from the store without what is broken", () => {
    const list = coerceShelf(putIn(layIn([], from("a", "Bread", 1)), "Shop", emptyProject(), 5).list);
    expect(list.map(({ name, classic }) => [name, classic?.savedAt])).toEqual([["Shop", undefined], ["Bread", 1]]);
    expect(coerceShelf(JSON.parse(JSON.stringify([...list, null, { name: "x" }, 7])))).toEqual(list);
    expect(coerceShelf("x")).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { flawedHead } from "@/lib/essay/sample";
import { readHead } from "@/lib/head/read";
import { audit, fixAll } from "./audit";
import { emptied, withCrumbs, withMeta, withQuestions, withSchema } from "./edit";
import { fromHead } from "./import";
import { leftovers } from "./leftovers";
import { renderHead } from "./outputs";
import { buildPreset, presets } from "./presets";
import { coerceProject, emptyProject, type Project } from "./types";

const example = (id: string) => buildPreset(id) as Project;
const mine = { title: "Our rye bread takes three days. Here is why." };

describe("what an example leaves behind", () => {
  it("is nothing as long as the example is untouched, or only a check has shortened it", () => {
    for (const { id } of presets) expect(leftovers(example(id))).toEqual([]);
    expect(leftovers(fromHead(readHead(flawedHead)).project)).toEqual([]);
    expect(leftovers(fixAll(example("advice")).project)).toEqual([]);
    expect(leftovers(withMeta(example("advice"), { robotsIndex: false, themeColor: "#ffffff" }))).toEqual([]);
    expect(leftovers(emptyProject())).toEqual([]);
  });
  it("is everything it says about somebody, once the title is another one", () => {
    expect(leftovers(withMeta(example("advice"), mine))).toEqual(["description", "canonical", "siteName", "author", "ogImage", "ogImageAlt", "articlePublished", "articleSection", "schema.article.datePublished"]);
    expect(leftovers(withMeta(example("product"), mine))).toEqual([
      ...["description", "canonical", "siteName", "ogTitle", "ogImage", "ogImageAlt", "twitterSite", "productPrice", "productBrand"],
      ...["name", "sku", "ratingValue", "reviewCount"].map((key) => `schema.product.${key}`),
      ...["0.name", "0.url", "1.name", "1.url", "2.name"].map((key) => `schema.breadcrumbs.${key}`),
    ]);
    expect(leftovers(withMeta(fromHead(readHead(flawedHead)).project, mine))).toContain("ogTitle");
  });
  it("is found in a page that was stored without a list of its example texts", () => {
    const old = JSON.parse(JSON.stringify(withMeta(example("blog"), mine))) as Project;
    delete old.exampleFields;
    expect(leftovers(coerceProject(old))).toContain("author");
  });
  it("is only what gets into the code", () => {
    const page = withMeta(example("product"), { ...mine, ogType: "article" });
    expect(leftovers(page)).not.toContain("productPrice");
    expect(leftovers(withSchema(page, "product", { on: false })).filter((path) => path.startsWith("schema.product"))).toEqual([]);
  });
  it("is not a page of one's own with the same date, the same price or a first step called Home", () => {
    const page = withMeta(emptyProject(), { ...mine, ogType: "article", articlePublished: "2026-12-01", articleSection: "Bread" });
    expect(leftovers(withCrumbs(page, { on: true, items: [{ name: "Home", url: "https://rye.example/" }] }))).toEqual([]);
  });
  it("is still a date when nothing but the date is left", () => {
    const page = withMeta(example("advice"), mine);
    const rest = emptied(page, leftovers(page).filter((path) => path !== "articlePublished"));
    expect(leftovers(rest)).toEqual(["articlePublished"]);
    // Typed by somebody, the same date is their own.
    expect(leftovers(withMeta(rest, { articlePublished: "2026-12-01" }))).toEqual([]);
  });
  it("goes with one press, and nothing else goes with it", () => {
    for (const { id, build } of presets) {
      const page = withMeta(example(id), mine);
      const after = emptied(page, leftovers(page));
      expect(leftovers(after)).toEqual([]);
      const { meta } = build();
      const head = renderHead(after);
      expect(head).toContain(mine.title);
      for (const word of ["example.com", meta.siteName, meta.author, meta.twitterSite].filter(Boolean)) expect(head).not.toContain(word);
      expect([after.meta.themeColor, after.meta.iconApple, after.meta.maxImagePreview]).toEqual([meta.themeColor, meta.iconApple, meta.maxImagePreview]);
    }
  });
  it("keeps the questions and steps that somebody has written", () => {
    const page = withMeta(example("landing"), mine);
    const [first] = page.schema.faq.items;
    const own = withQuestions(page, { items: [first, { q: "Do you deliver?", a: "On foot." }, { ...page.schema.faq.items[1], a: "Only on paper.", exampleA: false }] });
    expect(emptied(own, leftovers(own)).schema.faq.items.map(({ q, a }) => [q, a])).toEqual([["Do you deliver?", "On foot."], ["", "Only on paper."]]);
    expect(emptied(page, leftovers(page)).schema.faq.items).toEqual([{ q: "", a: "" }]);
    const shop = withMeta(example("product"), mine);
    const path = withCrumbs(shop, { items: [...shop.schema.breadcrumbs.items, { name: "Kettles", url: "https://leaf.example/kettles/" }] });
    expect(emptied(path, leftovers(path)).schema.breadcrumbs.items).toEqual([{ name: "Kettles", url: "https://leaf.example/kettles/" }]);
  });
  it("is named by the checks, one remark for each part of the form", () => {
    const page = withMeta(example("advice"), mine);
    const named = audit(page, { left: leftovers(page) }).filter(({ id }) => id.startsWith("example:"));
    expect(named.map(({ id, field, text }) => [id, field, text])).toEqual([
      ["example:page", "description", "Still from the example: “Sit down on the floor, look …”, “example.com/advice/apologise-to-a-…”, and 2 more."],
      ["example:social", "articlePublished", "Still from the example: “2026-12-01” and “Apologies”."],
      ["example:picture", "ogImage", "Still from the example: “example.com/images/offended-cat.png” and “A grey cat seen from behind …”."],
      ["example:data", "schema.article.datePublished", "Still from the example: “2026-12-01”."],
    ]);
    // What becomes of an example is for its owner to say, so "Fix all" leaves it.
    expect(fixAll(page, { left: leftovers(page) }).project.meta.author).toBe("Nell Quill");
  });
});

import { describe, expect, it } from "vitest";
import { buildPreset } from "@/lib/meta/presets";
import type { Project } from "@/lib/meta/types";
import { buildJsonLd, buildOne, duration, kinds } from "./build";
import { checkNode, familyOf, nodesOf, recommended } from "./check";

const blank = (): Project => {
  const project = buildPreset("advice") as Project;
  Object.assign(project.meta, { title: "Soup", description: "Good soup.", canonical: "https://www.example.com/soup/", ogTitle: "", ogDescription: "", ogImage: "https://www.example.com/soup.jpg" });
  return project;
};
const faults = (node: unknown) => checkNode(node).map(({ level, path }) => `${level} ${path}`);

describe("the data that is built", () => {
  it("is correct for everything the examples switch on", () => {
    for (const id of ["blog", "product", "landing", "portfolio", "advice"]) {
      const blocks = buildJsonLd(buildPreset(id) as Project);
      expect(blocks.length).toBeGreaterThan(0);
      for (const { data } of blocks) expect(checkNode(data).filter(({ level }) => level === "error")).toEqual([]);
    }
  });
  it("adds up the minutes of a recipe and writes numbers as numbers", () => {
    const project = blank();
    Object.assign(project.schema.recipe, { on: true, prepMinutes: "95", cookMinutes: "40", calories: "240", servings: "4", ingredients: "1 leek\n\n2 carrots ", steps: "Chop.\nBoil.", ratingValue: "4.5", reviewCount: "12" });
    expect(buildOne(project, "recipe")?.data).toMatchObject({
      name: "Soup",
      image: ["https://www.example.com/soup.jpg"],
      prepTime: "PT1H35M",
      cookTime: "PT40M",
      totalTime: "PT2H15M",
      nutrition: { calories: "240 calories" },
      recipeIngredient: ["1 leek", "2 carrots"],
      recipeInstructions: [{ "@type": "HowToStep", text: "Chop." }, { "@type": "HowToStep", text: "Boil." }],
      aggregateRating: { ratingValue: 4.5, reviewCount: 12 },
    });
  });
  it("writes times as ISO 8601", () => {
    expect(["95", "60", "5", "0", "PT5M", ""].map(duration)).toEqual(["PT1H35M", "PT1H", "PT5M", "", "PT5M", ""]);
  });
  it("leaves out what is empty, and the whole block when nothing is left", () => {
    const project = blank();
    for (const kind of kinds) if (kind !== "faq" && kind !== "breadcrumbs") Object.assign(project.schema[kind], { on: true });
    project.schema.faq = { on: true, items: [{ q: "Only a question", a: "" }] };
    expect(buildOne(project, "faq")).toBeNull();
    expect(JSON.stringify(buildJsonLd(project))).not.toMatch(/""|\[\]|\{\}|null/);
  });
});

describe("the check", () => {
  it("counts subtypes as their parents", () => {
    expect(["MusicEvent", "https://schema.org/Recipe", "Bakery", "OnlineStore", "NewsArticle", "Movie"].map((type) => familyOf({ "@type": type }))).toEqual(["event", "recipe", "localbusiness", "organization", "article", null]);
    expect(familyOf({ "@type": ["Thing", "Product"] })).toBe("product");
  });
  it("opens lists and graphs", () => {
    expect(nodesOf([{ "@graph": [{ "@type": "A" }, { "@type": "B" }] }, { "@type": "C" }, 5]).map((node) => node["@type"])).toEqual(["A", "B", "C"]);
  });
  it("asks an event for a name, a time and a place", () => {
    expect(faults({ "@type": "MusicEvent", name: "x" })).toEqual(["error startDate", "error location.address"]);
    expect(faults({ "@type": "Event", name: "x", startDate: "14.3.2027", location: { address: "1 Road" } })).toEqual(["error startDate"]);
    expect(faults({ "@type": "Event", name: "x", startDate: "2027-03-14T20:00", endDate: "2027-03-14T19:00", location: { address: "1 Road" } })).toEqual(["error endDate"]);
    expect(faults({ "@type": "Event", name: "x", startDate: "2027-03-14T20:00", endDate: "2027-03-14", location: { address: "1 Road" } })).toEqual([]);
  });
  it("wants a product to have an offer, a review or a rating, and any one of them is enough", () => {
    expect(faults({ "@type": "Product", name: "x" })).toEqual(["error offers"]);
    expect(faults({ "@type": "Product", name: "x", review: { author: "y" } })).toEqual([]);
    expect(faults({ "@type": "Product", name: "x", offers: { price: "49,00", priceCurrency: "€" } })).toEqual(["error offers.price", "error offers.priceCurrency"]);
    expect(faults({ "@type": "Product", name: "x", offers: { priceSpecification: { price: 49, priceCurrency: "EUR" }, availability: "https://schema.org/InStock" } })).toEqual([]);
    expect(faults({ "@type": "Product", name: "x", offers: { "@type": "AggregateOffer", lowPrice: "10", priceCurrency: "EUR" } })).toEqual([]);
  });
  it("does not call a price without a currency impossible, because Google shows it all the same", () => {
    expect(faults({ "@type": "Product", name: "x", offers: { price: 49 } })).toEqual(["warn offers.priceCurrency"]);
  });
  it("reads ratings as Google does: numbers, parts and percent", () => {
    const rated = (rating: object) => faults({ "@type": "Recipe", name: "x", image: "https://a.example/b.jpg", aggregateRating: { reviewCount: 3, ...rating } });
    expect(rated({ ratingValue: 4.4 })).toEqual([]);
    expect(rated({ ratingValue: "88%" })).toEqual([]);
    expect(rated({ ratingValue: "6 / 10" })).toEqual([]);
    expect(rated({ ratingValue: 8, bestRating: 10 })).toEqual([]);
    expect(rated({ ratingValue: 8 })).toEqual(["error aggregateRating.ratingValue"]);
    expect(rated({ ratingValue: "4,4" })).toEqual(["error aggregateRating.ratingValue"]);
    expect(rated({ ratingValue: 4, reviewCount: undefined })).toEqual(["error aggregateRating.reviewCount"]);
  });
  it("takes every length of time that ISO 8601 has", () => {
    const timed = (prepTime: string) => faults({ "@type": "Recipe", name: "x", image: "https://a.example/b.jpg", prepTime, cookTime: "PT5M" });
    for (const good of ["PT1H30M", "PT90M", "P1DT2H", "PT0.5H", "P2W"]) expect(timed(good)).toEqual([]);
    for (const bad of ["90 min", "PT", "P", "1:30"]) expect(timed(bad)).toEqual(["error prepTime"]);
  });
  it("wants two steps in a breadcrumb trail, and an address for all but the last", () => {
    const trail = (...steps: object[]) => faults({ "@type": "BreadcrumbList", itemListElement: steps.map((step, index) => ({ position: index + 1, ...step })) });
    expect(trail({ name: "Home", item: "https://a.example/" }, { name: "Soup" })).toEqual([]);
    expect(trail({ item: { "@id": "https://a.example/", name: "Home" } }, { name: "Soup" })).toEqual([]);
    expect(trail({ name: "Home", item: "https://a.example/" })).toEqual(["error itemListElement"]);
    expect(trail({ name: "Home" }, { name: "Soup" })).toEqual(["error itemListElement.0.item"]);
    expect(trail({ name: "Home", item: "https://a.example/" }, { name: "Soup", position: undefined })).toEqual(["error itemListElement.1.position"]);
  });
  it("asks nothing of an article, but says what would be good to have", () => {
    expect(faults({ "@type": "BlogPosting" })).toEqual([]);
    expect(recommended({ "@type": "BlogPosting", headline: "x", author: { name: "y", sameAs: "https://a.example/" } })).toEqual(["image", "datePublished", "dateModified"]);
    expect(faults({ "@type": "Article", datePublished: "2026-03", dateModified: "20260314T1930Z" })).toEqual([]);
    expect(faults({ "@type": "Article", datePublished: "March 2026" })).toEqual(["warn datePublished"]);
  });
});

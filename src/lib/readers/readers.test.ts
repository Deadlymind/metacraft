import { describe, expect, it } from "vitest";
import { room } from "@/lib/meta/lengths";
import { buildPreset, presets } from "@/lib/meta/presets";
import type { MetaState, Project } from "@/lib/meta/types";
import { widthOf } from "@/lib/text/measure";
import { readingOf, remarks, sizes, spoken } from "./model";
import { bound, lanes, loose } from "./threads";

const page = (meta: Partial<MetaState> = {}): Project => {
  const project = buildPreset("advice") as Project;
  Object.assign(project.meta, meta);
  return project;
};

describe("what each reader sees", () => {
  it("fits into the drawing it is shown in", () => {
    for (const { id } of presets) {
      const { search, phone, chat, feed, tab } = readingOf(buildPreset(id) as Project, "en");
      expect(widthOf(search.title.lines[0], sizes.search.title)).toBeLessThanOrEqual(room.title);
      for (const line of search.description.lines) expect(widthOf(line, sizes.search.text)).toBeLessThanOrEqual(sizes.search.wide);
      for (const line of [...phone.title.lines]) expect(widthOf(line, sizes.phone.title)).toBeLessThanOrEqual(sizes.phone.wide);
      const [chatRoom, feedRoom] = chat.large ? [sizes.chat.wide, sizes.feed.wide] : [sizes.chat.small, sizes.feed.small];
      for (const line of chat.title.lines) expect(widthOf(line, sizes.chat.title, "bold")).toBeLessThanOrEqual(chatRoom);
      for (const line of feed.title.lines) expect(widthOf(line, sizes.feed.title, "bold")).toBeLessThanOrEqual(feedRoom);
      expect(widthOf(tab.title.lines[0], sizes.tab.title)).toBeLessThanOrEqual(sizes.tab.wide);
    }
  });
  it("takes the words for link cards where there are any", () => {
    const own = readingOf(page({ ogTitle: "Sorry, cat" }), "en");
    expect([own.chat.title.lines, own.feed.title.lines, own.search.title.lines[0].slice(0, 6)]).toEqual([["Sorry, cat"], ["Sorry, cat"], "How to"]);
    expect(readingOf(page({ ogTitle: "" }), "en").chat.title.lines[0].slice(0, 6)).toBe("How to");
  });
  it("shows stars, a price and a date only while the data behind them is sound", () => {
    const product = buildPreset("product") as Project;
    const before = readingOf(product, "en").search.extra;
    expect(before.facts.length).toBeGreaterThan(0);
    product.schema.product.price = "49,00";
    expect(readingOf(product, "en").search.extra).toEqual({ stars: null, facts: [] });
    const event = page();
    Object.assign(event.schema.event, { on: true, name: "Ball", startDate: "2027-01-01T19:30", placeName: "Town hall", street: "1 Road", city: "Leeds" });
    event.schema.product.on = event.schema.recipe.on = false;
    // The hour as it was written, on every device.
    expect(readingOf(event, "en-GB").search.extra.facts).toEqual(["1 Jan 2027, 19:30", "Town hall"]);
  });
  it("puts the names of the breadcrumb trail in place of the address", () => {
    const project = page({ canonical: "https://www.example.com/a/b/" });
    project.schema.breadcrumbs = { on: false, items: [] };
    expect(readingOf(project, "en").search.trail).toEqual(["example.com", "a", "b"]);
    project.schema.breadcrumbs = { on: true, items: [{ name: "Cats", url: "https://www.example.com/cats/" }, { name: "Sorry", url: "" }] };
    expect(readingOf(project, "en").search.trail).toEqual(["example.com", "Cats"]);
  });
  it("says something true about an empty page", () => {
    const empty = readingOf(page({ title: "", ogTitle: "", description: "", ogDescription: "", ogImage: "", ogImageAlt: "", canonical: "", siteName: "" }), "en");
    const all = remarks(empty);
    for (const id of ["search", "phone", "chat", "feed", "tab"] as const) expect(all[id]).toMatch(/^Without a title, the /);
    expect(all.voice).toContain("no picture");
    expect(spoken(empty)).toEqual({ title: "Untitled", picture: "" });
    expect(remarks(readingOf(page({ robotsIndex: false }), "en")).search).toContain("would not appear");
  });
  it("names the words that are lost", () => {
    const { search, phone } = remarks(readingOf(page({ title: "How to Apologise to a Cat You Have Just Stepped On | Small Regrets" }), "en"));
    expect(search).toContain("“Regrets”");
    expect(phone).toContain("On a phone the title has two lines, so it fits. On a computer “Regrets”");
    const long = remarks(readingOf(page({ title: "How to Apologise to a Cat You Have Just Stepped On, and What to Do When It Does Not Accept" }), "en"));
    expect(long.phone).toMatch(/Two lines for the title are not enough\. Lost: “.*Accept”/);
  });
});

describe("the threads", () => {
  const ends = (path: string) => {
    const numbers = path.match(/-?[\d.]+/g)?.map(Number) ?? [];
    return [numbers[0], numbers[1]];
  };
  it("start and end where they should, whichever way they run", () => {
    for (const [from, to, lane] of [[{ x: 0, y: 0 }, { x: 100, y: 80 }, 50], [{ x: 100, y: 80 }, { x: 0, y: 0 }, 40], [{ x: 0, y: 5 }, { x: 100, y: 9 }, 50]] as const) {
      const path = bound(from, to, lane);
      expect(ends(path)).toEqual([from.x, from.y]);
      expect(path.endsWith(`H${to.x}`)).toBe(true);
      expect(path).not.toContain("NaN");
      expect(loose(from, to, lane)).toBe(`M${from.x} ${from.y}C${lane} ${from.y} ${lane} ${to.y} ${to.x} ${to.y}`);
    }
  });
  it("turn with corners that never go past the end", () => {
    // Four pixels apart there is only room for corners of two.
    expect(bound({ x: 0, y: 0 }, { x: 100, y: 4 }, 50)).toBe("M0 0H48Q50 0 50 2V2Q50 4 52 4H100");
  });
  it("lie side by side between two edges", () => {
    expect(lanes(3, 0, 100, 10)).toEqual([40, 50, 60]);
    expect(lanes(3, 100, 0, 10)).toEqual([60, 50, 40]);
    const narrow = lanes(5, 0, 24);
    expect(narrow.every((x, index) => x > 0 && x < 24 && (!index || x > narrow[index - 1]))).toBe(true);
  });
});

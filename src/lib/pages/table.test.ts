import { describe, expect, it } from "vitest";
import { readTable } from "@/lib/files/csv";
import { readHead, links, meta, titles } from "@/lib/head/read";
import { buildPreset } from "@/lib/meta/presets";
import type { Project } from "@/lib/meta/types";
import { checkPages, columns, mostPages, pageFiles, pagesCsv, pagesJson, readSheet, rowsFrom, samplePages } from "./table";

const base = buildPreset("advice") as Project;
base.meta.canonical = "https://umbrellas.example.com/";
const sample = rowsFrom(readSheet(samplePages)).rows;

describe("reading a table", () => {
  it("finds the columns by their names, also in other languages and with other separators", () => {
    const { map, rows } = readSheet("Adresse;Titel;Beschreibung;Bild\n/a/;Suppe;Gute Suppe;/s.jpg");
    expect(columns.map(({ id }) => map[id])).toEqual([1, 2, 0, 3, -1]);
    expect(rows).toEqual([["/a/", "Suppe", "Gute Suppe", "/s.jpg"]]);
  });
  it("finds them by their content when they have no names", () => {
    const { map } = readSheet("https://a.example/x\tShort one here\tA much longer text about this page that goes on\nhttps://a.example/y\tTwo words\tAnother longer text about that page");
    expect([map.url, map.title, map.description]).toEqual([0, 1, 2]);
  });
  it("keeps commas, quotation marks and line breaks inside a cell", () => {
    const { rows } = readTable('Title,Description\n"Soup, hot","She said ""yes""\nand ate it"');
    expect(rows).toEqual([["Soup, hot", 'She said "yes"\nand ate it']]);
    expect(rowsFrom(readSheet('Title,Description\n"Soup, hot","two\nlines"')).rows[0].description).toBe("two lines");
  });
  it("skips empty lines and stops at the limit", () => {
    expect(rowsFrom(readSheet("Title,URL\n,\nA,/a\n")).rows).toHaveLength(1);
    expect(rowsFrom(readSheet(`Title,URL\n${"A,/a\n".repeat(mostPages + 5)}`)).rows).toHaveLength(mostPages);
  });
});

describe("checking many pages", () => {
  const report = checkPages(sample, base).map(({ findings }) => findings.map(({ column, level }) => `${level} ${column}`));
  it("finds the mistakes of the sample", () => {
    expect(report).toEqual([[], ["warn title"], ["error title", "warn description"], ["error title", "warn description"], [], ["error title"]]);
  });
  it("says the same as the form about pictures that are drawings and addresses that nobody else can reach", () => {
    const rows = rowsFrom(readSheet("Title,URL,Image\nA,/a/,/a.svg\nB,http://localhost:3000/b/,/b.png\nC,/c/,/c.png?from=x.svg")).rows;
    expect(checkPages(rows, base).map(({ findings }) => findings.filter(({ column }) => column !== "description").map(({ column, level }) => `${level} ${column}`))).toEqual([["warn image"], ["error url"], []]);
  });
  it("names another page with the same title, calls nothing the same that is missing, and looks again after a change", () => {
    const row = (id: number, title: string) => ({ id, title, description: "", url: "", image: "", alt: "" });
    const rows = [row(1, "Tea"), row(2, ""), row(3, ""), row(4, " tea "), row(5, "TEA")];
    const titles = (list: typeof rows) => checkPages(list, base).map(({ findings }) => findings.filter(({ column }) => column === "title").map(({ text }) => text).join(" "));
    expect(titles(rows)).toEqual(["The same title as page 4.", "The title is missing.", "The title is missing.", "The same title as page 1.", "The same title as page 1."]);
    const after = rows.map((one) => (one.id === 1 ? { ...one, title: "Coffee and more of it" } : one));
    expect(titles(after)).toEqual(["", "The title is missing.", "The title is missing.", "The same title as page 5.", "The same title as page 4."]);
    expect(checkPages(after, base)[0].title).toBeGreaterThan(checkPages(rows, base)[0].title);
    expect(checkPages(after, base)[3].title).toBe(checkPages(rows, base)[3].title);
  });
  it("sees the same address in two spellings", () => {
    const rows = rowsFrom(readSheet("Title,URL\nA,/caf%C3%A9/\nB,https://umbrellas.example.com/café/#top\nC,/tea/")).rows;
    expect(checkPages(rows, base).map(({ findings }) => findings.some(({ column }) => column === "url"))).toEqual([true, true, false]);
  });
});

describe("the files", () => {
  const files = pageFiles(sample, base, "html", "2026-12-22");
  it("are named after the addresses", () => {
    expect(files.map(({ name }) => name)).toEqual(["home.html", "visit.html", "lost.html", "lost-2.html", "stories-vienna.html", "shop.html", "sitemap.xml"]);
  });
  it("hold the tags of their page and nothing of another one", () => {
    files.slice(0, 6).forEach(({ text }, index) => {
      const head = readHead(text);
      expect(titles(head)[0]?.value ?? "").toBe(sample[index].title);
      expect(links(head, "canonical")[0].value).toBe(sample[index].url);
      expect(meta(head, "og:title")).toBe(sample[index].title);
    });
    // The size in the form belongs to another picture.
    expect(files[1].text).not.toContain("og:image:width");
    expect(files[4].text).toContain('content="https://umbrellas.example.com/img/vienna.jpg"');
  });
  it("list every address in the sitemap", () => {
    expect(files[6].text.match(/<loc>/g)).toHaveLength(6);
  });
  it("say the same as JSON", () => {
    const list = JSON.parse(pagesJson(sample, base)) as { url: string; title: string; head: string }[];
    expect(list.map(({ url }) => url)).toEqual(sample.map(({ url }) => url));
    expect(list[4].head).toBe(files[4].text);
  });
  it("go back into a table without a loss, and never as a formula", () => {
    const rows = [...sample, { id: 99, title: '=HYPERLINK("x")', description: 'a, "b"; c', url: "/x", image: "", alt: "" }];
    const csv = pagesCsv(rows);
    const again = rowsFrom(readSheet(csv)).rows;
    expect(again.slice(0, 6).map(({ title, description, url }) => [title, description, url])).toEqual(sample.map(({ title, description, url }) => [title, description, url]));
    expect(again[6].title).toBe('\'=HYPERLINK("x")');
    expect(again[6].description).toBe('a, "b"; c');
  });
});

import { describe, expect, it } from "vitest";
import { readSheet, rowsFrom } from "@/lib/pages/table";
import { firstList, leftOf, type PageList, siteFor, withoutLeft } from "./pages";

const rows = (table: string) => rowsFrom(readSheet(table)).rows;
const own = rows("Title\tAddress\nKettles\t/kettles/\nLids\t/lids/");

describe("the site of a list", () => {
  it("is the visitor's own as soon as the pages are", () => {
    expect(siteFor(firstList.site, own, "de")).toEqual({ address: "", name: "", lang: "de" });
    expect(siteFor(firstList.site, rows("Title\tAddress\nKettles\tkettles\nLids\thttps://leaf.example/lids/"), "en")).toEqual({ address: "https://leaf.example", name: "", lang: "en" });
  });
  it("keeps what somebody has written there", () => {
    const site = { address: "https://leaf.example", name: "Leaf & Kettle", lang: "en-GB" };
    expect(siteFor(site, own, "de")).toEqual(site);
    expect(siteFor({ ...firstList.site, name: "Leaf & Kettle", lang: "en-GB" }, own, "de")).toEqual({ address: "", name: "Leaf & Kettle", lang: "de" });
    expect(siteFor({ ...firstList.site, address: "https://leaf.example" }, own, "de")).toEqual({ address: "https://leaf.example", name: "", lang: "de" });
  });
  it("is named when it is the last thing of the example that is left", () => {
    expect(leftOf(firstList)).toEqual([]);
    const list: PageList = { ...firstList, rows: [...firstList.rows, ...own] };
    expect(leftOf(list)).toEqual([]);
    const alone = { ...list, rows: own };
    expect(leftOf(alone)).toEqual(["https://umbrellas.example.com", "Museum of Lost Umbrellas"]);
    expect(leftOf({ ...alone, site: { ...firstList.site, name: "Leaf & Kettle" } })).toEqual(["https://umbrellas.example.com"]);
    expect(withoutLeft(alone).site).toEqual({ address: "", name: "", lang: "en" });
    expect(leftOf(withoutLeft(alone))).toEqual([]);
  });
});

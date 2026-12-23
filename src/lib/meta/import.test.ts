import { describe, expect, it } from "vitest";
import { readHead } from "@/lib/head/read";
import { compareHeads } from "./compare";
import { fromHead, hasTags, minutesOf, robotsRules } from "./import";

const read = (html: string) => fromHead(readHead(html));

describe("reading a head into the form", () => {
  it("fills every field it knows", () => {
    const { project, notes } = read(`<html lang="de-AT"><head>
      <title>Suppe</title><meta name="description" content="Gute Suppe.">
      <meta property="og:title" content="Suppe"><meta property="og:description" content="Kommt essen">
      <meta property="og:image" content="https://a.example/s.jpg"><meta property="og:image:alt" content="Ein Teller">
      <link rel="canonical" href="https://a.example/suppe/"><meta name="twitter:card" content="summary">
      <link rel="icon" href="/i.svg"><link rel="icon" href="/i.png" sizes="96x96"><link rel="alternate" hreflang="en" href="https://a.example/soup/"><link rel="alternate" hreflang="de-AT" href="https://a.example/suppe/">
    </head>`);
    // The same words twice are one field; other words get their own.
    expect([project.meta.title, project.meta.ogTitle, project.meta.ogDescription]).toEqual(["Suppe", "", "Kommt essen"]);
    expect([project.meta.lang, project.meta.twitterCard, project.meta.iconSvg, project.meta.iconIco]).toEqual(["de-AT", "summary", "/i.svg", "/i.png"]);
    expect(project.languages.items).toEqual([{ lang: "en", url: "https://a.example/soup/" }]);
    expect(notes).toEqual([]);
  });
  it("names what has no place in the form instead of dropping it", () => {
    const { notes } = read('<meta name="keywords" content="a"><meta property="fb:app_id" content="1"><meta property="og:image:type" content="image/png"><meta name="robots" content="index"><meta name="googlebot" content="nosnippet"><link rel="amphtml" href="/amp">');
    expect(notes).toHaveLength(1);
    for (const name of ["keywords", "fb:app_id", "og:image:type", "googlebot", 'rel="amphtml"']) expect(notes[0]).toContain(name);
  });
  it("reads the rules of all robots tags together, also a date with a comma", () => {
    const { project } = read('<meta name="robots" content="noindex, unavailable_after: Friday, 01-Jan-2027 00:00:00 GMT, max-snippet:20"><meta name="robots" content="nofollow">');
    expect([project.meta.robotsIndex, project.meta.robotsFollow, project.meta.unavailableAfter, project.meta.maxSnippet]).toEqual([false, false, "Friday, 01-Jan-2027 00:00:00 GMT", "20"]);
    expect(robotsRules(["none", "max-snippet:-1 , noarchive"])).toEqual(["none", "max-snippet:-1", "noarchive"]);
    expect(read('<meta name="robots" content="none">').project.meta.robotsFollow).toBe(false);
  });
  it("reads structured data of subtypes, graphs and other spellings", () => {
    const { project, notes } = read(`<script type="application/ld+json">{"@graph":[
      {"@type":"MusicEvent","name":"Ball","startDate":"2027-01-01","location":{"name":"Hall","address":"1 Road, Leeds"},"offers":[{"price":12,"priceCurrency":"GBP","availability":"https://schema.org/SoldOut"}]},
      {"@type":"Recipe","name":"Soup","totalTime":"PT1H10M","recipeInstructions":[{"@type":"HowToSection","itemListElement":[{"@type":"HowToStep","text":"Chop."}]},"Boil."],"nutrition":{"calories":"240 calories"}},
      {"@type":"Movie","name":"x"}]}</script><script type="application/ld+json">{"a":1,}</script>`);
    expect(project.schema.event).toMatchObject({ on: true, name: "Ball", placeName: "Hall", street: "1 Road, Leeds", price: "12", currency: "GBP", availability: "SoldOut" });
    expect(project.schema.recipe).toMatchObject({ on: true, cookMinutes: "70", calories: "240", steps: "Chop.\nBoil." });
    expect(notes).toHaveLength(3);
    expect(notes.join(" ")).toContain("Movie");
  });
  it("turns times into minutes", () => {
    expect(["PT1H30M", "PT90M", "P1DT1H", "PT45S", "P", "90"].map(minutesOf)).toEqual(["90", "90", "1500", "0", "", ""]);
  });
  it("knows whether there is anything to read", () => {
    expect([hasTags(readHead("<title>a</title>")), hasTags(readHead("just words")), hasTags(readHead("<p>a</p>"))]).toEqual([true, false, false]);
  });
});

describe("comparing two heads", () => {
  it("tells what is new, gone, other and the same", () => {
    const before = '<html lang="en"><title>A</title><meta name="description" content="B"><meta name="keywords" content="C"><meta property="article:tag" content="1"><meta property="article:tag" content="2">';
    const after = '<html lang="en"><title>A2</title><meta name="Description" content="  B "><link rel="canonical" href="https://a.example/"><meta property="article:tag" content="1">';
    expect(compareHeads(before, after).map(({ name, state, before: was, after: now }) => [name, state, was, now])).toEqual([
      ["<title>", "changed", "A", "A2"],
      ["keywords", "removed", "C", ""],
      ["article:tag", "removed", "2", ""],
      ['rel="canonical"', "added", "", "https://a.example/"],
      ['<html lang="…">', "same", "en", "en"],
      ["Description", "same", "B", "B"],
      ["article:tag", "same", "1", "1"],
    ]);
  });
});

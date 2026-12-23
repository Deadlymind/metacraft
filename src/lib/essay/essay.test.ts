import { describe, expect, it } from "vitest";
import { renderHead } from "@/lib/meta/outputs";
import { buildPreset, presets } from "@/lib/meta/presets";
import type { Project } from "@/lib/meta/types";
import { isPrivateAddress } from "@/lib/meta/url";
import { gradeEssay, weights } from "./grade";
import { flawedHead } from "./sample";
import { sheetOf, toCorrect } from "./sheet";

const good = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>How to Apologise to a Cat You Have Stepped On</title>
  <meta name="description" content="Sit down, look away and blink slowly. What a cat makes of it, and why the treat comes last and not first.">
  <link rel="canonical" href="https://example.com/cats/">
  <link rel="icon" href="/favicon.ico">
  <meta property="og:type" content="article">
  <meta property="og:title" content="How to apologise to a cat">
  <meta property="og:description" content="Sit down, look away and blink slowly.">
  <meta property="og:url" content="https://example.com/cats/">
  <meta property="og:site_name" content="Small Regrets">
  <meta property="og:image" content="https://example.com/cat.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="A grey cat looks away">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"Article","headline":"How to apologise to a cat"}</script>
</head>
<body><h1>Hello</h1></body>
</html>`;
const remarks = (html: string) => gradeEssay(html).marks.filter(({ tone }) => tone !== "good").map(({ id, tone, line }) => `${line} ${tone} ${id.replace(/-\d+(-\d+)?$/, "")}`);
const swap = (from: string, to: string) => {
  expect(good.split(from)).toHaveLength(2);
  return good.replace(from, () => to);
};

describe("marking a head", () => {
  it("gives a hundred points in all, and all of them to a head without mistakes", () => {
    expect(Object.values(weights).reduce((sum, one) => sum + one, 0)).toBe(100);
    const essay = gradeEssay(good);
    expect([essay.score, essay.gaps, remarks(good)]).toEqual([100, [], []]);
  });
  it("finds the mistakes of the sample in their lines", () => {
    const essay = gradeEssay(flawedHead);
    expect(remarks(flawedHead)).toEqual(["2 wrong lang", "5 doubt title", "7 doubt keywords", "8 wrong indexable", "9 wrong canonical", "11 wrong ogImage", "12 wrong head", "13 wrong twice-description", "19 wrong data"]);
    expect(essay.gaps.map(({ id }) => id)).toEqual(["viewport", "ogDescription", "ogImageSize", "ogImageAlt", "ogUrl", "ogType", "siteName", "card", "icon"]);
    // Counted by hand: 100, less 65 for what is listed above.
    expect(essay.score).toBe(35);
  });
  it("names every point that is missing at one of its remarks", () => {
    const costs = (html: string) => {
      const { marks, gaps, score } = gradeEssay(html);
      const named = [...marks, ...gaps].filter(({ lost }) => lost).map(({ id, lost }) => `${id.replace(/-\d+$/, "")} ${lost}`);
      expect([...marks, ...gaps].reduce((sum, { lost }) => sum + lost, 0)).toBe(100 - score);
      return named;
    };
    expect(costs(flawedHead)).toEqual(["lang 3", "title 3", "indexable 6", "canonical 5", "ogImage 8", "head 8", "twice-description 3", "data 5", "viewport 5", "ogDescription 3", "ogImageSize 1", "ogImageAlt 3", "ogUrl 3", "ogType 2", "siteName 1", "card 3", "icon 3"]);
    // A page without a title loses the points for its length as well, and one without a picture those for size and words.
    expect(costs(good.replace(/<title>.*<\/title>/, ""))).toEqual(["title 14"]);
    expect(costs(good.replace(/ {2}<meta name="description".*\n/, ""))).toEqual(["description 11"]);
    expect(costs(good.replace(/ {2}<meta property="og:image.*\n/g, ""))).toEqual(["ogImage 14"]);
    expect(costs(swap('content="Small Regrets"', "content=“Small Regrets”"))).toEqual(["curly 3"]);
    expect(costs(good.replace("</head>", '<title>Two</title><title>Three</title><meta name="description" content="Two"><meta property="og:type" content="website"></head>'))).toEqual(["twice-<title> 3", "twice-description 3"]);
    for (const html of ["", "hello there", "<title></title>", "<html><meta charset=latin1><img>", "</head><body><link rel=canonical href=/a><title>Late</title>", '<script type="application/ld+json">{"@type":"Event",}</script>']) costs(html);
  });
  it("says nothing and small only when that is true", () => {
    const said = (html: string) => gradeEssay(html, "2026-12-23").verdict;
    expect(said(good)).toBe("Nothing to correct.");
    // A remark that costs nothing is a remark all the same.
    expect(said(swap("</head>", '<meta name="keywords" content="cat"></head>'))).toBe("Very good. Only small things are left.");
    expect(said(swap('charset="utf-8"', 'charset="iso-8859-1"'))).toBe("Very good. Only small things are left.");
    expect(said(good.replace(/ {2}<script.*\n/, ""))).toBe("Very good. Only small things are left.");
    // 94, 95 and 95 points, but the page or its address does not arrive, or a phone shows it tiny.
    expect(said(swap('<link rel="icon"', '<meta name="robots" content="noindex"><link rel="icon"'))).toBe("Good, with gaps.");
    expect(said(swap('<link rel="canonical" href="https://example.com/cats/"', '<link rel="canonical" href="http://localhost:3000/cats/"'))).toBe("Good, with gaps.");
    expect(said(good.replace(/ {2}<meta name="viewport".*\n/, ""))).toBe("Good, with gaps.");
    expect(said(flawedHead)).toBe("See me after class.");
  });
  it("puts a check mark at an address only when no other one contradicts it", () => {
    const counts = (more: string) => gradeEssay(swap("</head>", `${more}</head>`)).marks.some(({ id, tone }) => id === "canonical" && tone === "good");
    expect([counts(""), counts('<link rel="canonical" href="https://example.com/cats/">'), counts('<link rel="canonical" href="https://example.com/dogs/">')]).toEqual([true, true, false]);
  });
  it("marks exactly the words that get lost", () => {
    const lost = gradeEssay(swap("How to Apologise to a Cat You Have Stepped On<", "How to Apologise to a Cat You Have Just Stepped On &amp; Other Small Regrets<")).marks.find(({ id }) => id === "title");
    expect(lost?.tone).toBe("doubt");
    const html = swap("How to Apologise to a Cat You Have Stepped On<", "How to Apologise to a Cat You Have Just Stepped On &amp; Other Small Regrets<");
    expect(html.slice(lost?.from, lost?.to)).toBe("Small Regrets");
  });
  it("gives the heads that MetaCraft writes full marks but for what their pages leave out", () => {
    for (const { id } of presets) {
      const project = buildPreset(id) as Project;
      const essay = gradeEssay(`<html lang="${project.meta.lang}">\n${renderHead(project)}`);
      expect(essay.marks.filter(({ tone }) => tone === "wrong")).toEqual([]);
      expect(essay.score).toBeGreaterThanOrEqual(90);
    }
  });
});

describe("what is allowed is not marked", () => {
  it.each([
    ["two robots tags, whose rules add up", "<link rel=\"icon\"", '<meta name="robots" content="max-snippet:50"><meta name="robots" content="noimageindex"><link rel="icon"'],
    ["a description that starts with a quotation", 'content="Sit down, look away and blink slowly. What', 'content="“Sit down”, look away and blink slowly. What'],
    ["structured data in the body", "<h1>Hello</h1>", '<h1>Hello</h1><script type="application/ld+json">{"@type":"Article"}</script>'],
    ["an old way to name the letters", '<meta charset="utf-8">', '<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">'],
    ["a language in capitals or with an extension", 'lang="en"', 'lang="DE-de-u-co-phonebk"'],
    ["tags between the head and the body", "</head>", '</head><meta name="author" content="Nell Quill">'],
    ["several pictures", '<meta property="og:image:width"', '<meta property="og:image" content="https://example.com/b.jpg"><meta property="og:image:width"'],
    ["card tags written with property", '<meta name="twitter:card"', '<meta property="twitter:card"'],
    ["a small picture on a small card, and the sizes of several pictures", '<meta property="og:image:width" content="1200">\n  <meta property="og:image:height" content="630">\n  <meta property="og:image:alt" content="A grey cat looks away">\n  <meta name="twitter:card" content="summary_large_image">', '<meta property="og:image:width" content="400">\n  <meta property="og:image:height" content="400">\n  <meta property="og:image:alt" content="A grey cat looks away">\n  <meta name="twitter:card" content="summary">'],
    ["the size of a second picture", '<meta property="og:image:width" content="1200">', '<meta property="og:image" content="https://example.com/b.jpg"><meta property="og:image:width" content="100">'],
    ["Norwegian under its two names", 'lang="en"', 'lang="no"><meta property="og:locale" content="nb_NO"'],
    ["an icon with a script beside it", '<link rel="icon"', '<script async src="/a.js"></script><noscript><link rel="stylesheet" href="/a.css"></noscript><link rel="icon"'],
  ])("%s", (_, from, to) => {
    expect(remarks(swap(from, to))).toEqual([]);
    expect(gradeEssay(swap(from, to)).score).toBe(100);
  });
});

describe("what is wrong is marked", () => {
  it.each([
    ["an address in the body", ["</head>\n<body>", '</head>\n<body><link rel="canonical" href="https://example.com/b/">'], ["22 wrong below", '22 wrong twice-rel="canonical"'], 92],
    ["curly quotation marks around a value", ['content="Small Regrets"', "content=“Small Regrets”"], ["14 wrong curly"], 97],
    ["an old encoding", ['charset="utf-8"', 'charset="iso-8859-1"'], ["4 doubt charset"], 98],
    ["a page nobody can zoom", ["initial-scale=1", "initial-scale=1, maximum-scale=1"], ["5 doubt viewport"], 98],
    ["words in the head", ["  <link rel=\"icon\"", "  Hello <link rel=\"icon\""], ["9 wrong head"], 92],
    ["a script that is never closed", ["</script>", ""], ["20 wrong open", "21 wrong data"], 89],
    ["a small picture tag with name", ['property="og:type"', 'name="og:type"'], ["10 doubt name"], 100],
    ["no index", ['<link rel="icon"', '<meta name="googlebot" content="none"><link rel="icon"'], ["9 wrong indexable"], 94],
    ["an address with a part of the page", ['<link rel="canonical" href="https://example.com/cats/"', '<link rel="canonical" href="https://example.com/cats/#blink"'], ["8 doubt canonical"], 99],
    ["a picture that Facebook does not take", ['content="630"', 'content="150"'], ["17 wrong ogImage"], 92],
    ["a small picture on a large card", ['content="1200"', 'content="500"'], ["16 doubt ogImage"], 98],
    ["a picture without its height", ['  <meta property="og:image:height" content="630">\n', ""], [], 99],
    ["a locale with a hyphen", ['<link rel="icon"', '<meta property="og:locale" content="en-GB"><link rel="icon"'], ["9 doubt locale"], 100],
    ["a language and a locale that differ", ['<link rel="icon"', '<meta property="og:locale" content="de_DE"><link rel="icon"'], ["9 doubt locale"], 100],
    ["two addresses that differ", ['property="og:url" content="https://example.com/cats/"', 'property="og:url" content="https://example.com/dogs/"'], ["13 doubt ogUrl"], 98],
  ] as [string, [string, string], string[], number][])("%s", (_, [from, to], expected, score) => {
    const html = swap(from, to);
    expect(remarks(html)).toEqual(expected);
    expect(gradeEssay(html).score).toBe(score);
  });
  it("a last day that has passed", () => {
    const html = swap('<link rel="icon"', '<meta name="robots" content="max-snippet:80, unavailable_after: 31 Oct 2026"><link rel="icon"');
    expect(gradeEssay(html, "2026-10-31").score).toBe(100);
    const late = gradeEssay(html, "2026-11-01");
    expect([late.score, late.marks.filter(({ tone }) => tone === "wrong").map(({ id, line }) => `${line} ${id}`)]).toEqual([94, ["9 indexable"]]);
  });
  it("addresses that only the author can open", () => {
    expect(["http://localhost:3000/", "https://192.168.0.4/a", "http://127.0.0.1", "https://shop.test/", "http://172.16.0.9/", "http://172.32.0.9/", "https://example.com/", "https://10.example.com/"].map(isPrivateAddress)).toEqual([true, true, true, true, true, false, false, false]);
  });
});

describe("the corrected sheet", () => {
  it("shows the text letter by letter", () => {
    const rows = sheetOf(gradeEssay(flawedHead));
    const shown = rows.flatMap((row) => ("pieces" in row ? [row.pieces.map(({ text }) => text).join("")] : []));
    expect(shown).toEqual(flawedHead.trimEnd().split("\n").slice(0, shown.length));
    expect(shown.length).toBeGreaterThan(20);
  });
  it("leaves out a long body, but shows a late tag in it", () => {
    const html = `<title>a</title></head><body>\n${"<p>x</p>\n".repeat(50)}<link rel="canonical" href="https://example.com/">\n${"<p>x</p>\n".repeat(50)}`;
    const rows = sheetOf(gradeEssay(html));
    expect(rows.length).toBeLessThan(12);
    expect(rows.some((row) => "marks" in row && row.marks.some(({ id }) => id.startsWith("below")))).toBe(true);
    expect(rows.some((row) => "skipped" in row && row.skipped.startsWith("48"))).toBe(true);
  });
  it("counts everything that is left to do", () => {
    expect(toCorrect(gradeEssay(flawedHead))).toBe(18);
    expect(toCorrect(gradeEssay(good))).toBe(0);
  });
  it("survives an empty field and plain words", () => {
    // Nothing is wrong with a language, a second title or a noindex that is not there.
    expect(gradeEssay("").score).toBe(weights.head + weights.lang + weights.indexable + weights.once);
    expect(sheetOf(gradeEssay("hello there")).length).toBe(1);
  });
});

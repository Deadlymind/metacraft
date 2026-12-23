import { describe, expect, it } from "vitest";
import { blocks } from "./audit";
import { guessCurrency, guessDate, guessPrice, hasPassed, isColour, isIsoDate, isRealDate, isRobotsDate } from "./values";
import { breadcrumbPath, displayHost, normaliseHandle, originOf, plainUrl, readableHost, resolveUrl } from "./url";

describe("dates", () => {
  it("must exist", () => {
    for (const good of ["2028-02-29", "2026-03-14T19:30", "2026-03-14T19:30:00Z", "2026-03-14T19:30:00.250+05:30", "2026-03-14T19:30+0100"]) expect(isRealDate(good)).toBe(true);
    for (const bad of ["2026-02-29", "2026-13-01", "2026-03-14T24:00", "2026-03-14 19:30", "14.3.2026", "2026-3-4", ""]) expect(isRealDate(bad)).toBe(false);
  });
  it("of the last day counts as passed on the day after, in every form", () => {
    for (const until of ["2026-10-31", "2026-10-31T09:00:00Z", "31 Oct 2026 23:00:00 GMT", "Saturday, 31-Oct-26 08:49:37 GMT"]) expect(["2026-10-30", "2026-10-31", "2026-11-01", ""].map((today) => hasPassed(until, today))).toEqual([false, false, true, false]);
    expect(hasPassed("soon", "2026-11-01")).toBe(false);
  });
  it("may be written in every way ISO 8601 has", () => {
    for (const good of ["2026", "2026-03", "20260314", "20260314T1930Z", "2026-03-14T19", "2026-03-14T19:30:00,5+01"]) expect(isIsoDate(good)).toBe(true);
    for (const bad of ["2026-13", "20260230", "2026-03-14T25", "03/14/2026", "soon"]) expect(isIsoDate(bad)).toBe(false);
  });
  it("may be written in the older ways that Google names for unavailable_after", () => {
    for (const good of ["2027-12-31", "25 Jun 2027 15:00:00 PST", "Sun, 06 Nov 1994 08:49:37 GMT", "Sunday, 06-Nov-94 08:49:37 GMT", "1 Jan 2027"]) expect(isRobotsDate(good)).toBe(true);
    for (const bad of ["31.12.2026", "12/31/2026", "99 Foo 2026", "tomorrow"]) expect(isRobotsDate(bad)).toBe(false);
  });
  it("are only guessed when there is one way to read them", () => {
    expect(["14.3.2026", "3/14/2026", "14/3/2026", "2026/3/4", "2026-03-04 19:30"].map(guessDate)).toEqual(["2026-03-14", "2026-03-14", "2026-03-14", "2026-03-04", "2026-03-04T19:30"]);
    expect(["3/4/2026", "31.02.2026", "1.2.26", "soon"].map(guessDate)).toEqual(["", "", "", ""]);
  });
});

it("reads prices only where the comma and the point are clear", () => {
  expect(["1.299,00 €", "49,00", "$1,299.50", "49", "49.9", "12.345.678,9"].map(guessPrice)).toEqual(["1299.00", "49.00", "1299.50", "49", "49.9", "12345678.9"]);
  expect(["1.299", "1,299", "free", ""].map(guessPrice)).toEqual(["", "", "", ""]);
  expect(["€", "eur", "zł", "$", "¥"].map(guessCurrency)).toEqual(["EUR", "EUR", "PLN", "", ""]);
});

it("knows the colours of CSS", () => {
  for (const good of ["#fff", "#0b24d6", "#0b24d680", "RebeccaPurple", "rgb(1 2 3)", "oklch(60% 0.1 200)"]) expect(isColour(good)).toBe(true);
  for (const bad of ["#12345", "blurple", "", "0b24d6"]) expect(isColour(bad)).toBe(false);
});

describe("addresses", () => {
  // The browser turns such names into xn--…; turned back they have to be the same again.
  it.each(["münchen.example", "例え.テスト", "παράδειγμα.δοκιμή", "ñandú.example", "пример.рф", "bücher-straße2.example", "ü.example"])("reads %s back", (host) => {
    const written = new URL(`https://${host}/`).hostname;
    expect(written).toContain("xn--");
    expect(readableHost(written)).toBe(host.normalize("NFC").replace("straße", new URL("https://straße/").hostname === "strasse" ? "strasse" : "straße"));
  });
  it("shows the host as link cards do", () => {
    expect(displayHost("https://www.example.com/a?b")).toBe("example.com");
    expect(displayHost("example.com")).toBe("");
    expect(originOf("https://example.com:8080/a")).toBe("https://example.com:8080");
  });
  it("completes paths, but never invents an address", () => {
    expect(resolveUrl("/a.png", "https://example.com")).toBe("https://example.com/a.png");
    expect(resolveUrl("a.png", "https://example.com")).toBe("https://example.com/a.png");
    expect(resolveUrl("https://other.example/b", "https://example.com")).toBe("https://other.example/b");
    expect(resolveUrl("/a.png", "")).toBe("");
    expect(resolveUrl("javascript:alert(1)", "https://example.com")).toBe("");
  });
  it("compares two spellings of the same address", () => {
    expect(plainUrl("https://Example.com/a b#top")).toBe(plainUrl("https://example.com/a%20b"));
    expect(plainUrl("/a")).toBe("");
    expect(breadcrumbPath("https://example.com/%E7%8C%AB/x%/")).toEqual(["猫", "x%"]);
  });
  it("turns profile addresses into handles", () => {
    expect(["nell", "@nell", "https://x.com/nell", "https://twitter.com/nell/status/1", ""].map(normaliseHandle)).toEqual(["@nell", "@nell", "@nell", "@nell", ""]);
  });
});

it("reads rules of robots.txt as crawlers do", () => {
  // The examples of Google's own page on robots.txt.
  expect(blocks("/fish", "/fish.html")).toBe(true);
  expect(blocks("/fish", "/Fish.asp")).toBe(false);
  expect(blocks("/fish/", "/fish")).toBe(false);
  expect(blocks("/*.php", "/folder/filename.php?parameters")).toBe(true);
  expect(blocks("/*.php$", "/filename.php?parameters")).toBe(false);
  expect(blocks("/*.php$", "/folder/filename.php")).toBe(true);
  expect(blocks("/fish*.php", "/fishheads/catfish.php?parameters")).toBe(true);
  expect(blocks("/a.b", "/axb")).toBe(false);
  expect(blocks("", "/")).toBe(false);
});

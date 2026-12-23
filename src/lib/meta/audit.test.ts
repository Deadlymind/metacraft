import { describe, expect, it } from "vitest";
import { audit, fixAll, isSafe, localeFor } from "./audit";
import { buildPreset, presets } from "./presets";
import { robotsContent } from "./tags";
import { emptyProject, type MetaState, type Project } from "./types";

const today = "2026-12-22";
const page = (meta: Partial<MetaState> = {}, more: (project: Project) => void = () => {}): Project => {
  const project = buildPreset("advice") as Project;
  Object.assign(project.meta, meta);
  more(project);
  return project;
};
const ids = (project: Project, facts: Parameters<typeof audit>[1] = { today }) => audit(project, facts).map(({ id }) => id);
const fixed = (project: Project, id: string, facts: Parameters<typeof audit>[1] = { today }): Project => {
  const found = audit(project, facts).find((one) => one.id === id);
  if (!found?.fix) throw new Error(`${id} has no way to put it right: ${ids(project).join(", ")}`);
  const after = found.fix.apply(project);
  expect(ids(after, facts)).not.toContain(id);
  return after;
};

describe("the checks", () => {
  it("find no mistake in the examples", () => {
    for (const { id } of presets) expect(audit(buildPreset(id) as Project, { today }).filter(({ level }) => level === "error")).toEqual([]);
  });
  it("ask an empty form for what matters", () => {
    for (const id of ["title:none", "description:none", "ogImage:none", "canonical:none"]) expect(ids(emptyProject())).toContain(id);
  });
  it("put every mistake first", () => {
    const levels = audit(page({ canonical: "", siteName: "", description: "", ogImage: "/a.png" })).map(({ level }) => level);
    expect(levels.indexOf("error")).toBe(0);
    expect(levels.lastIndexOf("error")).toBeLessThan(levels.indexOf("tip"));
  });
});

describe("an address that only the own computer can reach", () => {
  const here = page({ canonical: "http://localhost:3000/tea", ogImage: "http://192.168.0.4/tea.png" });
  it("is a mistake, for the page and for its picture", () => {
    expect(audit(here, { today }).filter(({ level }) => level === "error").map(({ id }) => id)).toEqual(["canonical:private", "ogImage:private"]);
  });
  it("is not made better by https in front", () => {
    expect(ids(here).filter((id) => id.endsWith(":http"))).toEqual([]);
    expect(fixAll(here, { today }).project.meta).toMatchObject({ canonical: "http://localhost:3000/tea", ogImage: "http://192.168.0.4/tea.png" });
  });
});

describe("what is allowed is not called wrong", () => {
  it.each(["EN", "zh-Hant-TW", "de-DE-u-co-phonebk", "fil"])("the language %s", (lang) => {
    expect(ids(page({ lang, locale: "" }))).not.toContain("lang:form");
  });
  it.each(["2027-12-31", "25 Jun 2027 15:00:00 PST", "Friday, 31-Dec-27 08:00:00 GMT"])("the last day %s", (unavailableAfter) => {
    expect(ids(page({ unavailableAfter }))).toEqual(ids(page()));
  });
  it("a title in capitals, a picture address with a question mark, a price without cents", () => {
    expect(ids(page({ ogImage: "https://cdn.example.com/a.png?width=1200&from=a.svg", iconIco: "/icon.png?v=icon.svg" }))).toEqual(ids(page()));
    expect(ids(page({ ogType: "product", productPrice: "49", productCurrency: "usd" })).filter((id) => /^product(Price|Currency)/.test(id))).toEqual([]);
  });
});

describe("the ways to put it right", () => {
  it("shorten a title without cutting a word", () => {
    const long = "A very long title that goes on and on until nobody can remember how it once began | Small Regrets";
    const after = fixed(page({ title: long, siteName: "Small Regrets" }), "title:long");
    expect(long.startsWith(after.meta.title)).toBe(true);
    expect(long[after.meta.title.length]).toBe(" ");
    // Where the cut leaves half a sentence it says so, and only happens when somebody presses that very button.
    const torn = audit(page({ title: long })).find(({ id }) => id === "title:long");
    expect(torn?.fix?.label).toBe(`Cut it after “${after.meta.title.split(" ").at(-1)}”`);
    const endless = "word ".repeat(60).trim();
    const { meta } = fixAll(page({ title: long, description: endless })).project;
    expect([meta.title, meta.description]).toEqual([long, endless]);
    const whole = page({ title: "How to Apologise to a Cat You Have Just Stepped On: a Guide in Twelve Steps" });
    expect(audit(whole).find(({ id }) => id === "title:long")?.fix?.label).toBe("Shorten it to fit");
    expect(fixAll(whole).project.meta.title).toBe("How to Apologise to a Cat You Have Just Stepped On");
    const alone = fixed(page({ title: "How to Apologise to a Cat You Have Just Stepped On | Small Regrets", siteName: "Small Regrets" }), "title:long");
    expect(alone.meta.title).toBe("How to Apologise to a Cat You Have Just Stepped On");
  });
  it("complete and clean addresses", () => {
    expect(fixed(page({ canonical: "shop.example.com/x" }), "canonical:relative").meta.canonical).toBe("https://shop.example.com/x");
    expect(fixed(page({ canonical: "http://example.com/x#a" }), "canonical:http").meta.canonical).toBe("https://example.com/x#a");
    expect(fixed(page({ canonical: "https://example.com/x#a" }), "canonical:hash").meta.canonical).toBe("https://example.com/x");
    expect(fixed(page({ canonical: "https://example.com/x", ogImage: "/a.png" }), "ogImage:relative").meta.ogImage).toBe("https://example.com/a.png");
  });
  it("write dates, prices and codes as machines read them", () => {
    expect(fixed(page({ unavailableAfter: "31.12.2027" }), "unavailableAfter:form").meta.unavailableAfter).toBe("2027-12-31");
    expect(fixed(page({ ogType: "product", productPrice: "1.299,00 €", productCurrency: "€" }), "productPrice:form").meta.productPrice).toBe("1299.00");
    expect(fixed(page({ ogType: "product", productPrice: "5", productCurrency: "€" }), "productCurrency:form").meta.productCurrency).toBe("EUR");
    expect(fixed(page({ lang: "en_GB" }), "lang:form").meta.lang).toBe("en-GB");
    expect(fixed(page({ lang: "de", locale: "en_US" }), "locale:other").meta.locale).toBe("de_DE");
    // One language under two names
    for (const [lang, locale] of [["no", "nb_NO"], ["fil", "tl_PH"], ["iw", "he_IL"], ["zh-Hant", "zh_TW"], ["en-GB", "en_US"]]) expect(audit(page({ lang, locale })).filter(({ id }) => id.startsWith("locale"))).toEqual([]);
  });
  it("do not guess where there are two ways to read it", () => {
    expect(audit(page({ unavailableAfter: "3/4/2027" }), { today }).find(({ id }) => id === "unavailableAfter:form")?.fix).toBeUndefined();
    expect(audit(page({ ogType: "product", productPrice: "1.299", productCurrency: "$" }), { today }).find(({ id }) => id === "productCurrency:form")?.fix).toBeUndefined();
  });
  it("take the size from the picture that somebody added", () => {
    const picture = { width: 900, height: 500, bytes: 900_000 };
    const project = page({ ogImageWidth: "1200", ogImageHeight: "630" });
    const after = fixed(project, "ogImageWidth:other", { today, picture });
    expect([after.meta.ogImageWidth, after.meta.ogImageHeight]).toEqual(["900", "500"]);
    expect(ids(project, { today, picture })).toContain("ogImage:chat");
  });
  it("remove a line for this page itself from the languages", () => {
    const project = page({ lang: "en" }, (one) => {
      one.languages = { items: [{ lang: "EN", url: "/x" }, { lang: "de", url: "/de" }], fallback: "https://www.example.com/" };
    });
    expect(fixed(project, "languages.0.lang:self").languages.items).toEqual([{ lang: "de", url: "/de" }]);
  });
  it("go through all of them at once, except where it is a decision", () => {
    const broken = page({ title: "A very long title that goes on and on until nobody can remember how it once began | Fernwick", canonical: "shop.example.com/x", ogImage: "/images/a.png", lang: "en_GB", locale: "de-DE", nosnippet: true, maxSnippet: "20", noarchive: true, robotsIndex: false });
    const { project, count } = fixAll(broken, { today });
    expect(count).toBeGreaterThan(4);
    expect(audit(project, { today }).filter((issue) => issue.fix && isSafe(issue))).toEqual([]);
    expect([project.meta.robotsIndex, project.meta.noarchive]).toEqual([false, true]);
    expect(project.meta.canonical).toBe("https://shop.example.com/x");
  });
});

describe("rules that work against each other", () => {
  it("are found", () => {
    const listed = page({ robotsIndex: false, canonical: "https://www.example.com/a/" }, (one) => {
      one.files.sitemapUrls = "/a/\n/b/";
    });
    expect(ids(listed)).toContain("sitemapUrls:noindex");
    expect(fixed(listed, "sitemapUrls:noindex").files.sitemapUrls).toBe("/b/");
    expect(ids(page({}, (one) => (one.files.robotsMode = "block")))).toContain("robotsMode:block");
    expect(ids(page({ canonical: "https://www.example.com/private/x" }, (one) => (one.files.disallow = "/private/")))).toContain("disallow:self");
    expect(ids(page({ unavailableAfter: "2026-12-21" }))).toContain("unavailableAfter:past");
    expect(ids(page({ unavailableAfter: today }))).not.toContain("unavailableAfter:past");
    expect(ids(page({ unavailableAfter: "21 Dec 2026 10:00:00 GMT" }))).toContain("unavailableAfter:past");
  });
  it("say when this page has no language although there are others", () => {
    const project = page({ lang: "" }, (one) => {
      one.languages = { items: [{ lang: "de", url: "/de" }], fallback: "https://www.example.com/" };
    });
    expect(ids(project)).toContain("lang:languages");
  });
});

it("writes only rules that crawlers can read", () => {
  const { meta } = page({ maxSnippet: "-5", maxVideoPreview: "ten", maxImagePreview: "standard", unavailableAfter: "2027-01-01", noimageindex: true });
  expect(robotsContent(meta)).toBe("index, follow, noimageindex, max-image-preview:standard, unavailable_after: 2027-01-01");
  const said = audit(page({ maxSnippet: "-5", maxVideoPreview: "ten" }), { today });
  for (const [field, rule] of [["maxSnippet", "max-snippet"], ["maxVideoPreview", "max-video-preview"]] as const) {
    const issue = said.find(({ id }) => id === `${field}:form`);
    expect(issue?.text).toMatch(new RegExp(`^${rule} must be`));
    expect(issue?.fix?.apply(page({ maxSnippet: "-5", maxVideoPreview: "ten" })).meta[field]).toBe("");
  }
  for (const value of ["", "-1", "0", " 20 "]) expect(ids(page({ maxSnippet: value, maxVideoPreview: value })).filter((id) => /^max.*:form$/.test(id))).toEqual([]);
});

it("names the date that nobody can read, and offers the one that was probably meant", () => {
  const project = page({ ogType: "article", articlePublished: "14.3.2026", articleModified: "soon" });
  const said = audit(project, { today });
  const [published, modified] = ["articlePublished:form", "articleModified:form"].map((id) => said.find((issue) => issue.id === id));
  expect(published?.text).toMatch(/^The published date/);
  expect(published?.fix?.apply(project).meta.articlePublished).toBe("2026-03-14");
  expect(modified?.text).toMatch(/^The modified date/);
  expect(modified?.fix).toBeUndefined();
});

it("knows a country for a language, and keeps the one that is named", () => {
  expect(["en", "en-GB", "pt", "zh-Hant-TW", "uk", "xx", ""].map(localeFor)).toEqual(["en_US", "en_GB", "pt_BR", "zh_TW", "uk_UA", "", ""]);
  // Traditional Chinese, the Spanish of Latin America and Norwegian have names of their own.
  expect(["zh", "zh-Hans", "zh-Hant", "zh-HK", "es", "es-419", "es-MX", "no", "nb-NO", "nn"].map(localeFor)).toEqual(["zh_CN", "zh_CN", "zh_TW", "zh_HK", "es_ES", "es_LA", "es_MX", "nb_NO", "nb_NO", "nn_NO"]);
});

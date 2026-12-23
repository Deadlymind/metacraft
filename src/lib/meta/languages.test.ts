import { describe, expect, it } from "vitest";
import { checkReturn, isLanguageTag, languageFault, languageLinks } from "./languages";
import { renderHead } from "./outputs";
import { buildPreset } from "./presets";
import type { Project } from "./types";

const page = (patch: Partial<Project["languages"]> = {}, lang = "en"): Project => {
  const project = buildPreset("advice") as Project;
  Object.assign(project.meta, { lang, canonical: "https://www.example.com/cats/" });
  project.languages = { items: [{ lang: "de", url: "/de/katzen/" }, { lang: "fr", url: "https://www.example.com/fr/chats/" }], fallback: "https://www.example.com/cats/", ...patch };
  return project;
};

describe("the codes of languages", () => {
  it("allows what Google allows", () => {
    for (const code of ["en", "de-AT", "zh-Hant", "zh-Hant-TW", "sr-Latn-RS", "x-default", "PT-br"]) expect(languageFault(code)).toBeNull();
  });
  it("knows the common mistakes and what was meant", () => {
    expect(languageFault("en-UK")?.better).toBe("en-GB");
    expect(languageFault("de_AT")?.better).toBe("de-AT");
    expect(languageFault("zh_hant_tw")?.better).toBe("zh-Hant-TW");
    for (const code of ["es-419", "en-EU", "at", "be-", "english", ""]) expect(languageFault(code)?.better).toBeUndefined();
    for (const code of ["es-419", "en-EU", "at", "xx", "english", ""]) expect(languageFault(code)).not.toBeNull();
  });
  it("takes a lang attribute in every form of BCP 47", () => {
    for (const code of ["en", "EN", "en-GB", "zh-hant-tw", "fil", "de-DE-u-co-phonebk", "en-x-pirate"]) expect(isLanguageTag(code)).toBe(true);
    for (const code of ["en_GB", "english", "e", "", "en-", "de DE"]) expect(isLanguageTag(code)).toBe(false);
  });
});

describe("the links between the versions", () => {
  it("name every version, this page included", () => {
    expect(languageLinks(page()).map(({ lang, url }) => `${lang} ${url}`)).toEqual([
      "en https://www.example.com/cats/",
      "de https://www.example.com/de/katzen/",
      "fr https://www.example.com/fr/chats/",
      "x-default https://www.example.com/cats/",
    ]);
  });
  it("never guess the language of this page", () => {
    expect(languageLinks(page({}, "")).some(({ self }) => self)).toBe(false);
  });
  it("are not there while there is only one version", () => {
    expect(languageLinks(page({ items: [{ lang: "de", url: "" }], fallback: "" }))).toEqual([]);
  });
});

describe("the check of the other side", () => {
  const german = (extra = "") => `<html lang="de"><head><link rel="canonical" href="https://www.example.com/de/katzen/">${extra}</head>`;
  const back = '<link rel="alternate" hreflang="en" href="https://www.example.com/cats/">';
  it("knows which version it reads, and that nobody links back", () => {
    const check = checkReturn(page(), german());
    expect(check.version?.lang).toBe("de");
    expect(check.none).toBe(true);
    expect(check.missing.map(({ lang }) => lang)).toEqual(["en", "de", "fr", "x-default"]);
  });
  it("lists only what is missing or points elsewhere", () => {
    const check = checkReturn(page({ fallback: "" }), german(`${back}<link rel="alternate" hreflang="fr" href="https://www.example.com/chats/">`));
    expect(check.missing.map(({ lang }) => lang)).toEqual(["de", "fr"]);
    expect(check.other).toEqual([{ lang: "fr", url: "https://www.example.com/chats/", wanted: "https://www.example.com/fr/chats/" }]);
  });
  it("is satisfied with the head that was made for the other version", () => {
    const other = page();
    Object.assign(other.meta, { lang: "de", canonical: "https://www.example.com/de/katzen/" });
    other.languages.items = [{ lang: "en", url: "https://www.example.com/cats/" }, { lang: "fr", url: "/fr/chats/" }];
    const check = checkReturn(page(), `<html lang="de">${renderHead(other)}`);
    expect([check.version?.lang, check.missing.length, check.other.length]).toEqual(["de", 0, 0]);
  });
  it("does not take a page for a version that is not in the list", () => {
    expect(checkReturn(page(), '<html lang="de"><link rel="canonical" href="https://www.example.com/anders/">').version).toBeNull();
  });
});

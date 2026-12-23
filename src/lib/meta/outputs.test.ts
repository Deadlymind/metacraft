import { describe, expect, it } from "vitest";
import { readHead } from "@/lib/head/read";
import { compareHeads } from "./compare";
import { escapeAttr, escapeText, jsonForScript, toJs } from "./escape";
import { fromHead } from "./import";
import { outputOf, outputs, renderHead, type OutputId } from "./outputs";
import { buildPreset, presets } from "./presets";
import { codePieces } from "./strands";
import type { Project } from "./types";

const today = "2026-12-22";
const nasty = `He said "{hi}" </script></title> & &amp; \\' it's <b> $x ?> <?= 1 --> \${y} end\\`;

/** Every example with everything switched on that does not belong to it. */
const samples: [string, Project][] = presets.map(({ id }) => {
  const project = buildPreset(id) as Project;
  project.languages = { items: [{ lang: "de", url: "https://www.example.com/de/" }, { lang: "pt-BR", url: "/pt/" }], fallback: "https://www.example.com/" };
  Object.assign(project.meta, { bingTraining: "disallow", bingGrounding: "disallowextended", unavailableAfter: "2027-01-01", maxSnippet: "40", notranslate: true });
  return [id, project];
});
const hostile = (): Project => {
  const project = buildPreset("blog") as Project;
  Object.assign(project.meta, { title: nasty, description: `${nasty} description`, ogDescription: `${nasty} for cards`, siteName: nasty, ogImageAlt: nasty, author: nasty });
  project.schema.article.authorName = nasty;
  return project;
};
const all: [string, Project][] = [...samples, ["hostile", hostile()]];
const render = (id: OutputId, project: Project) => outputOf(id).render(project, today);
/** What two heads do not have in common. */
const differences = (one: string, other: string) => compareHeads(one, other).filter(({ state }) => state !== "same");
const run = (code: string, names: string): Record<string, unknown> => new Function(`${code}\nreturn {${names}};`)() as Record<string, unknown>;

describe("the HTML", () => {
  it.each(all)("of %s comes back unchanged when it is read again", (_, project) => {
    const html = `<html lang="${project.meta.lang}">${renderHead(project)}`;
    const back = fromHead(readHead(html));
    expect(renderHead(back.project)).toBe(renderHead(project));
    expect(back.notes).toEqual([]);
  });
  it("holds hostile text without letting it out", () => {
    const head = readHead(renderHead(hostile()));
    expect(head.end.why).toBe("open");
    // Its two blocks of structured data, and nothing that the title has smuggled in.
    expect(head.parts.filter(({ name }) => name === "script").map(({ text }) => JSON.parse(text)["@type"])).toEqual(["BlogPosting", "BreadcrumbList"]);
    expect(head.parts.some(({ name }) => name === "b")).toBe(false);
  });
  it("leaves empty fields out instead of writing empty tags", () => {
    const project = buildPreset("product") as Project;
    Object.assign(project.meta, { description: "", ogImage: "", ogImageAlt: "alt", ogImageWidth: "1200", siteName: "  " });
    const html = renderHead(project);
    expect(html).not.toMatch(/content=""|href=""/);
    expect(html).not.toContain("og:image");
    expect(html).not.toContain("og:site_name");
  });
});

describe("the favicon", () => {
  const icons = (iconIco: string, iconSvg: string) => {
    const project = buildPreset("blog") as Project;
    Object.assign(project.meta, { iconIco, iconSvg });
    return [renderHead(project).split("\n").find((line) => line.includes('rel="icon"')), /icon: \[\n\s+\{[^}]*\}/.exec(render("next", project))?.[0].includes("32x32")];
  };
  it("names a size only where it is needed and true: for an .ico beside an SVG", () => {
    expect(icons("/favicon.ico", "/icon.svg")).toEqual(['<link rel="icon" href="/favicon.ico" sizes="32x32">', true]);
    expect(icons("/favicon.ico?v=2", "")).toEqual(['<link rel="icon" href="/favicon.ico?v=2">', false]);
    expect(icons("/icon-192.png", "/icon.svg")).toEqual(['<link rel="icon" href="/icon-192.png">', false]);
  });
});

describe("the other formats say the same as the HTML", () => {
  it.each(all)("Astro, for %s", (_, project) => {
    const [, front, body] = render("astro", project).split(/^---\n/m);
    const { title, structuredData } = run(front, "title, structuredData: typeof structuredData === 'undefined' ? [] : structuredData");
    // Astro runs what stands in braces, but not inside a quoted value.
    expect(body.replace("{title}", "").replace(/\{structuredData\.map.*$/m, "").replace(/"[^"]*"/g, "")).not.toMatch(/[{}]/);
    const html = body.replace("{title}", () => escapeText(title as string)).replace(/\{structuredData\.map.*$/m, () => (structuredData as unknown[]).map((data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`).join("\n"));
    expect(differences(renderHead(project), html)).toEqual([]);
  });
  it.each(all)("SvelteKit, for %s", (_, project) => {
    const code = render("svelte", project);
    const script = code.slice(code.indexOf("<script>") + 8, code.indexOf("</script>"));
    const body = code.slice(code.indexOf("<svelte:head>") + 13, code.lastIndexOf("</svelte:head>"));
    const { title, blocks } = run(script, "title, blocks: typeof structuredData === 'undefined' ? [] : structuredData.map(asScript)");
    // Svelte would run anything that stands in braces.
    expect(body.replace("{title}", "").replace(/\{#each structuredData as data\}|\{@html asScript\(data\)\}|\{\/each\}/g, "")).not.toMatch(/[{}]/);
    const html = `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${body.replace("{title}", () => escapeText(title as string)).replace(/\{#each[\s\S]*\{\/each\}/, () => (blocks as string[]).join("\n"))}`;
    expect(differences(project.meta.includeBasics ? renderHead(project) : `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${renderHead(project)}`, html)).toEqual([]);
  });
  it.each(all)("PHP, for %s", (_, project) => {
    const code = render("php", project);
    const end = code.indexOf("\n?>\n");
    const lines = code.slice(0, end);
    const values = (name: string) => phpValue(lines, lines.indexOf(`$${name} = [`) + name.length + 4);
    const page = values("page") as Record<string, string>;
    const data = lines.includes("$structuredData = ") ? (values("structuredData") as unknown[]) : [];
    const html = code
      .slice(end + 4)
      .replace(/<\?= \$e\(\$page\['(\w+)'\]\) \?>/g, (_all, key: string) => escapeAttr(page[key]).replace(/'/g, "&#039;"))
      .replace(/<\?php foreach[\s\S]*endforeach; \?>/, () => data.map((one) => `<script type="application/ld+json">${JSON.stringify(one).replace(/</g, "\\u003c")}</script>`).join("\n"));
    expect(html).not.toContain("<?");
    expect(differences(renderHead(project), html)).toEqual([]);
  });
  it.each(all)("Nuxt, for %s", (_, project) => {
    const code = render("nuxt", project);
    const script = code.slice(code.indexOf(">") + 1, code.indexOf("</script>"));
    const { seo, head } = run(`let seo = {}, head = {}; const useSeoMeta = (one) => { seo = one; }, useHead = (one) => { head = one; };${script}`, "seo, head") as { seo: Record<string, string | string[]>; head: { htmlAttrs?: { lang: string }; meta?: Record<string, string>[]; link?: Record<string, string>[]; script?: { innerHTML: string }[] } };
    // How unhead turns a name such as ogImageWidth into a tag, written down by hand.
    const tag = (key: string, value: string) => {
      const [, group, rest] = /^(og|twitter|article|profile)(.+)$/.exec(key) ?? [, "", key];
      const name = (rest as string).replace(/[A-Z]/g, (letter, at: number) => `${at ? "|" : ""}${letter.toLowerCase()}`);
      const joined = group ? `${group}:${/^(image|site)\|/.test(name) ? name.replace("|", name.startsWith("image") ? ":" : "_") : name.replace("|", "_")}` : name.replace("|", "-");
      return group && group !== "twitter" ? `<meta property="${joined}" content="${escapeAttr(value)}">` : `<meta name="${joined}" content="${escapeAttr(value)}">`;
    };
    const attributes = (one: Record<string, string>) => Object.entries(one).map(([key, value]) => `${key}="${escapeAttr(value)}"`).join(" ");
    const html = [
      `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeText(seo.title as string)}</title>`,
      ...Object.entries(seo).flatMap(([key, value]) => (key === "title" ? [] : [value].flat().map((one) => tag(key, one)))),
      ...(head.meta ?? []).map((one) => `<meta ${attributes(one)}>`),
      ...(head.link ?? []).map((one) => `<link ${attributes(one)}>`),
      ...(head.script ?? []).map(({ innerHTML }) => `<script type="application/ld+json">${innerHTML.replace(/</g, "\\u003c")}</script>`),
    ].join("\n");
    expect(head.htmlAttrs?.lang).toBe(project.meta.lang);
    expect(differences(project.meta.includeBasics ? renderHead(project) : `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${renderHead(project)}`, html)).toEqual([]);
  });
});

describe("the Next.js metadata", () => {
  const read = (project: Project) => {
    const code = render("next", project);
    return run(code.replace(/^import type .*$/m, "").replace(/export const (\w+): \w+ =/g, "const $1 ="), "metadata, viewport: typeof viewport === 'undefined' ? null : viewport") as { metadata: Record<string, Record<string, unknown>>; viewport: { themeColor: string } | null };
  };
  it("holds the words of the page letter by letter", () => {
    const { metadata } = read(hostile());
    const clean = nasty.replace(/\s+/g, " ");
    expect(metadata.title).toBe(clean);
    expect(metadata.description).toBe(`${clean} description`);
    expect((metadata.openGraph.images as { alt: string }[])[0].alt).toBe(clean);
  });
  it("has the rules, the languages and the picture", () => {
    const { metadata, viewport } = read(samples[0][1]);
    expect(metadata.robots).toEqual({ index: true, follow: true, notranslate: true, unavailable_after: "2027-01-01", "max-snippet": 40, "max-image-preview": "large", "max-video-preview": -1 });
    expect(metadata.alternates.languages).toEqual({ en: "https://www.example.com/blog/proof-sourdough-cold-kitchen/", de: "https://www.example.com/de/", "pt-BR": "https://www.example.com/pt/", "x-default": "https://www.example.com/" });
    expect(metadata.openGraph.images).toEqual([{ url: "https://www.example.com/images/proof-sourdough-cold-kitchen.png", width: 1200, height: 630, alt: "A round sourdough loaf cooling on a wire rack beside a kitchen thermometer" }]);
    expect(metadata.other).toEqual({ Bingbot: ["ai-training:disallow", "ai-grounding:disallowextended"] });
    expect(viewport).toEqual({ themeColor: "#a8501e" });
    expect(String(metadata.metadataBase)).toBe("https://www.example.com/");
  });
  it("sends the product type through `other`, because Next.js does not know it", () => {
    const { metadata } = read(buildPreset("product") as Project);
    expect(metadata.openGraph.type).toBeUndefined();
    expect(metadata.other["og:type"]).toBe("product");
  });
});

describe("every output", () => {
  it.each(all)("of %s keeps its text when it is coloured", (_, project) => {
    for (const { render: write } of outputs) {
      const code = write(project, today);
      expect(codePieces(code, project).map(({ text }) => text).join("")).toBe(code);
    }
  });
  it("shows the title in its colour in every format for a page", () => {
    const project = samples[0][1];
    for (const { id, site } of outputs) {
      if (site || id === "jsonld") continue;
      expect(codePieces(render(id, project), project).some(({ text, strand }) => strand === "title" && text.includes("Cold Kitchen | Crumb Notes"))).toBe(true);
    }
  });
});

it("writes the two line breaks that end a line of JavaScript as signs", () => {
  const text = "a\u2028b\u2029c";
  for (const code of [toJs(text), jsonForScript(text)]) {
    expect(code).not.toMatch(/[\u2028\u2029]/);
    expect(JSON.parse(code)).toBe(text);
  }
});

/** Reads the PHP arrays that the template writes: short brackets, single quotes, numbers. */
function phpValue(code: string, start: number): unknown {
  let at = start;
  const skip = () => {
    while (/\s/.test(code[at])) at += 1;
  };
  const value = (): unknown => {
    skip();
    if (code[at] === "'") {
      let text = "";
      for (at += 1; code[at] !== "'"; at += 1) {
        if (code[at] === "\\" && /['\\]/.test(code[at + 1])) at += 1;
        text += code[at];
      }
      at += 1;
      return text;
    }
    if (code[at] !== "[") {
      const word = /^[\w.-]+/.exec(code.slice(at))?.[0] ?? "";
      at += word.length;
      return JSON.parse(word);
    }
    at += 1;
    const entries: [string | null, unknown][] = [];
    for (skip(); code[at] !== "]"; skip()) {
      const first = value();
      skip();
      if (code.startsWith("=>", at)) {
        at += 2;
        entries.push([String(first), value()]);
      } else entries.push([null, first]);
      skip();
      if (code[at] === ",") at += 1;
    }
    at += 1;
    return entries.some(([key]) => key !== null) ? Object.fromEntries(entries as [string, unknown][]) : entries.map(([, one]) => one);
  };
  return value();
}

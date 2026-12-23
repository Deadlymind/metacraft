// Finds out what stands in the head of a page, and where a browser and a search engine think it ends.
import { attribute, lineFinder, type Part, scan } from "./scan";

export type Found = Part & {
  line: number;
  /** Stands after the head has already ended. */
  late: boolean;
};

/** What ended the head: its own closing tag, the body, or something that has no place there. */
export type HeadEnd = { why: "closed" | "body" | "stray" | "text" | "open"; at: number; line: number; part: Found | null };

export type JsonBlock = { part: Found; text: string };

export type Head = {
  html: string;
  /** The parts of the head in order, without the white space between them. */
  parts: Found[];
  /** Titles, meta and link tags and structured data that come after the end of the head. */
  late: Found[];
  end: HeadEnd;
  /** Where the body begins, or null when the text stops before it. */
  body: number | null;
  lineAt: (at: number) => number;
  /** The `lang` of the html element, or null. */
  lang: string | null;
  hasHtml: boolean;
};

/** The only elements that may stand in a head. Any other one ends it. */
const allowed = new Set(["title", "meta", "link", "script", "style", "base", "noscript", "template", "head", "html", "bgsound", "basefont", "noframes"]);
/** What still counts when it comes too late. */
const wanted = (part: Part): boolean =>
  part.name === "title" ||
  isJsonLd(part) ||
  (part.name === "meta" && ["name", "property", "charset"].some((name) => attribute(part, name) !== null)) ||
  (part.name === "link" && /\b(canonical|icon|alternate|manifest|apple-touch-icon)\b/i.test(attribute(part, "rel") ?? ""));

export const isJsonLd = (part: Part): boolean => part.name === "script" && (attribute(part, "type") ?? "").trim().toLowerCase().split(";")[0] === "application/ld+json";

export function readHead(html: string): Head {
  const lineAt = lineFinder(html);
  const parts: Found[] = [];
  const late: Found[] = [];
  let end: HeadEnd | null = null;
  let body: number | null = null;
  let drawing = 0;
  let lang: string | null = null;
  let hasHtml = false;
  for (const part of scan(html)) {
    const found: Found = { ...part, line: lineAt(part.from), late: Boolean(end) };
    if (part.kind === "open" && part.name === "html") {
      hasHtml = true;
      lang ??= attribute(part, "lang");
    }
    if (!end) {
      if (part.kind === "text") {
        const words = part.text.search(/\S/);
        if (words < 0) continue;
        const first = html.slice(part.from).search(/\S/) + part.from;
        end = { why: "text", at: first, line: lineAt(first), part: { ...found, line: lineAt(first) } };
      } else if (part.kind === "close" && part.name === "head") end = { why: "closed", at: part.from, line: found.line, part: found };
      else if (part.kind === "open" && part.name === "body") end = { why: "body", at: part.from, line: found.line, part: found };
      else if (part.kind === "open" && !allowed.has(part.name)) end = { why: "stray", at: part.from, line: found.line, part: found };
      if (!end) {
        parts.push(found);
        continue;
      }
      found.late = true;
    }
    if (body === null && ((part.kind === "open" && !allowed.has(part.name)) || (part.kind === "text" && /\S/.test(part.text)))) body = part.from;
    // A title inside a drawing names the drawing, not the page.
    if (part.name === "svg") drawing = Math.max(0, drawing + (part.kind === "open" && !html.slice(part.from, part.to).endsWith("/>") ? 1 : part.kind === "close" ? -1 : 0));
    // Between </head> and <body> browsers still put these into the head.
    if (part.kind === "open" && !drawing && wanted(part)) late.push(found);
  }
  return { html, parts, late, end: end ?? { why: "open", at: html.length, line: lineAt(html.length), part: null }, body, lineAt, lang, hasHtml };
}

/** Every element that says something about the page, in order. */
export const everything = (head: Head): Found[] => [...head.parts.filter((part) => part.kind === "open"), ...head.late];

export type Value = { part: Found; value: string };

/** All values of `<meta name|property="key">`, in order. One tag may carry both a name and a property. */
export function metas(head: Head, ...keys: string[]): Value[] {
  const list: Value[] = [];
  for (const part of everything(head)) {
    if (part.name !== "meta") continue;
    const own = [attribute(part, "property"), attribute(part, "name")].map((one) => (one ?? "").trim().toLowerCase());
    if (keys.some((key) => own.includes(key))) list.push({ part, value: (attribute(part, "content") ?? "").replace(/\s+/g, " ").trim() });
  }
  return list;
}

/** The first value that is not empty, trying one name after the other. */
export function meta(head: Head, ...keys: string[]): string {
  for (const key of keys) {
    const found = metas(head, key).find(({ value }) => value);
    if (found) return found.value;
  }
  return "";
}

/** All `<link rel="…">` with this word in their rel. */
export const links = (head: Head, rel: string): Value[] =>
  everything(head)
    .filter((part) => part.name === "link" && (attribute(part, "rel") ?? "").toLowerCase().split(/\s+/).includes(rel))
    .map((part) => ({ part, value: (attribute(part, "href") ?? "").trim() }));

export const link = (head: Head, rel: string): string => links(head, rel).find(({ value }) => value)?.value ?? "";

export const titles = (head: Head): Value[] =>
  everything(head)
    .filter((part) => part.name === "title")
    .map((part) => ({ part, value: part.text.replace(/\s+/g, " ").trim() }));

/** The tags that say how the letters are stored. */
export const charsets = (head: Head): Found[] =>
  everything(head).filter((part) => part.name === "meta" && (attribute(part, "charset") !== null || ((attribute(part, "http-equiv") ?? "").toLowerCase() === "content-type" && /charset=/i.test(attribute(part, "content") ?? ""))));

export const jsonBlocks = (head: Head): JsonBlock[] =>
  everything(head)
    .filter(isJsonLd)
    .map((part) => ({ part, text: part.text }));

/** An image in a noscript ends the head for readers that do not run scripts. */
export function strayInNoscript(part: Part): string | null {
  if (part.name !== "noscript") return null;
  const inside = scan(part.text).find((one) => (one.kind === "open" && !["link", "meta", "style", "noframes"].includes(one.name)) || (one.kind === "text" && /\S/.test(one.text)));
  return inside ? inside.name || "text" : null;
}

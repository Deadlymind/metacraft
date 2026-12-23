// Marks a head like an essay: what is good, what is wrong, what is missing, and how many points that costs.
// The points are ours. No search engine and no network publishes such a score.
import { t } from "@/i18n";
import { attribute, type Part } from "@/lib/head/scan";
import { charsets, everything, type Found, type Head, isJsonLd, jsonBlocks, links, metas, readHead, strayInNoscript, titles, type Value } from "@/lib/head/read";
import { type Fault, jsonFault } from "@/lib/head/json";
import { checkNode, familyOf, nodesOf, typesOf } from "@/lib/schema/check";
import { isLanguageTag, languageFault, sameLanguage } from "@/lib/meta/languages";
import { descriptionReport, titleReport } from "@/lib/meta/lengths";
import { robotsRules } from "@/lib/meta/import";
import { isAbsoluteUrl, isPrivateAddress, isSvg, parseUrl, plainUrl } from "@/lib/meta/url";
import { hasPassed } from "@/lib/meta/values";

export type Tone = "good" | "doubt" | "wrong";

/** What a tag is for, so that it has the same colour as its reader. */
export type Strand = "title" | "text" | "address" | "picture";

export type Mark = {
  id: string;
  tone: Tone;
  /** The part of the text it is about. */
  from: number;
  to: number;
  line: number;
  text: string;
  /** The points it costs. Some remarks cost none. */
  lost: number;
};

export type Gap = { id: CheckId; tag: string; text: string; lost: number };

export const weights = {
  head: 8,
  charset: 3,
  viewport: 5,
  lang: 3,
  title: 10,
  titleLength: 4,
  description: 7,
  descriptionLength: 4,
  canonical: 5,
  indexable: 6,
  once: 6,
  ogTitle: 5,
  ogDescription: 3,
  ogImage: 10,
  ogImageSize: 1,
  ogImageAlt: 3,
  ogUrl: 3,
  ogType: 2,
  siteName: 1,
  card: 3,
  icon: 3,
  data: 5,
} as const;
export type CheckId = keyof typeof weights;
/** Without a title there is no length of a title either. What is missing pays for both. */
const partOf: Partial<Record<CheckId, CheckId>> = { titleLength: "title", descriptionLength: "description", ogImageSize: "ogImage", ogImageAlt: "ogImage" };
const checks: Partial<Record<string, CheckId>> = { open: "head", below: "head", curly: "head", title: "titleLength", description: "descriptionLength" };
/** The check that a remark is about, for remarks that cost points. */
const checkOf = (id: string): string => {
  const [check] = id.split("-");
  return checks[check] ?? check;
};

export type Essay = {
  head: Head;
  marks: Mark[];
  gaps: Gap[];
  points: Record<CheckId, number>;
  score: number;
  /** One sentence under the mark. */
  verdict: string;
};

const range = (part: Part): { from: number; to: number } => ({ from: part.from, to: part.to });
/** The value of an attribute, or the whole tag when it has none. */
function valueOf(part: Part, name: string): { from: number; to: number } {
  const found = part.attributes.find((one) => one.name === name);
  return found && found.value ? { from: found.valueFrom, to: found.valueTo } : range(part);
}

const faults: Record<Fault, string> = {
  "comma-extra": "A comma too many. JSON allows none before a closing bracket.",
  "comma-missing": "A comma is missing here.",
  "colon-missing": "A colon is missing between the name and its value.",
  "quote-open": "This quotation mark is never closed.",
  "quote-curly": "Curly quotation marks. JSON wants straight ones.",
  "quote-single": "JSON wants double quotation marks here, not single ones.",
  "name-bare": "Names need quotation marks in JSON.",
  comment: "JSON has no comments.",
  value: "This is not a value that JSON knows.",
  "end-missing": "The closing bracket is missing.",
  "after-end": "The JSON has already ended before this.",
  empty: "This block of structured data is empty.",
  escape: "A backslash needs a letter after it that JSON knows, or a second backslash.",
  break: "A line break inside a text. Write it as \\n.",
  space: "An odd space that JSON does not know. It often comes along when code is copied from a web page. Delete it and type a new one.",
};
export const faultText = (fault: Fault): string => t(faults[fault]);

/** `today` is the day in the form 2026-12-31. Without it, a last day that has passed is not noticed. */
export function gradeEssay(html: string, today = ""): Essay {
  const head = readHead(html);
  const marks: Mark[] = [];
  const gaps: Gap[] = [];
  const points = Object.fromEntries(Object.keys(weights).map((id) => [id, 0])) as Record<CheckId, number>;
  const mark = (id: string, tone: Tone, where: { from: number; to: number }, text: string) => marks.push({ id, tone, ...where, line: head.lineAt(where.from), text, lost: 0 });
  const gap = (id: CheckId, tag: string, text: string) => gaps.push({ id, tag, text, lost: 0 });
  const full = (id: CheckId) => (points[id] = weights[id]);

  // What ends the head too early
  const { end, late } = head;
  const stray = head.parts.map((part) => ({ part, inside: strayInNoscript(part) })).find(({ inside }) => inside);
  if (end.why === "stray" && end.part) {
    mark("head", "wrong", range(end.part), late.length ? t("<{name}> has no place in the head, so the head ends here. Search engines may never read what comes below.", { name: end.part.name }) : t("<{name}> has no place in the head, so the head ends here.", { name: end.part.name }));
    if (!late.length) points.head = 4;
  } else if (end.why === "text" && end.part) {
    mark("head", "wrong", { from: end.at, to: Math.min(end.part.to, end.at + 60) }, t("Loose text ends the head. Search engines may never read what comes below."));
  } else if (stray) {
    mark("head", "doubt", range(stray.part), t("<{name}> inside <noscript> ends the head for readers without JavaScript. Move it into the body.", { name: stray.inside === "text" ? "text" : (stray.inside ?? "") }));
    points.head = 5;
  } else full("head");
  for (const part of head.parts.filter((one) => one.unclosed)) {
    mark(`open-${part.from}`, "wrong", { from: part.from, to: Math.min(part.to, part.from + 40) }, t("<{name}> is never closed, so it swallows everything after it.", { name: part.name || "!--" }));
    points.head = Math.min(points.head, 2);
  }
  // Tags that stand in the body of the page. Structured data may.
  const below = end.why === "closed" || end.why === "body" ? late.filter((part) => head.body !== null && part.from >= head.body && !isJsonLd(part)) : [];
  if (below.length) points.head = Math.min(points.head, 3);
  for (const part of below.slice(0, 4)) mark(`below-${part.from}`, "wrong", range(part), t("This is in the body of the page. Most readers look for it only in the head."));
  for (const part of everything(head)) {
    // Inside straight quotation marks a curly one is part of the text.
    const curly = part.attributes.find(({ value, valueFrom }) => /^[“”„«»]/.test(value) && !/["']/.test(html.charAt(valueFrom - 1)));
    if (!curly) continue;
    points.head = Math.min(points.head, 5);
    mark(`curly-${part.from}`, "wrong", { from: curly.from, to: curly.to }, t("Curly quotation marks. HTML wants straight ones, or the value is cut at its first space."));
  }

  // The letters, the screen, the language
  const [charset] = charsets(head);
  if (!charset) gap("charset", '<meta charset="utf-8">', t("Without it, accents and emoji can turn into odd signs."));
  else if (!/utf-?8/i.test(attribute(charset, "charset") ?? attribute(charset, "content") ?? "")) {
    points.charset = 1;
    mark("charset", "doubt", range(charset), t("HTML knows only utf-8 today. Older encodings lose emoji and many letters."));
  } else if (new TextEncoder().encode(html.slice(0, charset.to)).length > 1024) {
    points.charset = 1;
    mark("charset", "doubt", range(charset), t("Too late: this has to come within the first 1024 bytes of the page."));
  } else full("charset");
  const [viewport] = metas(head, "viewport");
  if (!viewport?.value) gap("viewport", '<meta name="viewport" content="width=device-width, initial-scale=1">', t("Without it, phones show the page as a tiny desktop page."));
  else if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0*)?\s*(,|;|$)/i.test(viewport.value)) {
    points.viewport = 3;
    mark("viewport", "doubt", valueOf(viewport.part, "content"), t("This stops people from zooming in, and some of them need to."));
  } else full("viewport");
  const root = everything(head).find((part) => part.name === "html");
  if (!head.hasHtml) full("lang");
  else if (!head.lang?.trim()) {
    if (root) mark("lang", "wrong", range(root), t('No language. Write <html lang="en"> so that screen readers pronounce the page correctly.'));
  } else if (!isLanguageTag(head.lang)) {
    points.lang = 1;
    if (root) mark("lang", "doubt", valueOf(root, "lang"), t("This is not a language tag. Use a form such as en or en-GB."));
  } else {
    full("lang");
    if (root) mark("lang", "good", range(root), t("The language is set."));
  }

  // The title and the description
  const known: Value[] = titles(head);
  const title = known.find(({ value }) => value);
  if (!title) gap("title", "<title>…</title>", t("The most important line of all. Without it, search engines and tabs make something up."));
  else {
    full("title");
    const report = titleReport(title.value);
    const where = { from: title.part.textFrom, to: title.part.textTo };
    if (report.status === "long") {
      points.titleLength = 1;
      mark("title", "doubt", lostIn(html, where, report.lost), t("{width} pixels wide, and there is room for about 580. This part will probably be cut off.", { width: report.px }));
    } else if (report.status === "short") {
      points.titleLength = 2;
      mark("title", "doubt", where, t("Rather short. There is room to say what the page is about."));
    } else {
      full("titleLength");
      mark("title", "good", range(title.part), t("A title that fits: {width} pixels.", { width: report.px }));
    }
  }
  const described = metas(head, "description").find(({ value }) => value);
  if (!described) gap("description", '<meta name="description" content="…">', t("Search engines will pick some sentence from the page instead."));
  else {
    full("description");
    const report = descriptionReport(described.value);
    const where = valueOf(described.part, "content");
    if (report.status === "long") {
      points.descriptionLength = 2;
      mark("description", "doubt", lostIn(html, where, report.lost), t("{width} pixels wide. Results rarely show more than 920, so this part is lost.", { width: report.px }));
    } else if (report.status === "short") {
      points.descriptionLength = 2;
      mark("description", "doubt", where, t("Rather short. Search engines may replace it with text from the page."));
    } else {
      full("descriptionLength");
      mark("description", "good", range(described.part), t("A description that fits."));
    }
  }

  // The address and whether the page may be found
  const canonicals = links(head, "canonical");
  const canonical = canonicals.find(({ value }) => value);
  if (!canonical) gap("canonical", '<link rel="canonical" href="https://…">', t("Tells search engines which address counts when several lead to this page."));
  else if (isPrivateAddress(canonical.value)) mark("canonical", "wrong", valueOf(canonical.part, "href"), t("Only your own computer or network can reach this address."));
  else if (!isAbsoluteUrl(canonical.value)) {
    points.canonical = 2;
    mark("canonical", "doubt", valueOf(canonical.part, "href"), t("Write the full address, starting with https://."));
  } else if (/^http:/i.test(canonical.value)) {
    points.canonical = 4;
    mark("canonical", "doubt", valueOf(canonical.part, "href"), t("http:// is the address without encryption. Use https:// if the site has it."));
  } else if (parseUrl(canonical.value)?.hash) {
    points.canonical = 4;
    mark("canonical", "doubt", valueOf(canonical.part, "href"), t("The canonical URL contains a #fragment, which search engines ignore."));
  } else {
    full("canonical");
    // When another one says something else, no address counts for sure.
    if (canonicals.every(({ value }) => plainUrl(value) === plainUrl(canonical.value))) mark("canonical", "good", range(canonical.part), t("The address that counts."));
  }
  const robots = [...metas(head, "robots"), ...metas(head, "googlebot")];
  const hidden = robots.find(({ value }) => robotsRules([value]).some((rule) => /^(noindex|none)$/i.test(rule)));
  const over = robots.find(({ value }) => robotsRules([value]).some((rule) => /^unavailable_after\s*:/i.test(rule) && hasPassed(rule.slice(rule.indexOf(":") + 1).trim(), today)));
  if (hidden) mark("indexable", "wrong", valueOf(hidden.part, "content"), t("Keeps the page out of search results. Right for drafts, wrong for a page that should be found."));
  else if (over) mark("indexable", "wrong", valueOf(over.part, "content"), t("The last day has passed, so search engines drop the page."));
  else full("indexable");

  // Everything that may stand here only once
  const twice: { name: string; found: Value[] }[] = [
    { name: "<title>", found: known },
    { name: 'rel="canonical"', found: canonicals },
    { name: "charset", found: charsets(head).map((part) => ({ part, value: "" })) },
    // Several robots tags are allowed, their rules add up.
    ...["description", "viewport", "og:title", "og:description", "og:url", "og:type", "og:site_name", "og:locale", "twitter:card", "twitter:title", "twitter:description", "twitter:site", "twitter:creator"].map((name) => ({ name, found: metas(head, name) })),
  ].filter(({ found }) => found.length > 1);
  full("once");
  for (const { name, found } of twice) {
    const cost = Math.min(3, points.once);
    points.once -= cost;
    const before = marks.length;
    for (const { part } of found.slice(1)) mark(`twice-${name}-${part.from}`, "wrong", range(part), name === 'rel="canonical"' ? t("There is already a canonical address in line {line}. When two of them differ, Google may ignore both.", { line: found[0].part.line }) : t("“{name}” is already in line {line}. Most readers pick one of the two, usually the first.", { name, line: found[0].part.line }));
    marks[before].lost = cost;
  }

  // Link cards
  const og = (id: CheckId, name: string, text: string, tag = `<meta property="${name}" content="…">`) => {
    const found = metas(head, name).find(({ value }) => value);
    if (!found) gap(id, tag, text);
    return found;
  };
  if (og("ogTitle", "og:title", t("Link cards fall back to the title of the page, with everything that hangs on it."))) full("ogTitle");
  if (og("ogDescription", "og:description", t("Link cards show no text, or take the first one they find."))) full("ogDescription");
  const picture = metas(head, "og:image", "og:image:url", "og:image:secure_url").find(({ value }) => value);
  const [wide, tall] = ["og:image:width", "og:image:height"].map((name) => metas(head, name).find(({ value }) => /^[1-9]\d*$/.test(value)));
  // With several pictures nobody knows here whose size it is.
  const alone = metas(head, "og:image").length < 2;
  const below200 = alone && wide && tall ? [wide, tall].find(({ value }) => Number(value) < 200) : undefined;
  const large = metas(head, "twitter:card").some(({ value }) => value === "summary_large_image");
  const belowLarge = alone && large && wide && tall ? (Number(wide.value) < 600 ? wide : Number(tall.value) < 315 ? tall : undefined) : undefined;
  if (!picture) gap("ogImage", '<meta property="og:image" content="https://…">', metas(head, "twitter:image", "twitter:image:src").some(({ value }) => value) ? t("X and a few others read twitter:image. Most apps look for og:image and show no picture.") : t("Shared links will have no picture."));
  else {
    const where = valueOf(picture.part, "content");
    if (!isAbsoluteUrl(picture.value)) {
      points.ogImage = 2;
      mark("ogImage", "wrong", where, t("Link cards need the full address here, starting with https://."));
    } else if (isPrivateAddress(picture.value)) mark("ogImage", "wrong", where, t("Only your own computer or network can reach this address."));
    else if (isSvg(picture.value)) {
      points.ogImage = 3;
      mark("ogImage", "wrong", where, t("Link cards do not show SVG. Use a PNG or a JPEG."));
    } else if (/^http:/i.test(picture.value)) {
      points.ogImage = 8;
      mark("ogImage", "doubt", where, t("Some apps refuse pictures that do not come over https."));
    } else if (below200) {
      points.ogImage = 2;
      mark("ogImage", "wrong", valueOf(below200.part, "content"), t("The image is smaller than 200 × 200. Facebook does not take pictures below that size."));
    } else if (belowLarge) {
      points.ogImage = 8;
      mark("ogImage", "doubt", valueOf(belowLarge.part, "content"), t("The image is smaller than 600 × 315, so large cards may fall back to a small thumbnail."));
    } else {
      full("ogImage");
      mark("ogImage", "good", range(picture.part), t("A picture for link cards."));
    }
  }
  if (picture && !(wide && tall)) gap("ogImageSize", '<meta property="og:image:width" content="1200">', t("With the width and the height, the card can be drawn before the picture has arrived."));
  else if (picture) full("ogImageSize");
  if (picture && !metas(head, "og:image:alt", "twitter:image:alt").some(({ value }) => value)) gap("ogImageAlt", '<meta property="og:image:alt" content="…">', t("People who cannot see the picture hear nothing about it."));
  else if (picture) full("ogImageAlt");
  const shared = og("ogUrl", "og:url", t("Gathers likes and shares under one address."));
  if (shared) {
    if (!isAbsoluteUrl(shared.value) || isPrivateAddress(shared.value)) {
      points.ogUrl = 1;
      mark("ogUrl", "wrong", valueOf(shared.part, "content"), t("Write the full public address, starting with https://."));
    } else if (canonical && isAbsoluteUrl(canonical.value) && plainUrl(canonical.value) !== plainUrl(shared.value)) {
      points.ogUrl = 1;
      mark("ogUrl", "doubt", valueOf(shared.part, "content"), t("Not the same address as the canonical one in line {line}.", { line: canonical.part.line }));
    } else full("ogUrl");
  }
  if (og("ogType", "og:type", t("Everybody assumes website when it is missing."))) full("ogType");
  if (og("siteName", "og:site_name", t("The name of the site, shown above the title on many cards."))) full("siteName");
  const card = metas(head, "twitter:card").find(({ value }) => value);
  if (!card) gap("card", '<meta name="twitter:card" content="summary_large_image">', t("Asks X and others for the large picture."));
  else if (!/^(summary|summary_large_image|app|player)$/.test(card.value)) {
    points.card = 1;
    mark("card", "wrong", valueOf(card.part, "content"), t("Not a kind of card. Use summary or summary_large_image."));
  } else full("card");
  for (const { part } of metas(head, "og:title", "og:description", "og:image", "og:url", "og:type").filter(({ part }) => attribute(part, "property") === null)) mark(`name-${part.from}`, "doubt", range(part), t("Open Graph tags are written with property, not with name. Some readers skip this one."));

  const icons = [...links(head, "icon"), ...links(head, "apple-touch-icon")].filter(({ value }) => value);
  if (!icons.length) gap("icon", '<link rel="icon" href="/favicon.ico">', t("Browsers look for /favicon.ico on their own, but naming it avoids a guess."));
  else full("icon");

  // Structured data
  const blocks = jsonBlocks(head);
  if (!blocks.length) gap("data", '<script type="application/ld+json">…</script>', t("Says in a form for machines what the page is: a recipe, an event, a product."));
  else {
    points.data = weights.data;
    for (const { part, text } of blocks) {
      const fault = jsonFault(text);
      if (fault) {
        const at = part.textFrom + fault.at;
        points.data = 0;
        mark(`data-${part.from}`, "wrong", { from: at, to: at + 1 }, `${faultText(fault.fault)} ${t("Search engines skip the whole block.")}`);
        continue;
      }
      const nodes = nodesOf(JSON.parse(text));
      const wrong = nodes.flatMap((node) => checkNode(node).filter(({ level }) => level !== "tip"));
      if (wrong.length) {
        points.data = Math.min(points.data, wrong.some(({ level }) => level === "error") ? 2 : 4);
        wrong.slice(0, 4).forEach((one, index) => mark(`data-${part.from}-${index}`, one.level === "error" ? "wrong" : "doubt", placeOf(part, one.path), one.text));
      } else if (nodes.some((node) => familyOf(node))) mark(`data-${part.from}`, "good", range({ ...part, to: Math.min(part.to, part.textFrom) }), t("Structured data for {type}. Nothing required is missing.", { type: nodes.flatMap(typesOf).filter(Boolean).slice(0, 3).join(", ") }));
    }
  }

  // Leftovers that cost nothing
  const locale = metas(head, "og:locale").find(({ value }) => value);
  if (locale && !/^[a-z]{2,3}_[A-Z]{2}$/.test(locale.value)) mark("locale", "doubt", valueOf(locale.part, "content"), t('The Open Graph locale should look like en_US (language_TERRITORY), not "{locale}".', { locale: locale.value }));
  else if (locale && head.lang && isLanguageTag(head.lang) && !sameLanguage(head.lang, locale.value)) mark("locale", "doubt", valueOf(locale.part, "content"), t("The language ({lang}) and the Open Graph locale ({locale}) point to different languages.", { lang: head.lang.trim(), locale: locale.value }));
  for (const { part } of metas(head, "keywords")) mark(`keywords-${part.from}`, "doubt", range(part), t("Google does not use this tag."));
  for (const { part, value } of links(head, "alternate")) {
    const lang = attribute(part, "hreflang");
    if (lang === null) continue;
    const fault = languageFault(lang);
    if (fault) mark(`language-${part.from}`, "doubt", valueOf(part, "hreflang"), fault.text);
    else if (!isAbsoluteUrl(value)) mark(`language-${part.from}`, "doubt", valueOf(part, "href"), t("Links to other languages need the full address, starting with https://."));
  }

  const score = Object.values(points).reduce((sum, one) => sum + one, 0);
  // Every missing point stands beside one of the remarks, so that a reader can add them up.
  for (const id of Object.keys(weights) as CheckId[]) {
    if (id === "once") continue;
    const at = gaps.find((one) => one.id === id) ?? marks.find((one) => one.tone !== "good" && checkOf(one.id) === id) ?? gaps.find((one) => one.id === partOf[id]);
    if (at) at.lost += weights[id] - points[id];
  }
  const lost = new Set(below.map((part) => part.from));
  marks.splice(0, marks.length, ...marks.filter(({ tone, from }) => tone !== "good" || !lost.has(from)));
  marks.sort((a, b) => a.from - b.from || a.to - b.to);
  return { head, marks, gaps, points, score, verdict: verdictOf(score, [...marks.filter(({ tone }) => tone !== "good"), ...gaps]) };
}

/** The sentence under the mark. It says "nothing" and "small" only when that is true of every remark. */
function verdictOf(score: number, left: readonly { id: string; lost: number }[]): string {
  if (!left.length) return t("Nothing to correct.");
  // A page does well without structured data. Whatever else costs five points keeps a reader from something.
  const small = left.every(({ id, lost }) => lost < 5 || id === "data");
  if (score >= 85 && small) return t("Very good. Only small things are left.");
  return score >= 70 ? t("Good, with gaps.") : score >= 50 ? t("It works, but much gets lost on the way.") : t("See me after class.");
}

/** Where the part of a text stands that has no room. Spaces and entities may be written differently in the source. */
function lostIn(html: string, where: { from: number; to: number }, lost: string): { from: number; to: number } {
  const source = html.slice(where.from, where.to);
  const word = lost.trim().split(/\s+/)[0] ?? "";
  const at = word ? source.lastIndexOf(lost.trim()) : -1;
  if (at >= 0) return { from: where.from + at, to: where.to };
  const pattern = lost.trim().split(/\s+/).map((one) => one.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/&|<|>|"|'/g, "(?:[&<>\"']|&\\w+;|&#\\w+;)")).join("\\s+");
  const found = pattern ? source.search(new RegExp(`${pattern}\\s*$`)) : -1;
  return found >= 0 ? { from: where.from + found, to: where.to } : where;
}

/** The name of the field in the JSON, or the type when the field is missing. */
function placeOf(part: Found, path: string): { from: number; to: number } {
  const names = [...path.split(".").filter((one) => !/^\d+$/.test(one)).reverse(), "@type"];
  for (const name of names) {
    const at = part.text.indexOf(`"${name}"`);
    if (at >= 0) {
      const line = part.text.indexOf("\n", at);
      return { from: part.textFrom + at, to: part.textFrom + (line < 0 ? part.text.length : line) };
    }
  }
  return range({ ...part, to: Math.min(part.to, part.textFrom) });
}

export const strandOf = (part: Part): Strand | null => {
  if (part.name === "title") return "title";
  const name = (attribute(part, "property") ?? attribute(part, "name") ?? attribute(part, "rel") ?? "").toLowerCase();
  if (/title$/.test(name)) return "title";
  if (/description$/.test(name)) return "text";
  if (/^(canonical|og:url|alternate)$/.test(name)) return "address";
  if (/image/.test(name)) return "picture";
  return null;
};

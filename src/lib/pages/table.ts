// Many pages at once: a table from a spreadsheet, checked line by line and turned into tags for each page.
import { plural, t } from "@/i18n";
import { letterOf, readTable } from "@/lib/files/csv";
import { namer } from "@/lib/files/zip";
import { descriptionReport, type LengthReport, titleReport } from "@/lib/meta/lengths";
import { outputOf, type OutputId } from "@/lib/meta/outputs";
import { renderSitemapXml } from "@/lib/meta/files";
import { effective } from "@/lib/meta/tags";
import type { Project } from "@/lib/meta/types";
import { isAbsoluteUrl, isPrivateAddress, isSvg, originOf, parseUrl, plainUrl, resolveUrl } from "@/lib/meta/url";
import { oneLine } from "@/lib/text/measure";

export type Column = "title" | "description" | "url" | "image" | "alt";
export const columns: readonly { id: Column; name: string }[] = [
  { id: "title", name: "Title" },
  { id: "description", name: "Description" },
  { id: "url", name: "Address" },
  { id: "image", name: "Picture" },
  { id: "alt", name: "Alt text" },
];

export type PageRow = { id: number } & Record<Column, string>;
export type Pages = { rows: PageRow[]; next: number };

export const mostPages = 2000;

const guesses: Record<Column, RegExp> = {
  title: /^(page |seo |meta |html )?(title|titel|titre|título|titolo|заголовок|标题|標題|タイトル|제목|başlık|judul|tiêu đề|शीर्षक|عنوان|العنوان|name|name der seite|headline)( tag)?( 1)?$/iu,
  description: /^(seo |meta |page )?(description|desc|beschreibung|descripción|descrição|descrizione|omschrijving|opis|описание|опис|描述|説明|설명|açıklama|deskripsi|mô tả|विवरण|الوصف|تفصیل|বিবরণ)( tag)?( 1)?$/iu,
  url: /^(url|address|adresse|page|link|path|slug|canonical( link element)?( 1)?|permalink|loc|dirección|endereço|indirizzo|adres|адрес|адреса|网址|アドレス|주소|العنوان الإلكتروني|top pages|landing page)$/iu,
  image: /^(og:?image|image|picture|bild|imagen|immagine|imagem|afbeelding|obraz|изображение|зображення|图片|画像|이미지|resim|gambar|hình ảnh|चित्र|صورة|تصویر|ছবি|thumbnail|featured image|image url|image src)$/iu,
  alt: /^(alt|alt ?text|image alt( text)?|alternativtext|texto alternativo|texte alternatif|testo alternativo)$/iu,
};

export type Sheet = { head: string[]; rows: string[][]; map: Record<Column, number> };

/** Reads the text of a table and finds out which column holds what. -1 means there is none. */
export function readSheet(text: string): Sheet {
  const { head, rows } = readTable(text);
  const map = Object.fromEntries(columns.map(({ id }) => [id, head.findIndex((name) => guesses[id].test(name.trim()))])) as Record<Column, number>;
  const free = (at: number) => !Object.values(map).includes(at);
  const unnamed = head.every((name, at) => name === letterOf(at));
  const share = (at: number, test: (cell: string) => boolean) => rows.filter((row) => row[at] && test(row[at])).length / Math.max(1, rows.filter((row) => row[at]).length);
  if (map.image < 0) map.image = head.findIndex((_, at) => free(at) && share(at, (cell) => /\.(png|jpe?g|webp|gif|avif)([?#]|$)/i.test(cell)) > 0.6);
  if (map.url < 0) map.url = head.findIndex((_, at) => free(at) && share(at, (cell) => isAbsoluteUrl(cell) || /^\/\S*$/.test(cell)) > 0.6);
  if (unnamed) {
    // Without headings the shorter texts are titles and the longer ones descriptions.
    const texts = head.map((_, at) => at).filter((at) => free(at) && share(at, (cell) => /\s/.test(cell)) > 0.3);
    const long = (at: number) => rows.reduce((sum, row) => sum + (row[at]?.length ?? 0), 0);
    texts.sort((a, b) => long(a) - long(b));
    if (map.title < 0 && texts.length) map.title = texts[0];
    if (map.description < 0 && texts.length > 1) map.description = texts.at(-1) as number;
    if (map.title < 0) map.title = head.findIndex((_, at) => free(at));
  }
  return { head, rows, map };
}

export const rowsFrom = ({ rows, map }: Sheet, next = 1): Pages => {
  const list = rows
    .map((row) => Object.fromEntries(columns.map(({ id }) => [id, map[id] < 0 ? "" : oneLine(row[map[id]] ?? "")])) as Record<Column, string>)
    .filter((row) => columns.some(({ id }) => row[id]))
    .slice(0, mostPages);
  return { rows: list.map((row, index) => ({ id: next + index, ...row })), next: next + list.length };
};

export type RowFinding = { column: Column; level: "error" | "warn"; text: string };
export type RowReport = { id: number; title: number; description: number; findings: RowFinding[] };

type Measured = Pick<LengthReport, "status" | "px" | "lost">;
/** Measuring takes the longest. While somebody types, all pages but one keep their numbers. */
const measured = new WeakMap<PageRow, { title: Measured; description: Measured }>();
function measure(row: PageRow) {
  const known = measured.get(row) ?? { title: titleReport(row.title), description: descriptionReport(row.description) };
  measured.set(row, known);
  return known;
}

/** Checks every page by itself and against all the others. */
export function checkPages(rows: readonly PageRow[], base: Project): RowReport[] {
  const urls = rows.map((row) => fullAddress(row.url, base));
  /** For every page the number of another one that says the same, or undefined. */
  const twinsOf = (words: string[]) => {
    const seen = new Map<string, [first: number, second?: number]>();
    words.forEach((key, index) => {
      const before = seen.get(key);
      if (!before) seen.set(key, [index + 1]);
      else before[1] ??= index + 1;
    });
    return words.map((key, index) => (key ? seen.get(key)?.find((one) => one !== index + 1) : undefined));
  };
  const titles = twinsOf(rows.map((row) => row.title.trim().toLowerCase()));
  const descriptions = twinsOf(rows.map((row) => row.description.trim().toLowerCase()));
  const addresses = twinsOf(rows.map((row, index) => plainUrl(urls[index]) || row.url.trim()));
  return rows.map((row, index) => {
    const findings: RowFinding[] = [];
    const add = (column: Column, level: RowFinding["level"], text: string) => findings.push({ column, level, text });
    const { title, description } = measure(row);
    if (title.status === "empty") add("title", "error", t("The title is missing."));
    else if (title.status === "long") add("title", "warn", t("{width} pixels wide, with room for about 580. Lost: “{lost}”.", { width: title.px, lost: title.lost }));
    const twin = titles[index];
    if (twin) add("title", "error", t("The same title as page {number}.", { number: twin }));
    if (description.status === "empty") add("description", "warn", t("The description is missing."));
    else if (description.status === "long") add("description", "warn", t("{width} pixels wide, with room for about 920.", { width: description.px }));
    const echo = descriptions[index];
    if (echo) add("description", "warn", t("The same description as page {number}.", { number: echo }));
    if (!row.url.trim()) add("url", "warn", t("The address is missing, so the canonical link is left out."));
    else if (!urls[index]) add("url", "error", t("Not a full address. Start it with https://, or give the address of the site above."));
    else if (isPrivateAddress(urls[index])) add("url", "error", t("Only your own computer or network can reach this address."));
    const double = addresses[index];
    if (double) add("url", "error", t("The same address as page {number}.", { number: double }));
    if (row.image.trim() && !fullAddress(row.image, base)) add("image", "warn", t("Link cards need the full address of the picture, starting with https://."));
    else if (isSvg(row.image)) add("image", "warn", t("SVG is not accepted as a social image by most platforms. Export it as PNG or JPEG."));
    return { id: row.id, title: title.px, description: description.px, findings };
  });
}

/** `/about` together with the address of the site. */
export const fullAddress = (value: string, base: Project): string => resolveUrl(value, originOf(base.meta.canonical));

/** The current project with the words of one page. What belongs to a single page is not carried over. */
export function projectOf(row: PageRow, base: Project): Project {
  const { meta } = base;
  const image = row.image.trim() ? fullAddress(row.image, base) || row.image.trim() : meta.ogImage;
  const own = !row.image.trim();
  return {
    ...base,
    exampleFields: [],
    meta: {
      ...meta,
      title: row.title,
      description: row.description,
      canonical: fullAddress(row.url, base) || row.url.trim(),
      ogTitle: "",
      ogDescription: "",
      ogImage: image,
      ogImageAlt: row.alt || (own ? meta.ogImageAlt : ""),
      ogImageWidth: own ? meta.ogImageWidth : "",
      ogImageHeight: own ? meta.ogImageHeight : "",
      articlePublished: "",
      articleModified: "",
      articleSection: "",
      articleTags: "",
      ogType: meta.ogType === "website" || meta.ogType === "article" ? meta.ogType : "website",
    },
    schema: { ...base.schema, inHead: false },
    languages: { items: [], fallback: "" },
  };
}

/** A file for each page, named after its address: `/shop/tea/` becomes `shop-tea.html`. */
export function pageFiles(rows: readonly PageRow[], base: Project, format: OutputId, today: string): { name: string; text: string }[] {
  const output = outputOf(format);
  const ending = output.file.slice(output.file.lastIndexOf(".") + 1);
  const name = namer();
  const files = rows.map((row) => {
    const path = parseUrl(fullAddress(row.url, base))?.pathname.replace(/\/index\.\w+$/, "/").replace(/\.\w+$/, "") ?? "";
    let readable = path;
    try {
      readable = decodeURIComponent(path);
    } catch {
      // A broken address keeps its signs.
    }
    return { name: name(readable.replace(/^\/|\/$/g, "").replaceAll("/", "-") || (path ? "home" : row.title), ending, "page"), text: output.render(projectOf(row, base), today) };
  });
  const addresses = rows.map((row) => fullAddress(row.url, base)).filter(Boolean);
  if (addresses.length) files.push({ name: "sitemap.xml", text: renderSitemapXml({ ...base, files: { ...base.files, sitemapUrls: addresses.join("\n"), lastmod: false, changefreq: "" } }, today) });
  return files;
}

/** All pages in one JSON file, for a generator or a content system. */
export function pagesJson(rows: readonly PageRow[], base: Project): string {
  return `${JSON.stringify(
    rows.map((row) => {
      const project = projectOf(row, base);
      const e = effective(project.meta);
      return { url: e.url, title: e.title, description: e.description, image: e.image, imageAlt: e.imageAlt, siteName: project.meta.siteName, lang: project.meta.lang, head: outputOf("html").render(project, "") };
    }),
    null,
    2,
  )}\n`;
}

const cell = (value: string): string => (/[",\n\r;\t]/.test(value) || /^\s|\s$/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);
/** The table itself, to go back into a spreadsheet. A text that a spreadsheet would run as a formula gets a mark in front. */
export const pagesCsv = (rows: readonly PageRow[]): string => `\ufeff${[columns.map(({ id }) => id), ...rows.map((row) => columns.map(({ id }) => (/^[=+@-]/.test(row[id]) ? `'${row[id]}` : row[id])))].map((line) => line.map(cell).join(",")).join("\r\n")}\r\n`;

export const pagesCount = (count: number): string => plural(count, "{count} page", "{count} pages");

/** Invented pages with the usual mistakes, to try it out. */
export const samplePages = `Title,Description,URL,Image
"The Museum of Lost Umbrellas | Open Daily","Four thousand umbrellas that somebody left on a train. Find yours, or adopt one that nobody came back for. Open daily from ten to six.",https://umbrellas.example.com/,https://umbrellas.example.com/img/hall.jpg
"Opening Hours, Prices, Directions and What to Do When It Rains on the Way Here | Museum of Lost Umbrellas","Open daily from ten to six, and longer when it rains.",https://umbrellas.example.com/visit/,https://umbrellas.example.com/img/door.jpg
"Report a Lost Umbrella","Tell us the colour, the train and what the weather was like. We answer within a week, and we never ask why you left it.",https://umbrellas.example.com/lost/,
"Report a Lost Umbrella","Tell us the colour, the train and what the weather was like. We answer within a week, and we never ask why you left it.",https://umbrellas.example.com/lost-2/,
"The Umbrella That Went to Vienna and Back","In 1974 it left on the night train alone. This is the postcard it seems to have sent.",https://umbrellas.example.com/stories/vienna/,/img/vienna.jpg
"","A shop with ponchos.",https://umbrellas.example.com/shop/,https://umbrellas.example.com/img/shop.jpg
`;

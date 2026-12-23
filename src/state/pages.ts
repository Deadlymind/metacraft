// The list of pages that is open in the table, and how it comes back from a draft.
import { withMeta } from "@/lib/meta/edit";
import { localeFor } from "@/lib/meta/audit";
import { emptyProject, type Project } from "@/lib/meta/types";
import { type Column, columns, mostPages, type PageRow, readSheet, rowsFrom, samplePages } from "@/lib/pages/table";

/** What all pages have in common. */
export type SiteSettings = { address: string; name: string; lang: string };
export type PageList = { rows: PageRow[]; next: number; site: SiteSettings };

export const firstList: PageList = { ...rowsFrom(readSheet(samplePages)), site: { address: "https://umbrellas.example.com", name: "Museum of Lost Umbrellas", lang: "en" } };

/** The settings as a page of its own, so that every export is written by the same code as in the generator. */
export const baseOf = ({ address, name, lang }: SiteSettings): Project => withMeta(emptyProject(), { canonical: address.trim(), siteName: name, lang: lang.trim(), locale: localeFor(lang) });

const { site: museum } = firstList;

/** A list that replaces another one brings its own site along. What was only said about the example goes with it. */
export function siteFor(now: SiteSettings, rows: readonly PageRow[], lang: string): SiteSettings {
  const origin = rows.map(({ url }) => /^https?:\/\/[^/]+/i.exec(url.trim())?.[0]).find(Boolean);
  const example = now.name === museum.name || now.address === museum.address;
  return { address: origin ?? (now.address === museum.address ? "" : now.address), name: now.name === museum.name ? "" : now.name, lang: example ? lang : now.lang };
}

/** What the settings still say about the example, once none of its pages is in the list any more. */
export function leftOf({ rows, site }: PageList): string[] {
  if (rows.some(({ url }) => url.startsWith(museum.address))) return [];
  return [museum.address, museum.name].filter((value) => value === site.address || value === site.name);
}
export const withoutLeft = (list: PageList): PageList => ({ ...list, site: { ...list.site, address: list.site.address === museum.address ? "" : list.site.address, name: list.site.name === museum.name ? "" : list.site.name } });

export function coerceList(value: unknown): PageList {
  const raw = (value && typeof value === "object" ? value : {}) as Partial<Record<keyof PageList, unknown>>;
  const word = (one: unknown) => (typeof one === "string" ? one : "");
  const rows = (Array.isArray(raw.rows) ? raw.rows : [])
    .filter((one): one is Record<string, unknown> => Boolean(one) && typeof one === "object")
    .slice(0, mostPages)
    .map((one, index) => ({ id: index + 1, ...(Object.fromEntries(columns.map(({ id }) => [id, word(one[id])])) as Record<Column, string>) }));
  const site = (raw.site && typeof raw.site === "object" ? raw.site : {}) as Record<string, unknown>;
  return { rows, next: rows.length + 1, site: { address: word(site.address), name: word(site.name), lang: typeof site.lang === "string" ? site.lang : "en" } };
}

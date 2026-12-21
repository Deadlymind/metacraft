import { plural, t } from "@/i18n";

/**
 * Approximate rendered width of text, used for the length meters and the preview truncation.
 * Search results are set in Arial-like faces, so widths are measured with a canvas when one is
 * available and estimated from average glyph widths otherwise (during the static build).
 */

export const TITLE_FONT_PX = 20;
export const DESCRIPTION_FONT_PX = 14;

/** Commonly quoted cut-off points. Search engines change these, so treat them as guidance. */
export const limits = {
  title: { px: 580, chars: 60, minChars: 30 },
  description: { px: 920, mobilePx: 680, chars: 160, mobileChars: 120, minChars: 70 },
};

let context: CanvasRenderingContext2D | null | undefined;

function getContext(): CanvasRenderingContext2D | null {
  if (context !== undefined) return context;
  if (typeof document === "undefined") return null;
  context = document.createElement("canvas").getContext("2d");
  return context;
}

const NARROW = new Set("iIl.,:;|!'`ftjr()[]{} ");
const WIDE = new Set("mwMW@%—");

function estimate(text: string, fontPx: number): number {
  let em = 0;
  for (const ch of text) {
    if (NARROW.has(ch)) em += 0.3;
    else if (WIDE.has(ch)) em += 0.86;
    else if (ch >= "A" && ch <= "Z") em += 0.68;
    else if (ch.charCodeAt(0) > 0x2e80) em += 1;
    else em += 0.54;
  }
  return em * fontPx;
}

export function textWidth(text: string, fontPx: number): number {
  if (!text) return 0;
  const ctx = getContext();
  if (!ctx) return Math.round(estimate(text, fontPx));
  ctx.font = `${fontPx}px Arial, Helvetica, sans-serif`;
  return Math.round(ctx.measureText(text).width);
}

/** Cuts text at a word boundary so it fits `maxPx`, adding an ellipsis when it was cut. */
export function truncateToWidth(text: string, fontPx: number, maxPx: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (textWidth(clean, fontPx) <= maxPx) return clean;
  const ellipsis = " …";
  let lo = 0;
  let hi = clean.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (textWidth(clean.slice(0, mid) + ellipsis, fontPx) <= maxPx) lo = mid;
    else hi = mid - 1;
  }
  let cut = clean.slice(0, lo);
  // Never end on half an emoji.
  if (/[\uD800-\uDBFF]$/.test(cut)) cut = cut.slice(0, -1);
  const lastSpace = cut.lastIndexOf(" ");
  // Back up to the previous space only when the cut falls inside a word, not when it ends exactly on one.
  if (clean[cut.length] !== " " && lastSpace > lo * 0.6) cut = cut.slice(0, lastSpace);
  return `${cut.replace(/[\s,;:.\-–—]+$/, "")}${ellipsis}`;
}

export type LengthStatus = "empty" | "short" | "good" | "long";

export interface LengthReport {
  chars: number;
  px: number;
  status: LengthStatus;
  message: string;
}

export function characterCount(count: number): string {
  return plural(count, "{count} character", "{count} characters");
}

export function titleReport(text: string): LengthReport {
  const clean = text.trim();
  const chars = [...clean].length;
  const px = textWidth(clean, TITLE_FONT_PX);
  if (chars === 0) return { chars, px, status: "empty", message: t("Add a title. It is the headline of the search result.") };
  if (px > limits.title.px) return { chars, px, status: "long", message: t("About {width}px too wide: the end will probably be cut off in search results.", { width: px - limits.title.px }) };
  // Short only when it is also narrow: Chinese, Japanese and Korean titles fill the line with few characters.
  if (chars < limits.title.minChars && px < limits.title.px / 2) return { chars, px, status: "short", message: t("Quite short. There is room to say what the page is about.") };
  return { chars, px, status: "good", message: t("Fits on one line in search results.") };
}

export function descriptionReport(text: string): LengthReport {
  const clean = text.trim();
  const chars = [...clean].length;
  const px = textWidth(clean, DESCRIPTION_FONT_PX);
  const l = limits.description;
  if (chars === 0) return { chars, px, status: "empty", message: t("Add a description. Without one, search engines pick their own snippet.") };
  if (px > l.px) return { chars, px, status: "long", message: t("Longer than desktop results usually show. Put the important part first.") };
  if (chars < l.minChars && px < l.px / 2) return { chars, px, status: "short", message: t("Quite short. Search engines may replace it with text from the page.") };
  if (px > l.mobilePx) return { chars, px, status: "good", message: t("Fits desktop results. Mobile results will cut it a little earlier.") };
  return { chars, px, status: "good", message: t("Fits desktop and mobile results.") };
}

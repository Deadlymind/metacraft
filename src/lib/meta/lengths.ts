// How much of a title and a description a search result has room for.
import { plural, t } from "@/i18n";
import { countLetters, cutAtWord, oneLine, startOf, widthOf } from "@/lib/text/measure";

/** Search results are set in Arial at these sizes. */
export const type = { title: 20, description: 14 } as const;

/**
 * Where results are usually cut, in pixels. Google only says that it cuts to fit the device, so
 * these are measured values that change from time to time, not rules.
 */
export const room = { title: 580, description: 920, phoneDescription: 680 } as const;

/** With fewer letters a text can hardly say what is on the page. There is no smallest length that search engines ask for. */
const few = { title: 20, description: 50 };

export type LengthStatus = "empty" | "short" | "good" | "long";
export type LengthReport = { chars: number; px: number; status: LengthStatus; message: string; lost: string };

export const characterCount = (count: number): string => plural(count, "{count} character", "{count} characters");

export function titleReport(text: string): LengthReport {
  const clean = oneLine(text);
  const chars = countLetters(clean);
  const px = Math.round(widthOf(clean, type.title));
  const report = (status: LengthStatus, message: string, lost = ""): LengthReport => ({ chars, px, status, message, lost });
  if (!chars) return report("empty", t("Add a title. It is the headline of the search result."));
  if (px > room.title) return report("long", t("About {width}px too wide: the end will probably be cut off in search results.", { width: px - room.title }), cutAtWord(clean, type.title, room.title).lost);
  // Short only when it is also narrow: Chinese, Japanese and Korean titles fill the line with few characters.
  if (chars < few.title && px < room.title / 3) return report("short", t("Quite short. There is room to say what the page is about."));
  return report("good", t("Fits on one line in search results."));
}

export function descriptionReport(text: string): LengthReport {
  const clean = oneLine(text);
  const chars = countLetters(clean);
  const px = Math.round(widthOf(clean, type.description));
  const report = (status: LengthStatus, message: string, lost = ""): LengthReport => ({ chars, px, status, message, lost });
  if (!chars) return report("empty", t("Add a description. Without one, search engines pick their own snippet."));
  if (px > room.description) return report("long", t("Longer than desktop results usually show. Put the important part first."), cutAtWord(clean, type.description, room.description).lost);
  if (chars < few.description && px < room.description / 3) return report("short", t("Quite short. Search engines may replace it with text from the page."));
  if (px > room.phoneDescription) return report("good", t("Fits desktop results. Mobile results will cut it a little earlier."));
  return report("good", t("Fits desktop and mobile results."));
}

/** The title without the name of the site at its end or start: "Cats | Small Regrets" becomes "Cats". */
export function withoutSiteName(title: string, siteName: string): string {
  const name = oneLine(siteName).toLowerCase();
  const parts = oneLine(title).split(/\s+[|–—·•:»›-]\s+/);
  if (!name || parts.length < 2) return "";
  const clean = oneLine(title);
  if (parts.at(-1)?.toLowerCase() === name) return clean.slice(0, clean.length - (parts.at(-1) as string).length).replace(/\s*[|–—·•:»›-]\s*$/, "");
  if (parts[0].toLowerCase() === name) return clean.slice(parts[0].length).replace(/^\s*[|–—·•:»›-]\s*/, "");
  return "";
}

/** A title or a description that fits. The label says where it is cut when that is after some word and not at the end of a sentence. */
export function shortened(text: string, kind: keyof typeof type): { text: string; torn: boolean; label: string } {
  const start = startOf(text, type[kind], room[kind]);
  const last = Array.from(start.text.slice(start.text.lastIndexOf(" ") + 1));
  const word = last.length > 24 ? `…${last.slice(-20).join("")}` : last.join("");
  return { ...start, label: start.torn ? t("Cut it after “{word}”", { word }) : t("Shorten it to fit") };
}

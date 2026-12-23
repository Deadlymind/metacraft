// What each of the five readers gets to see of one page. The home page, the workspace and the tests all ask here.
import { locale, plural, t } from "@/i18n";
import { type Cut, cutAtEdge, cutAtLines, cutAtWord } from "@/lib/text/measure";
import { room, type } from "@/lib/meta/lengths";
import { buildOne } from "@/lib/schema/build";
import { checkNode } from "@/lib/schema/check";
import { isRealDate } from "@/lib/meta/values";
import { effective } from "@/lib/meta/tags";
import type { Project, SchemaKind } from "@/lib/meta/types";
import { breadcrumbPath, displayHost } from "@/lib/meta/url";

export type ReaderId = "search" | "chat" | "feed" | "tab" | "voice";
export const readers: readonly { id: ReaderId; name: string }[] = [
  { id: "search", name: "Search engine" },
  { id: "tab", name: "Browser tab" },
  { id: "chat", name: "Chat" },
  { id: "feed", name: "Feed" },
  { id: "voice", name: "Screen reader" },
];

/** Sizes of the drawings in pixels. Text is set in Arial at these sizes, so that it is as wide as it was measured. */
export const sizes = {
  search: { title: type.title, text: type.description, wide: 600 },
  phone: { title: 18, text: type.description, wide: 326, lines: 2 },
  chat: { title: 15, text: 13, wide: 236, lines: 2, small: 150 },
  feed: { title: 16, text: 13, wide: 262, lines: 2, small: 172 },
  tab: { title: 13, wide: 172 },
  bookmark: { title: 13, wide: 128 },
} as const;

/** What structured data may add to a result. The search engine decides whether it does. */
export type Extra = { stars: number | null; facts: string[] };

export type Reading = {
  search: { site: string; trail: string[]; title: Cut; description: Cut; hidden: boolean; extra: Extra };
  phone: { title: Cut; description: Cut };
  chat: { host: string; title: Cut; description: Cut; large: boolean };
  feed: { host: string; title: Cut; large: boolean };
  tab: { title: Cut; bookmark: Cut };
  voice: { title: string; alt: string; picture: boolean };
  lang: string;
};

/** The data of a kind that is switched on and has nothing in it that would keep it from being shown. */
function sound(project: Project, kind: SchemaKind): Record<string, unknown> | null {
  if (!project.schema[kind].on || !project.schema.inHead) return null;
  const data = buildOne(project, kind)?.data;
  return data && !checkNode(data).some(({ level }) => level === "error") ? data : null;
}

const day = (value: string, lang: string): string => {
  if (!isRealDate(value)) return "";
  // The day and the hour as they were written, whatever clock this device follows.
  const [date, time] = value.split("T");
  const [year, month, at] = date.split("-").map(Number);
  const [hour, minute] = (time ?? "0:0").split(":").map(Number);
  return new Intl.DateTimeFormat(lang, { dateStyle: "medium", ...(time ? { timeStyle: "short" as const } : {}), timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, at, hour, minute)));
};
const money = (price: string, currency: string, lang: string): string => {
  try {
    return new Intl.NumberFormat(lang, { style: "currency", currency }).format(Number(price));
  } catch {
    return `${price} ${currency}`;
  }
};
const stock: Record<string, string> = { InStock: "In stock", LimitedAvailability: "Few left", OutOfStock: "Out of stock", SoldOut: "Sold out", PreOrder: "Preorder", BackOrder: "Backorder", OnlineOnly: "Online only", InStoreOnly: "In the shop only", Discontinued: "Discontinued" };

function extraOf(project: Project, lang: string): Extra {
  const { product, recipe, event } = project.schema;
  const rated = (form: { ratingValue: string; reviewCount: string }) => (form.ratingValue.trim() && form.reviewCount.trim() ? Number(form.ratingValue) : null);
  const votes = (form: { ratingValue: string; reviewCount: string }) => (rated(form) === null ? [] : [t("{value} from {count} reviews", { value: form.ratingValue.trim(), count: form.reviewCount.trim() })]);
  if (sound(project, "product")) return { stars: rated(product), facts: [...votes(product), ...(product.price.trim() ? [money(product.price, product.currency, lang)] : []), ...(stock[product.availability] ? [t(stock[product.availability])] : [])] };
  if (sound(project, "recipe")) {
    const minutes = Number(recipe.prepMinutes || 0) + Number(recipe.cookMinutes || 0);
    return { stars: rated(recipe), facts: [...votes(recipe), ...(minutes ? [t("{count} min", { count: minutes })] : []), ...(recipe.calories.trim() ? [t("{count} calories", { count: recipe.calories.trim() })] : [])] };
  }
  if (sound(project, "event")) return { stars: null, facts: [day(event.startDate, lang), event.placeName || event.city].filter(Boolean) };
  return { stars: null, facts: [] };
}

/** The names of a breadcrumb trail, which stand in for the parts of the address. */
const crumbsOf = (project: Project): string[] | null => (sound(project, "breadcrumbs") ? project.schema.breadcrumbs.items.slice(0, -1).map(({ name }) => name.trim()).filter(Boolean) : null);

/** The lines of a description: first cut where a search engine cuts it, then set line by line. */
function paragraph(text: string, width: number, wide: number): Cut {
  const cut = cutAtWord(text, type.description, width);
  return { ...cut, lines: cutAtLines(cut.lines[0] ?? "", type.description, wide, 9).lines };
}

export function readingOf(project: Project, lang = locale()): Reading {
  const { meta } = project;
  const e = effective(meta);
  const host = displayHost(e.url);
  const large = meta.twitterCard === "summary_large_image";
  const wide = (size: { wide: number; small: number }) => (large ? size.wide : size.small);
  return {
    search: {
      site: meta.siteName.trim() || host,
      trail: host ? [host, ...(crumbsOf(project) ?? breadcrumbPath(e.url))] : [],
      title: cutAtWord(e.title, sizes.search.title, room.title),
      description: paragraph(e.description, room.description, sizes.search.wide),
      hidden: !meta.robotsIndex,
      extra: extraOf(project, lang),
    },
    phone: { title: cutAtLines(e.title, sizes.phone.title, sizes.phone.wide, sizes.phone.lines), description: paragraph(e.description, room.phoneDescription, sizes.phone.wide) },
    chat: { host, title: cutAtLines(e.ogTitle, sizes.chat.title, wide(sizes.chat), sizes.chat.lines, "bold"), description: cutAtLines(e.ogDescription, sizes.chat.text, wide(sizes.chat), sizes.chat.lines), large },
    feed: { host, title: cutAtLines(e.ogTitle, sizes.feed.title, wide(sizes.feed), sizes.feed.lines, "bold"), large },
    tab: { title: cutAtEdge(e.title, sizes.tab.title, sizes.tab.wide), bookmark: cutAtWord(e.title, sizes.bookmark.title, sizes.bookmark.wide) },
    voice: { title: e.title, alt: e.imageAlt, picture: Boolean(e.image) },
    lang: meta.lang.trim() || "en",
  };
}

const quoted = (text: string): string => (text.length > 60 ? `${text.slice(0, 58).trimEnd()} …` : text);

/** One measured sentence under each reader. */
export function remarks(reading: Reading): Record<ReaderId | "phone", string> {
  const { search, phone, chat, feed, tab, voice } = reading;
  const words = `${voice.title} ${voice.alt}`.trim().split(/\s+/).filter(Boolean).length;
  return {
    search: search.hidden
      ? t("noindex is set, so this result would not appear at all.")
      : !search.title.width
        ? t("Without a title, the search engine makes one up.")
        : search.title.lost
          ? t("The title is {width} pixels wide, and there is room for about 580. Lost: “{lost}”.", { width: search.title.width, lost: quoted(search.title.lost) })
          : search.description.lost
            ? t("The title fits. The description loses “{lost}”.", { lost: quoted(search.description.lost) })
            : t("Everything fits: the title is {width} pixels wide, and there is room for about 580.", { width: search.title.width }),
    phone: search.hidden
      ? t("noindex is set, so this result would not appear at all.")
      : !phone.title.width
        ? t("Without a title, the search engine makes one up.")
        : phone.title.lost
          ? t("Two lines for the title are not enough. Lost: “{lost}”.", { lost: quoted(phone.title.lost) })
          : search.title.lost
            ? t("On a phone the title has two lines, so it fits. On a computer “{lost}” is lost.", { lost: quoted(search.title.lost) })
            : t("On a phone the title has two lines, so it fits."),
    chat: !chat.title.width
      ? t("Without a title, the chat shows the bare address.")
      : chat.title.lost
        ? t("Two lines for the title are not enough. Lost: “{lost}”.", { lost: quoted(chat.title.lost) })
        : chat.description.lost
          ? t("The title fits. Of the description, two lines are left.")
          : t("The title and the description fit."),
    feed: !feed.title.width
      ? t("Without a title, the feed shows the bare address.")
      : feed.title.lost
        ? t("Two lines for the title are not enough. Lost: “{lost}”.", { lost: quoted(feed.title.lost) })
        : t("Most feeds show the picture and the title, and leave the description out."),
    tab: !tab.title.width ? t("Without a title, the tab shows the address.") : tab.title.lost ? t("Of the title, the tab shows “{shown}”. Put what matters first.", { shown: quoted(tab.title.lines[0].trim()) }) : t("The whole title fits into the tab."),
    voice: !voice.picture
      ? t("There is no picture to describe.")
      : !voice.alt
        ? t("The picture has no words, so nothing is said about it.")
        : plural(words, "{count} word, about {seconds} seconds to listen to.", "{count} words, about {seconds} seconds to listen to.", { seconds: Math.max(1, Math.round(words / 2.6)) }),
  };
}

/** What a screen reader says, sentence by sentence. */
export function spoken({ voice }: Reading): { title: string; picture: string } {
  return { title: voice.title || t("Untitled"), picture: !voice.picture ? "" : voice.alt ? t("Image: {description}", { description: voice.alt }) : t("Image") };
}

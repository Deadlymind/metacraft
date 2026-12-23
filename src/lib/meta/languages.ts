// The same page in other languages: which links belong into the head, and whether the others link back.
import { t } from "@/i18n";
import { attribute } from "@/lib/head/scan";
import { type Head, link, links, readHead } from "@/lib/head/read";
import type { Project } from "./types";
import { isAbsoluteUrl, originOf, plainUrl, resolveUrl } from "./url";

export type LanguageLink = { lang: string; url: string; self: boolean };

/** The two-letter codes of ISO 639-1. */
const languages = new Set(
  "aa ab ae af ak am an ar as av ay az ba be bg bh bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi yo za zh zu".split(" "),
);
/** The two-letter codes of ISO 3166-1. */
const countries = new Set(
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" "),
);
const isLanguage = (code: string) => languages.has(code.toLowerCase());

/** Whether a `lang` has the form of BCP 47, in which capitals do not matter: `de`, `en-GB`, `zh-Hant-TW`, `de-DE-u-co-phonebk`. */
export const isLanguageTag = (value: string): boolean => /^[a-z]{2,3}(-[a-z\d]{1,8})*$/i.test(value.trim());

/** Codes that mean the same language: old ones, Norwegian and Chinese with a code for each form, and three that only Facebook writes so. */
const alike: Record<string, string> = { nb: "no", nn: "no", cmn: "zh", yue: "zh", tl: "fil", iw: "he", in: "id", ji: "yi", cb: "ckb", cx: "ceb", sz: "szl" };
/** Whether `de-AT` and `de_DE` are the same language. */
export function sameLanguage(one: string, other: string): boolean {
  const [first, second] = [one, other].map((code) => code.trim().toLowerCase().split(/[-_]/)[0]);
  return (alike[first] ?? first) === (alike[second] ?? second);
}

/** What is wrong with an hreflang value, or null when search engines can read it. */
export function languageFault(value: string): { text: string; better?: string } | null {
  const code = value.trim();
  if (!code) return { text: t("The language is missing.") };
  if (code.toLowerCase() === "x-default") return null;
  const [language, ...rest] = code.split(/[-_]/);
  const script = rest.find((one) => /^[a-z]{4}$/i.test(one));
  const country = rest.find((one) => one !== script);
  const written = (from: string, to = country) => [from.toLowerCase(), ...(script ? [script[0].toUpperCase() + script.slice(1).toLowerCase()] : []), ...(to ? [to.toUpperCase()] : [])].join("-");
  if (!isLanguage(language)) return countries.has(language.toUpperCase()) ? { text: t("“{code}” is a country. The language comes first, as in de or de-AT.", { code }) } : { text: t("“{code}” does not start with a two-letter language code such as en or de.", { code }) };
  if (country?.toUpperCase() === "UK") return { text: t("The code for the United Kingdom is GB, so this is {better}.", { better: written(language, "GB") }), better: written(language, "GB") };
  if (country && !countries.has(country.toUpperCase())) return { text: t("“{code}” does not end in a two-letter country code such as GB or BR. Google leaves it out.", { code }) };
  if (code.includes("_")) return { text: t("Write a hyphen in {better}, not an underscore.", { better: written(language) }), better: written(language) };
  return null;
}

/** Everything that belongs into the head: this page itself, the other versions and the fallback. */
export function languageLinks({ meta, languages: { items, fallback } }: Project): LanguageLink[] {
  const others = items.map(({ lang, url }) => ({ lang: lang.trim(), url: url.trim() })).filter(({ lang, url }) => lang && url);
  if (!others.length && !fallback.trim()) return [];
  const origin = originOf(meta.canonical);
  const full = (url: string) => resolveUrl(url, origin) || url;
  const own = { lang: meta.lang.trim(), url: meta.canonical.trim(), self: true };
  return [
    // A version whose language nobody has named cannot name itself.
    ...(own.url && own.lang ? [own] : []),
    ...others.filter(({ lang }) => lang.toLowerCase() !== own.lang.toLowerCase()).map(({ lang, url }) => ({ lang, url: full(url), self: false })),
    ...(fallback.trim() ? [{ lang: "x-default", url: full(fallback.trim()), self: false }] : []),
  ];
}

/** All hreflang links of a head. */
export const alternates = (head: Head): { lang: string; url: string }[] =>
  links(head, "alternate").flatMap(({ part, value }) => {
    const lang = attribute(part, "hreflang");
    return lang === null ? [] : [{ lang: lang.trim(), url: value }];
  });

export type ReturnCheck = {
  /** The version this head belongs to, or null when it is none of the list. */
  version: LanguageLink | null;
  address: string;
  /** Versions it does not mention, this page first. */
  missing: LanguageLink[];
  /** Mentions of this set that point somewhere else. */
  other: { lang: string; url: string; wanted: string }[];
  none: boolean;
};

/** Reads the head of another language version and says whether it links back. Google ignores links that are not returned. */
export function checkReturn(project: Project, html: string): ReturnCheck {
  const head = readHead(html);
  const wanted = languageLinks(project);
  const theirs = alternates(head);
  const address = link(head, "canonical");
  const same = (a: string, b: string) => isAbsoluteUrl(a) && isAbsoluteUrl(b) && plainUrl(a) === plainUrl(b);
  const lang = head.lang?.trim().toLowerCase();
  const version = wanted.find((one) => !one.self && one.lang !== "x-default" && same(one.url, address)) ?? (address ? null : (wanted.find((one) => !one.self && one.lang.toLowerCase() === lang) ?? null));
  const missing = wanted.filter((one) => !theirs.some(({ url }) => same(url, one.url)));
  const other = wanted.flatMap((one) => {
    const found = theirs.find((link) => link.lang.toLowerCase() === one.lang.toLowerCase());
    return found && !same(found.url, one.url) ? [{ lang: one.lang, url: found.url, wanted: one.url }] : [];
  });
  return { version, address, missing, other, none: theirs.length === 0 };
}

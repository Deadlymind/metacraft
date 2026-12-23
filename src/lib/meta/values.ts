// Dates, currencies, colours and prices: what counts as well written, and what was probably meant.

const date = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

/** A date in the form 2026-12-31, by the clock of the visitor. */
export const calendarDay = (date: Date): string => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

/** ISO 8601 in form, and a day and time that exist (not 2026-13-45 or 30 February). */
export function isRealDate(value: string): boolean {
  if (!date.test(value)) return false;
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  const real = new Date(Date.UTC(year, month - 1, day));
  if (real.getUTCMonth() !== month - 1 || real.getUTCDate() !== day) return false;
  const time = value.slice(11).match(/^(\d{2}):(\d{2})(?::(\d{2}))?/);
  return !time || (Number(time[1]) < 24 && Number(time[2]) < 60 && Number(time[3] ?? 0) < 60);
}

/** Any date that ISO 8601 allows and that exists, so also `2026`, `2026-03` and `20260314T1930Z`. */
export function isIsoDate(value: string): boolean {
  if (isRealDate(value) || /^\d{4}$|^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return true;
  const parts = value.match(/^(\d{4})-?(\d{2})-?(\d{2})(?:T(\d{2})(?::?(\d{2})(?::?(\d{2})(?:[.,]\d+)?)?)?(Z|[+-]\d{2}(?::?\d{2})?)?)?$/);
  return Boolean(parts) && isRealDate(`${parts?.[1]}-${parts?.[2]}-${parts?.[3]}T${parts?.[4] ?? "00"}:${parts?.[5] ?? "00"}:${parts?.[6] ?? "00"}`);
}

/** The end of a page in search results: ISO 8601, or one of the older ways that Google names as well (RFC 822 and RFC 850). */
export const isRobotsDate = (value: string): boolean => {
  const clean = value.trim();
  return isRealDate(clean) || (/^([a-z]{3,9},? )?\d{1,2}[ -][a-z]{3}[ -](\d{2}|\d{4})( \d{2}:\d{2}(:\d{2})?( ([a-z]{1,4}|[+-]\d{4}))?)?$/i.test(clean) && !Number.isNaN(Date.parse(clean.replace(/^[a-z]+,? /i, "").replaceAll(/-(?=[a-z\d])/gi, " "))));
};

/** The calendar day of a date that is written in one of the forms for robots. */
const dayOf = (value: string): string => (isRealDate(value) ? value.slice(0, 10) : new Date(Date.parse(`${value.replace(/^[a-z]+,? /i, "").replaceAll("-", " ").split(" ").slice(0, 3).join(" ")} UTC`)).toISOString().slice(0, 10));

/** Whether the last day of a page lies behind us. Without `today` nobody knows. */
export const hasPassed = (until: string, today: string): boolean => Boolean(today) && isRobotsDate(until) && dayOf(until) < today;

/** `14.3.2026` or `3/14/2026` as `2026-03-14`, or "" when the day and the month could be either way round. */
export function guessDate(value: string): string {
  const clean = value.trim();
  const pad = (one: string) => one.padStart(2, "0");
  const later = (text: string) => (isRealDate(text) ? text : "");
  const iso = clean.match(/^(\d{4})[./\s-](\d{1,2})[./\s-](\d{1,2})$/);
  if (iso) return later(`${iso[1]}-${pad(iso[2])}-${pad(iso[3])}`);
  const spaced = clean.match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}(?::\d{2})?)$/);
  if (spaced) return later(`${spaced[1]}T${spaced[2]}`);
  const parts = clean.match(/^(\d{1,2})([./-])(\d{1,2})\2(\d{4})$/);
  if (!parts) return "";
  const [, one, sign, two, year] = parts;
  // With points the day comes first everywhere. With a slash only a number above 12 tells.
  if (sign === "." || Number(one) > 12) return later(`${year}-${pad(two)}-${pad(one)}`);
  return Number(two) > 12 ? later(`${year}-${pad(one)}-${pad(two)}`) : "";
}

export const isCurrency = (value: string): boolean => /^[A-Z]{3}$/.test(value.trim());

/** `€` or `eur` as `EUR`, or "" for signs that several countries share, such as `$`. */
export function guessCurrency(value: string): string {
  const clean = value.trim();
  if (/^[a-z]{3}$/i.test(clean)) return clean.toUpperCase();
  return { "€": "EUR", "£": "GBP", "₹": "INR", "₩": "KRW", "₺": "TRY", "₽": "RUB", "₴": "UAH", "₫": "VND", "₪": "ILS", "zł": "PLN", "৳": "BDT" }[clean] ?? "";
}

/** `1.299,00 €` or `49,00` as `1299.00` and `49.00`, or "" when it is not clear. */
export function guessPrice(value: string): string {
  const clean = value.replace(/[^\d.,]/g, "");
  if (!/\d/.test(clean)) return "";
  if (/^\d+(\.\d{1,2})?$/.test(clean)) return clean;
  if (/^\d+,\d{1,2}$/.test(clean)) return clean.replace(",", ".");
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(clean) && clean.includes(",")) return clean.replaceAll(".", "").replace(",", ".");
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(clean) && clean.includes(".")) return clean.replaceAll(",", "");
  return "";
}

const names =
  "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato transparent turquoise violet wheat white whitesmoke yellow yellowgreen";
const colours = new Set(names.split(" "));

export function isColour(value: string): boolean {
  const clean = value.trim().toLowerCase();
  return /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.test(clean) || /^(rgb|hsl)a?\(.+\)$|^(oklch|oklab|lab|lch|hwb|color)\(.+\)$/.test(clean) || colours.has(clean);
}

// How wide a text is, and what is left of it where there is less room.
import { advance, kerning, type Weight } from "./arial";

export type { Weight };

const full = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6\u{20000}-\u{3ffff}]/u;
const emoji = /\p{Extended_Pictographic}/u;
/** Signs that take no room of their own: accents set over a letter, joiners, variation marks. */
const nothing = /[\p{Mn}\p{Me}\u200b-\u200f\u2060\ufe00-\ufe0f\ufeff]/u;

let context: CanvasRenderingContext2D | null | undefined;

/** Letters that the tables do not have, such as Arabic ones: asked from the device, or guessed where there is no canvas. */
function others(text: string, px: number, weight: Weight): number {
  if (context === undefined) context = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  if (context) {
    // The same typefaces as --plain in src/styles/base.css.
    // Urdu and Arabic share their letters, but on many devices not the typeface. The canvas has to know the language, too.
    Object.assign(context, { lang: document.documentElement.lang });
    context.font = `${weight === "bold" ? "bold " : ""}${px}px Arial, "Liberation Sans", Arimo, Helvetica, sans-serif`;
    return context.measureText(text).width;
  }
  let em = 0;
  for (const letter of text) em += nothing.test(letter) ? 0 : emoji.test(letter) ? 1.3 : 0.55;
  return em * px;
}

/** Width in pixels of a text set in Arial at `px` pixels. */
export function widthOf(text: string, px: number, weight: Weight = "regular"): number {
  let units = 0;
  let rest = 0;
  let foreign = "";
  let before = "";
  const settle = () => {
    if (foreign) rest += others(foreign, px, weight);
    foreign = "";
  };
  for (const letter of text) {
    const known = advance(letter.codePointAt(0) as number, weight);
    // A space between two Arabic words belongs to them.
    if (known && !(foreign && letter === " ")) {
      settle();
      units += known + kerning(before, letter, weight);
    } else if (full.test(letter)) {
      settle();
      rest += px;
    } else foreign += letter;
    before = letter;
  }
  settle();
  return (units / 2048) * px + rest;
}

/** One line, without line breaks and doubled spaces. */
export const oneLine = (text: string): string => text.replace(/\s+/g, " ").trim();

/** Making one takes longer than using it a hundred times. */
const segmenter = "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
/** What a person counts as one letter, also for an emoji made of several signs. */
const letters = (text: string): string[] => (segmenter ? Array.from(segmenter.segment(text), ({ segment }) => segment) : Array.from(text));

export type Cut = {
  /** What can be seen, line by line. The last one ends in "…" when something is missing. */
  lines: string[];
  /** What nobody sees, or "". */
  lost: string;
  /** Width of the whole text on one line, in whole pixels. */
  width: number;
};

/** The longest start of a text that is not wider than `room`, letter by letter. */
function longest(text: string, px: number, room: number, weight: Weight): string {
  const list = letters(text);
  let low = 0;
  let high = list.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (widthOf(list.slice(0, middle).join(""), px, weight) <= room) low = middle;
    else high = middle - 1;
  }
  return list.slice(0, low).join("");
}

const dots = "…";
/** Signs that look lost in front of the dots. */
const loose = /[\s,;:.\-–—|·/]+$/;

/** One line as search results cut it: after a whole word, with a space before the dots. */
export function cutAtWord(text: string, px: number, room: number, weight: Weight = "regular"): Cut {
  const clean = oneLine(text);
  const width = Math.round(widthOf(clean, px, weight));
  if (width <= room) return { lines: clean ? [clean] : [], lost: "", width };
  const fits = longest(clean, px, room - widthOf(` ${dots}`, px, weight), weight);
  const space = fits.lastIndexOf(" ");
  // Only when the cut falls into a word, and not when that would leave next to nothing: Chinese has no spaces.
  const kept = clean[fits.length] !== " " && space > fits.length * 0.6 ? fits.slice(0, space) : fits;
  return { lines: [`${kept.replace(loose, "")} ${dots}`], lost: clean.slice(kept.length).trim(), width };
}

/** Where a sentence ends, and where a part of one does: before a comma, a colon, a dash or a bracket. A point in a number ends nothing. */
const sentences = /[.!?]["'”’»)]*(?=\s|$)|[。！？]["'”’»）」]*/gu;
const clauses = /(?=[,;:]\s|[、，；：]|\s[–—|·•(-])/gu;

/**
 * The longest start of a text that fits and still reads like a whole: up to the end of a sentence, or else of a part
 * of one, when that fills half of the line. Otherwise it is `torn` after some word, which only its writer can judge.
 */
export function startOf(text: string, px: number, room: number): { text: string; torn: boolean } {
  const clean = oneLine(text);
  if (widthOf(clean, px) <= room) return { text: clean, torn: false };
  const fits = longest(clean, px, room, "regular");
  const last = (ends: RegExp) => clean.slice(0, Math.max(0, ...Array.from(clean.matchAll(ends), ({ index, 0: sign }) => index + sign.length).filter((end) => end <= fits.length)));
  for (const whole of [last(sentences), last(clauses).replace(loose, "")]) if (widthOf(whole, px) >= room / 2) return { text: whole, torn: false };
  const space = fits.lastIndexOf(" ");
  return { text: (clean[fits.length] !== " " && space > fits.length * 0.6 ? fits.slice(0, space) : fits).replace(loose, ""), torn: true };
}

/** Where a line may break: after a space, and around every Chinese or Japanese sign. */
function pieces(text: string): string[] {
  const list: string[] = [];
  let word = "";
  for (const letter of text) {
    if (full.test(letter)) {
      if (word) list.push(word);
      word = "";
      list.push(letter);
      continue;
    }
    word += letter;
    if (letter === " ") {
      list.push(word);
      word = "";
    }
  }
  if (word) list.push(word);
  return list;
}

/** Several lines as link cards cut them: words wrap, and the last line ends at the letter that still fits. */
export function cutAtLines(text: string, px: number, room: number, most: number, weight: Weight = "regular"): Cut {
  const clean = oneLine(text);
  const width = Math.round(widthOf(clean, px, weight));
  const lines: string[] = [];
  let line = "";
  let used = 0;
  const waiting = pieces(clean);
  while (waiting.length) {
    const piece = waiting.shift() as string;
    if (widthOf((line + piece).trimEnd(), px, weight) <= room) {
      line += piece;
      continue;
    }
    if (line) {
      waiting.unshift(piece);
    } else {
      // A word wider than the card is broken.
      const part = longest(piece, px, room, weight) || letters(piece)[0];
      line = part;
      if (piece.length > part.length) waiting.unshift(piece.slice(part.length));
    }
    if (lines.length === most - 1) {
      waiting.unshift(line);
      line = "";
      break;
    }
    lines.push(line.trimEnd());
    used += line.length;
    line = "";
  }
  if (line) {
    lines.push(line.trimEnd());
    used += line.length;
  }
  if (!waiting.length) return { lines, lost: "", width };
  const left = clean.slice(used);
  const kept = longest(left, px, room - widthOf(dots, px, weight), weight).trimEnd();
  return { lines: [...lines, `${kept.replace(loose, "")}${dots}`], lost: left.slice(kept.length).trim(), width };
}

/** One line whose end fades out, as in a browser tab. */
export function cutAtEdge(text: string, px: number, room: number, weight: Weight = "regular"): Cut {
  const clean = oneLine(text);
  const width = Math.round(widthOf(clean, px, weight));
  if (width <= room) return { lines: clean ? [clean] : [], lost: "", width };
  const kept = longest(clean, px, room, weight);
  return { lines: [kept], lost: clean.slice(kept.length).trim(), width };
}

export const countLetters = (text: string): number => letters(oneLine(text)).length;

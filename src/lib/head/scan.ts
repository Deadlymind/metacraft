// Takes HTML apart by the rules of the HTML standard and remembers where everything stood.
// Nothing is run or loaded, and it works the same in the browser, in the tests and while the site is built.
import { decode } from "./entities";

export type Attribute = {
  /** In small letters, as browsers read it. */
  name: string;
  /** With `&amp;` and the like already read. */
  value: string;
  /** From the first letter of the name to the end of the value, quotation mark included. */
  from: number;
  to: number;
  /** Where the value starts and ends, without its quotation marks. Both are `to` when there is none. */
  valueFrom: number;
  valueTo: number;
};

export type Part = {
  kind: "open" | "close" | "comment" | "doctype" | "text";
  /** Name of the tag in small letters, otherwise "". */
  name: string;
  attributes: Attribute[];
  /** What stands between the tags of a title, script, style and the like, or the text itself. */
  text: string;
  /** Where it stands. Written with `&amp;` and the like it may be longer than `text`. */
  textFrom: number;
  textTo: number;
  from: number;
  to: number;
  /** A quotation mark or a closing tag is missing, so it reaches further than it should. */
  unclosed: boolean;
};

/** Elements whose inside is text and not more tags. */
const closed = new Set(["title", "script", "style", "noscript", "textarea", "template", "iframe", "xmp", "noframes"]);
const space = /[\s/]/;

/** Reads the attributes of a tag from `at` on. */
function attributesOf(html: string, start: number): { list: Attribute[]; to: number; unclosed: boolean } {
  const list: Attribute[] = [];
  let at = start;
  while (at < html.length) {
    while (at < html.length && space.test(html[at])) at += 1;
    if (html[at] === ">") return { list, to: at + 1, unclosed: false };
    if (at >= html.length) break;
    const from = at;
    // An "=" in front counts as part of the name.
    at += 1;
    while (at < html.length && !/[\s/>=]/.test(html[at])) at += 1;
    const name = html.slice(from, at).toLowerCase();
    let next = at;
    while (next < html.length && /\s/.test(html[next])) next += 1;
    let valueFrom = at;
    let valueTo = at;
    let value = "";
    if (html[next] === "=") {
      next += 1;
      while (next < html.length && /\s/.test(html[next])) next += 1;
      const quote = html[next];
      if (quote === '"' || quote === "'") {
        valueFrom = next + 1;
        const end = html.indexOf(quote, valueFrom);
        if (end < 0) return { list, to: html.length, unclosed: true };
        value = html.slice(valueFrom, end);
        valueTo = end;
        at = end + 1;
      } else {
        valueFrom = next;
        at = next;
        while (at < html.length && !/[\s>]/.test(html[at])) at += 1;
        value = html.slice(valueFrom, at);
        valueTo = at;
      }
    }
    if (!list.some((one) => one.name === name)) list.push({ name, value: decode(value), from, to: at, valueFrom, valueTo });
  }
  return { list, to: html.length, unclosed: true };
}

export function scan(html: string): Part[] {
  const parts: Part[] = [];
  const add = (part: Partial<Part> & Pick<Part, "kind" | "from" | "to">) => parts.push({ name: "", attributes: [], text: "", textFrom: part.from, textTo: part.to, unclosed: false, ...part });
  let at = 0;
  let text = 0;
  const words = (to: number) => {
    if (to > text) add({ kind: "text", from: text, to, text: decode(html.slice(text, to)) });
  };
  while (at < html.length) {
    const start = html.indexOf("<", at);
    if (start < 0) break;
    if (html.startsWith("<!--", start)) {
      words(start);
      const end = html.indexOf("-->", start + 4);
      at = end < 0 ? html.length : end + 3;
      add({ kind: "comment", from: start, to: at, text: html.slice(start + 4, end < 0 ? html.length : end), textFrom: start + 4, textTo: end < 0 ? at : end, unclosed: end < 0 });
      text = at;
      continue;
    }
    if (/^<[!?]/.test(html.slice(start, start + 2))) {
      words(start);
      const end = html.indexOf(">", start);
      at = end < 0 ? html.length : end + 1;
      add({ kind: /^<!doctype/i.test(html.slice(start, start + 9)) ? "doctype" : "comment", from: start, to: at, text: html.slice(start, at) });
      text = at;
      continue;
    }
    const tag = /^<(\/?)([a-z][^\s/>]*)/i.exec(html.slice(start, start + 80));
    if (!tag) {
      at = start + 1;
      continue;
    }
    words(start);
    const name = tag[2].toLowerCase();
    const { list, to, unclosed } = attributesOf(html, start + tag[0].length);
    if (tag[1]) {
      add({ kind: "close", name, from: start, to, unclosed });
      at = to;
      text = at;
      continue;
    }
    if (closed.has(name) && !unclosed) {
      const end = new RegExp(`</${name}(?=[\\s/>])[^>]*>`, "gi");
      end.lastIndex = to;
      const found = end.exec(html);
      const inside = html.slice(to, found ? found.index : html.length);
      at = found ? end.lastIndex : html.length;
      add({ kind: "open", name, attributes: list, from: start, to: at, text: name === "title" || name === "textarea" ? decode(inside) : inside, textFrom: to, textTo: to + inside.length, unclosed: !found });
    } else {
      at = to;
      add({ kind: "open", name, attributes: list, from: start, to, unclosed });
    }
    text = at;
  }
  words(html.length);
  return parts;
}

export const attribute = (part: Part, name: string): string | null => part.attributes.find((one) => one.name === name)?.value ?? null;

/** Gives the number of the line, counted from 1, for any place in the text. */
export function lineFinder(text: string): (at: number) => number {
  const starts = [0];
  for (let at = text.indexOf("\n"); at >= 0; at = text.indexOf("\n", at + 1)) starts.push(at + 1);
  return (at) => {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (starts[middle] <= at) low = middle;
      else high = middle - 1;
    }
    return low + 1;
  };
}

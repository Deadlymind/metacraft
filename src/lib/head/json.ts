// Finds the place where a piece of JSON goes wrong. Browsers word this differently, and some name no place at all.
export type Fault = "comma-extra" | "comma-missing" | "colon-missing" | "quote-open" | "quote-curly" | "quote-single" | "name-bare" | "comment" | "value" | "end-missing" | "after-end" | "empty" | "escape" | "break" | "space";

export type JsonFault = { at: number; fault: Fault };

/** The only four signs that JSON takes as a space. */
const blank = /[ \t\n\r]/;
/** What looks like one, and often comes along when code is copied from a web page. */
const strange = /[\s\u200b-\u200f\u2060\ufeff]/;
const number = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;

class Stop extends Error {
  readonly at: number;
  readonly fault: Fault;
  constructor(at: number, fault: Fault) {
    super(fault);
    this.at = at;
    this.fault = fault;
  }
}

/** The first mistake, or null when the text is valid JSON. */
export function jsonFault(text: string): JsonFault | null {
  let at = 0;
  const skip = () => {
    while (at < text.length && blank.test(text[at])) at += 1;
    if (at < text.length && strange.test(text[at])) throw new Stop(at, "space");
    if (text.startsWith("//", at) || text.startsWith("/*", at) || text.startsWith("<!--", at)) throw new Stop(at, "comment");
  };
  const string = () => {
    const start = at;
    at += 1;
    while (at < text.length && text[at] !== '"') {
      if (text[at] === "\n" || text[at] === "\r") {
        // A line that goes on after the break belongs to the text, otherwise the mark was forgotten.
        const rest = text.slice(at + 1, text.indexOf("\n", at + 1) < 0 ? undefined : text.indexOf("\n", at + 1));
        throw new Stop(/^\s*(["}\]]|$)/.test(rest) ? start : at, /^\s*(["}\]]|$)/.test(rest) ? "quote-open" : "break");
      }
      if (text[at] < " ") throw new Stop(at, "break");
      if (text[at] === "\\") {
        if (!/^\\(?:["\\/bfnrt]|u[\da-fA-F]{4})/.test(text.slice(at, at + 6))) throw new Stop(at, "escape");
        at += text[at + 1] === "u" ? 6 : 2;
      } else at += 1;
    }
    if (at >= text.length) throw new Stop(start, "quote-open");
    at += 1;
  };
  const badQuote = (fault: Fault): Fault => (/[“”„‟«»]/.test(text[at]) ? "quote-curly" : /['‘’`]/.test(text[at]) ? "quote-single" : fault);
  const value = () => {
    skip();
    if (at >= text.length) throw new Stop(at, "end-missing");
    const sign = text[at];
    if (sign === '"') return string();
    if (sign === "{" || sign === "[") {
      const close = sign === "{" ? "}" : "]";
      const opened = at;
      at += 1;
      skip();
      if (text[at] === close) {
        at += 1;
        return;
      }
      for (;;) {
        skip();
        if (sign === "{") {
          if (text[at] === ",") throw new Stop(at, "comma-extra");
          if (at >= text.length) throw new Stop(opened, "end-missing");
          if (text[at] !== '"') throw new Stop(at, badQuote("name-bare"));
          string();
          skip();
          if (text[at] !== ":") throw new Stop(at, at >= text.length ? "end-missing" : "colon-missing");
          at += 1;
        }
        value();
        const after = at;
        skip();
        if (text[at] === close) {
          at += 1;
          return;
        }
        if (at >= text.length) throw new Stop(opened, "end-missing");
        if (text[at] !== ",") throw new Stop(/["{[\w-]/.test(text[at]) ? after : at, /["{[\w-]/.test(text[at]) ? "comma-missing" : "value");
        const comma = at;
        at += 1;
        skip();
        if (text[at] === close) throw new Stop(comma, "comma-extra");
      }
    }
    for (const word of ["true", "false", "null"]) {
      if (text.startsWith(word, at) && !/\w/.test(text[at + word.length] ?? "")) {
        at += word.length;
        return;
      }
    }
    number.lastIndex = at;
    const found = number.exec(text);
    if (!found || /[\w.]/.test(text[number.lastIndex] ?? "")) throw new Stop(at, sign === "," ? "comma-extra" : badQuote("value"));
    at = number.lastIndex;
  };
  try {
    skip();
    if (at >= text.length) return { at: 0, fault: "empty" };
    value();
    skip();
    if (at < text.length) throw new Stop(at, "after-end");
    return null;
  } catch (error) {
    if (error instanceof Stop) return { at: Math.min(error.at, text.length), fault: error.fault };
    throw error;
  }
}

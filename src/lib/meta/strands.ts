// Finds the words of the page again in the code that was made from them, to colour them as in the form.
import { escapeAttr, escapeText, escapeXml } from "./escape";
import { effective } from "./tags";
import type { Project } from "./types";

export type CodeStrand = "title" | "text" | "address" | "picture";
export type CodePiece = { text: string; strand: CodeStrand | null };

const quoted = (text: string): string => JSON.stringify(text).slice(1, -1);
const single = (text: string): string => text.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
/** One text as the different languages write it. */
const written = (text: string): string[] => [text, escapeAttr(text), escapeText(text), escapeXml(text), quoted(text), quoted(text).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026"), single(text)];

export function codePieces(code: string, { meta }: Project): CodePiece[] {
  const e = effective(meta);
  const known = new Map<string, CodeStrand>();
  const add = (strand: CodeStrand, ...texts: string[]) => {
    for (const text of texts) if (text.trim().length > 2) for (const one of written(text.trim())) if (!known.has(one)) known.set(one, strand);
  };
  add("picture", e.image, e.imageAlt);
  add("title", e.title, e.ogTitle);
  add("text", e.description, e.ogDescription);
  add("address", e.url);
  if (!known.size) return [{ text: code, strand: null }];
  const signs = /[.*+?^${}()|[\]\\]/g;
  const all = [...known.keys()].sort((a, b) => b.length - a.length).map((one) => one.replace(signs, "\\$&"));
  // The first letter or sign behind an address must not belong to a longer one.
  const pattern = new RegExp(all.join("|"), "g");
  const pieces: CodePiece[] = [];
  let at = 0;
  for (const match of code.matchAll(pattern)) {
    if (match.index > at) pieces.push({ text: code.slice(at, match.index), strand: null });
    pieces.push({ text: match[0], strand: known.get(match[0]) ?? null });
    at = match.index + match[0].length;
  }
  if (at < code.length) pieces.push({ text: code.slice(at), strand: null });
  return pieces;
}

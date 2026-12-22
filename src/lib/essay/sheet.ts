// The corrected essay as rows: the text of the head line by line, the marks in it and the remarks beside it.
import { plural, t } from "@/i18n";
import { type Essay, type Mark, type Strand, strandOf, type Tone } from "./grade";

export type Piece = { text: string; tone: Exclude<Tone, "good"> | null; strand: Strand | null };
export type Row = { line: number; pieces: Piece[]; marks: Mark[] } | { line: number; skipped: string };

/** Lines that are shown at most. A head is rarely longer, and what is cut off is said. */
export const mostLines = 400;
const longest = 220;

const worse: Record<Tone, number> = { good: 0, doubt: 1, wrong: 2 };

export function sheetOf({ head, marks }: Essay): Row[] {
  const { html, end } = head;
  const lines = html.split("\n");
  const starts: number[] = [];
  let at = 0;
  for (const line of lines) {
    starts.push(at);
    at += line.length + 1;
  }
  const last = Math.max(end.why === "open" ? lines.length : end.line, ...marks.map(({ line }) => line), ...head.late.map(({ to }) => head.lineAt(to)), 1);
  const strands = [...head.parts, ...head.late].flatMap((part) => {
    const strand = strandOf(part);
    if (!strand) return [];
    const value = part.name === "title" ? { from: part.textFrom, to: part.textFrom + part.text.length } : part.attributes.filter(({ name }) => name === "content" || name === "href").map(({ valueFrom, valueTo }) => ({ from: valueFrom, to: valueTo }))[0];
    return value ? [{ ...value, strand }] : [];
  });
  // Long scripts and styles say nothing about the page, so only their first line is shown.
  const quiet = [...head.parts].filter((part) => (part.name === "script" || part.name === "style" || part.kind === "comment") && !marks.some((mark) => mark.from >= part.from && mark.from < part.to));
  const hidden = quiet.map((part) => ({ from: head.lineAt(part.from) + 1, to: head.lineAt(part.to) - 1, name: part.name })).filter(({ from, to }) => to - from >= 5);

  const near = (number: number) => marks.some(({ line }) => Math.abs(line - number) <= 1) || head.late.some(({ line, to }) => number >= line - 1 && number <= head.lineAt(to));
  const rows: Row[] = [];
  let blank = 0;
  for (let number = 1; number <= Math.min(last, lines.length); number += 1) {
    const skip = hidden.find(({ from }) => from === number);
    if (skip) {
      const count = skip.to - skip.from + 1;
      rows.push({ line: number, skipped: plural(count, "{count} line without tags", "{count} lines without tags") });
      number = skip.to;
      continue;
    }
    // Far below the head there may be a late tag in the middle of a long body.
    if (number > end.line + 1 && !near(number)) {
      blank += 1;
      continue;
    }
    if (blank) rows.push({ line: number - blank, skipped: plural(blank, "{count} line of the body", "{count} lines of the body") });
    blank = 0;
    if (rows.length >= mostLines) {
      rows.push({ line: number, skipped: t("The rest is not shown here, but it counts.") });
      break;
    }
    const from = starts[number - 1];
    const to = from + lines[number - 1].replace(/\r$/, "").length;
    const own = marks.filter((mark) => mark.tone !== "good" && mark.from < Math.max(to, from + 1) && mark.to > from);
    const colours = strands.filter((one) => one.from < to && one.to > from);
    const edges = [...new Set([from, to, ...[...own, ...colours].flatMap((one) => [Math.max(from, one.from), Math.min(to, one.to)])])].sort((a, b) => a - b);
    const pieces = edges.slice(0, -1).map((start, index): Piece => {
      const stop = edges[index + 1];
      const over = own.filter((one) => one.from <= start && one.to >= stop).sort((a, b) => worse[b.tone] - worse[a.tone])[0];
      return { text: shorter(html.slice(start, stop)), tone: over && over.tone !== "good" ? over.tone : null, strand: colours.find((one) => one.from <= start && one.to >= stop)?.strand ?? null };
    });
    rows.push({ line: number, pieces, marks: marks.filter((mark) => mark.line === number) });
  }
  return rows;
}

const shorter = (text: string): string => (text.length > longest ? `${text.slice(0, longest - 60)} … ${text.slice(-50)}` : text);

/** Mistakes and gaps, for a sentence such as "4 things to correct". */
export const toCorrect = ({ marks, gaps }: Essay): number => marks.filter(({ tone }) => tone !== "good").length + gaps.length;

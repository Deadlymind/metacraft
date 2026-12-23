import { describe, expect, it } from "vitest";
import { countLetters, cutAtEdge, cutAtLines, cutAtWord, oneLine, startOf, widthOf } from "./measure";

// Advance widths as every table of Arial prints them, in thousandths of an em. Not taken from arial.ts.
const table: Record<string, number> = { " ": 278, H: 722, W: 944, a: 556, d: 556, e: 556, h: 556, i: 222, l: 222, m: 833, n: 556, o: 556, p: 556, r: 333, s: 500, t: 278, u: 556, z: 500, "5": 556, "0": 556 };
const added = (text: string, px: number) => (Array.from(text).reduce((sum, letter) => sum + table[letter], 0) / 1000) * px;

describe("the width of a text in Arial", () => {
  it.each(["Hello", "limited room", "5000 umpires", "a dozen tents"])("agrees with a printed table for %s", (text) => {
    expect(Math.abs(widthOf(text, 20) - added(text, 20))).toBeLessThan(0.05);
  });
  it("knows that A and V move together", () => {
    // 667 + 667 thousandths, less the 74 of the pair.
    expect(widthOf("AV", 100)).toBeCloseTo(126, 0);
    expect(widthOf("A", 100) + widthOf("V", 100)).toBeCloseTo(133.4, 0);
  });
  it("is wider in bold and grows with the size", () => {
    expect(widthOf("Regrets", 20, "bold")).toBeGreaterThan(widthOf("Regrets", 20));
    expect(widthOf("Regrets", 40)).toBeCloseTo(widthOf("Regrets", 20) * 2, 6);
  });
  it("gives every Chinese or Japanese sign a full square", () => {
    expect(widthOf("猫と謝罪", 20)).toBe(80);
  });
  it("does not count accents that stand over a letter", () => {
    expect(widthOf("cafe\u0301", 20)).toBe(widthOf("cafe", 20));
    expect(widthOf("café", 20)).toBe(widthOf("cafe", 20));
  });
});

const texts = [
  "How to Apologise to a Cat You Have Just Stepped On | Small Regrets",
  "Straßenbahnhaltestellenverzeichnisse und andere Donaudampfschifffahrtsgesellschaften",
  "猫を踏んでしまったときの謝り方：座る、目をそらす、ゆっくりまばたきする。それが効く理由。",
  "word ".repeat(40),
  "👩‍👩‍👧‍👦".repeat(60),
  "a – b — c, d: e. f".repeat(6),
];

describe("cutting a text", () => {
  it.each(texts)("never shows more than there is room for: %s", (text) => {
    for (const room of [90, 172, 262, 580]) {
      for (const line of cutAtWord(text, 20, room).lines) expect(widthOf(line, 20)).toBeLessThanOrEqual(room);
      for (const line of cutAtEdge(text, 13, room).lines) expect(widthOf(line, 13)).toBeLessThanOrEqual(room);
      const block = cutAtLines(text, 15, room, 2, "bold");
      expect(block.lines.length).toBeLessThanOrEqual(2);
      for (const line of block.lines) expect(widthOf(line, 15, "bold")).toBeLessThanOrEqual(room);
    }
  });
  it.each(texts)("loses nothing on the way: %s", (text) => {
    // What is shown and what is lost are the whole text again, without spaces and signs at the seam.
    const bare = (one: string) => one.replace(/[\s…,;:.\-–—|·/]/g, "");
    for (const room of [90, 262, 580]) {
      for (const cut of [cutAtWord(text, 20, room), cutAtEdge(text, 20, room), cutAtLines(text, 20, room, 2)]) expect(bare(cut.lines.join("") + cut.lost)).toBe(bare(text));
    }
  });
  it("cuts after a whole word, and says what is gone", () => {
    const { lines, lost } = cutAtWord("How to Apologise to a Cat You Have Just Stepped On | Small Regrets", 20, 580);
    expect(lines).toEqual(["How to Apologise to a Cat You Have Just Stepped On | Small …"]);
    expect(lost).toBe("Regrets");
  });
  it("leaves a text alone that fits exactly", () => {
    const width = widthOf("Exactly as wide", 20);
    expect(cutAtWord("Exactly as wide", 20, Math.ceil(width)).lost).toBe("");
    expect(cutAtWord("Exactly as wide", 20, Math.floor(width) - 1).lost).toBe("wide");
  });
  it("wraps words and keeps them whole while there are lines left", () => {
    expect(cutAtLines("one two three", 20, Math.ceil(widthOf("one two", 20)), 3).lines).toEqual(["one two", "three"]);
  });
  it("breaks a single word that is wider than the card", () => {
    const { lines, lost } = cutAtLines("Donaudampfschifffahrt", 20, 80, 9);
    expect(lines.join("")).toBe("Donaudampfschifffahrt");
    expect(lost).toBe("");
  });
  it("shows nothing for nothing", () => {
    for (const text of ["", "  \n "]) {
      expect(cutAtWord(text, 20, 580)).toEqual({ lines: [], lost: "", width: 0 });
      expect(cutAtLines(text, 20, 580, 2)).toEqual({ lines: [], lost: "", width: 0 });
      expect(cutAtEdge(text, 20, 580)).toEqual({ lines: [], lost: "", width: 0 });
    }
  });
});

describe("shortening a text for good", () => {
  it.each([
    // The end of a sentence, although a part of the next one would fit as well
    ["The kettle is hot by now. Pour the water over the leaves, wait, and pour it into the cup.", "The kettle is hot by now.", false],
    ["你刚刚踩到了一只猫，该怎么道歉？这里有十二条经过验证的建议，适合每一位心怀愧疚的主人阅读", "你刚刚踩到了一只猫，该怎么道歉？", false],
    // A part of a sentence, where the sentence before it is only a few letters long
    ["Tea? A kettle for every kitchen we know, every guest and every Monday", "Tea? A kettle for every kitchen we know", false],
    ["Kettles for people who like it loud | Leaf & Kettle in the middle of Leeds", "Kettles for people who like it loud", false],
    // The point in a number is no end, and neither is a comma after one word
    ["Kettles, pots and jugs with room for 4.5 litres and more for all of your guests", "Kettles, pots and jugs with room for 4.5 litres", true],
    ["うちのねこにふんでしまったことをあやまるほうほうとそのあとのなかなおり", "うちのねこにふんでしまったことをあやまるほ", true],
  ])("%s", (text, short, torn) => {
    expect(startOf(text, 20, 420)).toEqual({ text: short, torn });
    expect(widthOf(short, 20)).toBeLessThanOrEqual(420);
    // After a torn end there is no room for the next word either.
    const [next = ""] = text.slice(short.length).trimStart().split(" ");
    if (torn) expect(widthOf(`${short} ${next}`, 20)).toBeGreaterThan(420);
    // One pixel less than all of it needs is too little, exactly as much is enough.
    expect(startOf(text, 20, Math.ceil(widthOf(text, 20))).text).toBe(text);
  });
});

it("counts letters as people do", () => {
  expect(countLetters("  Two   words ")).toBe(9);
  expect(countLetters("👩‍👩‍👧‍👦é🇩🇪")).toBe(3);
  expect(oneLine(" a\n\tb  c ")).toBe("a b c");
});

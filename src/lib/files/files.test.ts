import { crc32 as zlibSum } from "node:zlib";
import { describe, expect, it } from "vitest";
import { letterOf, separatorOf, textOf } from "./csv";
import { crc32, namer, zip } from "./zip";

/** Reads an archive from its index, as every program does, and trusts nothing it says about itself. */
function open(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const end = bytes.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  expect(at + view.getUint32(end + 12, true)).toBe(end);
  return Array.from({ length: count }, () => {
    expect(view.getUint32(at, true)).toBe(0x02014b50);
    const [sum, size, long, from] = [view.getUint32(at + 16, true), view.getUint32(at + 24, true), view.getUint16(at + 28, true), view.getUint32(at + 42, true)];
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + long));
    expect(view.getUint32(from, true)).toBe(0x04034b50);
    const start = from + 30 + view.getUint16(from + 26, true);
    const data = bytes.subarray(start, start + size);
    expect(zlibSum(data)).toBe(sum);
    const stamp = [view.getUint16(at + 12, true), view.getUint16(at + 14, true)];
    at += 46 + long;
    return { name, text: new TextDecoder().decode(data), stamp };
  });
}

describe("ZIP files", () => {
  const entries = [["home.html", "<title>Grüße 猫</title>"], ["猫.html", ""], ["b.txt", "x".repeat(70000)]] as const;
  it("can be opened, with every file as it went in", async () => {
    const blob = zip(entries.map(([name, text]) => ({ name, bytes: new TextEncoder().encode(text) })), new Date(2026, 11, 23, 14, 30, 8));
    const files = open(new Uint8Array(await blob.arrayBuffer()));
    expect(files.map(({ name, text }) => [name, text])).toEqual(entries.map((one) => [...one]));
    // 14:30:08 on 23 December 2026, as MS-DOS writes it.
    expect(files[0].stamp).toEqual([(14 << 11) | (30 << 5) | 4, (46 << 9) | (12 << 5) | 23]);
  });
  it("have the sum that zlib works out", () => {
    for (const text of ["", "a", "123456789", "Grüße"]) expect(crc32(new TextEncoder().encode(text))).toBe(zlibSum(new TextEncoder().encode(text)));
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });
});

it("gives files names that every system takes, and each name once", () => {
  const name = namer();
  expect(["a/b:c", "A-b-c", "", "https://www.example.com/x", "con", "..", "x".repeat(99)].map((one) => name(one, "html", "page"))).toEqual(["a-b-c.html", "A-b-c-2.html", "page.html", "example.com-x.html", "con-page.html", "page-2.html", `${"x".repeat(60)}.html`]);
});

describe("tables from a file", () => {
  it("are read in the encodings that spreadsheets write", () => {
    const text = "Titel;Größe\nÄpfel;1";
    const utf16 = new Uint8Array([0xff, 0xfe, ...Array.from(text).flatMap((letter) => [letter.charCodeAt(0) & 255, letter.charCodeAt(0) >> 8])]);
    const latin = Uint8Array.from(text, (letter) => letter.charCodeAt(0));
    expect(textOf(new TextEncoder().encode(text).buffer)).toBe(text);
    expect(textOf(utf16.buffer).replace("\ufeff", "")).toBe(text);
    expect(textOf(latin.buffer)).toBe(text);
  });
  it("are split at the sign that fits", () => {
    expect(["a,b;c\n1,2;3", "a;b\n1,5;2", "a\tb, c, d\n1\t2, 3, 4", 'a|"x,y,z"\n1|2', 'a,b\n5" pipe,2\nx,y', "alone"].map(separatorOf)).toEqual([",", ";", "\t", "|", ",", ","]);
    expect([0, 25, 26, 701, 702].map(letterOf)).toEqual(["A", "Z", "AA", "ZZ", "AAA"]);
  });
});

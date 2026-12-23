import { describe, expect, it } from "vitest";
import { faultText } from "@/lib/essay/grade";
import { jsonFault } from "./json";
import { charsets, jsonBlocks, link, links, meta, metas, readHead, strayInNoscript, titles } from "./read";
import { attribute, scan } from "./scan";

const page = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Tom &amp; Jerry&rsquo;s
    | Shop</title>
  <meta name="description" content='One "two" &lt;b&gt;'>
  <meta property="og:title" name="twitter:title" content="Both">
  <!-- <title>Not this one</title> -->
  <script>document.write("<title>Nor this one</title>")</script>
  <link rel="shortcut ICON" href=/favicon.ico>
  <img src="/pixel.gif">
  <link rel="canonical" href="https://example.com/late">
</head>
<body>
  <svg><title>A drawing</title></svg>
  <script type="application/ld+json">{"@type":"Thing"}</script>
</body>`;

describe("reading a head", () => {
  const head = readHead(page);
  it("reads values as a browser does", () => {
    expect(titles(head).map(({ value }) => value)).toEqual(["Tom & Jerry’s | Shop"]);
    expect(meta(head, "description")).toBe('One "two" <b>');
    expect(head.lang).toBe("en");
    expect(charsets(head)).toHaveLength(1);
  });
  it("finds one tag under both of its names", () => {
    expect(meta(head, "og:title")).toBe("Both");
    expect(meta(head, "twitter:title")).toBe("Both");
  });
  it("reads values without quotation marks and any word of rel", () => {
    expect(links(head, "icon").map(({ value }) => value)).toEqual(["/favicon.ico"]);
  });
  it("sees that an image ends the head, and in which line", () => {
    expect(head.end.why).toBe("stray");
    expect(head.end.line).toBe(12);
    expect(head.end.part?.name).toBe("img");
    expect(links(head, "canonical")[0].part.late).toBe(true);
    expect(link(head, "canonical")).toBe("https://example.com/late");
  });
  it("finds structured data in the body, but not the title of a drawing", () => {
    expect(jsonBlocks(head).map(({ text, part }) => [text, part.line])).toEqual([['{"@type":"Thing"}', 17]]);
  });
  it("remembers where every value stood", () => {
    const [description] = metas(head, "description");
    const content = description.part.attributes.find(({ name }) => name === "content");
    expect(page.slice(content?.valueFrom, content?.valueTo)).toBe('One "two" &lt;b&gt;');
    expect(description.part.line).toBe(7);
  });
});

describe("the end of the head", () => {
  const why = (html: string) => readHead(html).end.why;
  it("is where the standard puts it", () => {
    expect(why("<title>a</title></head><body>")).toBe("closed");
    expect(why("<title>a</title><body>")).toBe("body");
    expect(why("<title>a</title><div>")).toBe("stray");
    expect(why("<title>a</title>Hello")).toBe("text");
    expect(why("<title>a</title>")).toBe("open");
    expect(why("<base href=/><noscript><style>a{}</style></noscript><template><p>x</p></template><style>p>a{}</style>")).toBe("open");
  });
  it("knows where the body begins", () => {
    expect(readHead("<head></head><meta name=a content=b><body>").body).toBe(36);
    expect(readHead("<title>a</title>").body).toBeNull();
  });
  it("finds an image hidden in a noscript", () => {
    const [part] = scan('<noscript><img src="/pixel.gif"></noscript>');
    expect(strayInNoscript(part)).toBe("img");
    expect(strayInNoscript(scan("<noscript><link rel=stylesheet href=a.css></noscript>")[0])).toBeNull();
  });
  it("notices what is never closed", () => {
    expect(scan('<meta name="a content="b">')[0].attributes.map(({ name }) => name)).toEqual(["name", 'b"']);
    expect(scan('<title>a').at(-1)?.unclosed).toBe(true);
    expect(scan('<meta content="a>').at(-1)?.unclosed).toBe(true);
    expect(scan("<!-- a").at(-1)?.unclosed).toBe(true);
  });
  it("keeps the first of two attributes with the same name", () => {
    expect(attribute(scan("<html lang=de LANG=en>")[0], "lang")).toBe("de");
  });
});

describe("structured data that cannot be read", () => {
  // JSON.parse decides whether there is a fault. Ours says where it is and in which words.
  const samples: [string, string | null, number][] = [
    ['{"a":1,}', "comma-extra", 6],
    ['{"a" 1}', "colon-missing", 5],
    ['{"a":1 "b":2}', "comma-missing", 6],
    ["{“a”:1}", "quote-curly", 1],
    ["{'a':1}", "quote-single", 1],
    ["{a:1}", "name-bare", 1],
    ['{"a":"x\n"b":2}', "quote-open", 5],
    ['{"a":"two\nlines"}', "break", 9],
    ['{"a":1', "end-missing", 0],
    ['{"a":1} x', "after-end", 8],
    ["", "empty", 0],
    ["// hi\n{}", "comment", 0],
    ['{"a":01}', "value", 5],
    ['{"a":"\\q"}', "escape", 6],
    ['{"a":[1,{"b":null}],"c":-1.5e3,"d":true}', null, 0],
    ['  "x"  ', null, 0],
    ['{\u00a0"a":1}', "space", 1],
    ['{"a":"\u00a0"}', null, 0],
  ];
  it.each(samples)("agrees with the browser about %j", (text, fault, at) => {
    let fine = true;
    try {
      JSON.parse(text);
    } catch {
      fine = false;
    }
    const found = jsonFault(text);
    expect(found === null).toBe(fine);
    expect(found?.fault ?? null).toBe(fault);
    if (found) {
      expect(found.at).toBe(at);
      expect(faultText(found.fault).length).toBeGreaterThan(8);
    }
  });
  it("agrees with the browser after any slip of the finger", () => {
    const text = '{"a": [1, -2.5e3, {"b": null}], "c": "x\\u00e9 \\n", "d": true}';
    const valid = (one: string) => {
      try {
        JSON.parse(one);
        return true;
      } catch {
        return false;
      }
    };
    const slips = Array.from(text).flatMap((_, at) => [text.slice(0, at) + text.slice(at + 1), ...['"', ",", ":", "{", "}", "[", "]", "0", ".", "-", "\\", "n", " ", "\n", "\u00a0", "'", "/"].map((sign) => text.slice(0, at) + sign + text.slice(at))]);
    expect(slips.length).toBeGreaterThan(1000);
    expect(slips.filter((one) => (jsonFault(one) === null) !== valid(one))).toEqual([]);
  });
});

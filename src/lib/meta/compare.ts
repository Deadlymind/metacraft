// What changes when the new head takes the place of the old one.
import { attribute } from "@/lib/head/scan";
import { everything, type Head, isJsonLd, readHead } from "@/lib/head/read";
import { nodesOf, typesOf } from "@/lib/schema/check";

export type Change = { name: string; state: "same" | "changed" | "added" | "removed"; before: string; after: string };

type Entry = { key: string; name: string; value: string };

/** Each tag under a name that is the same in both heads. Repeated ones are numbered. */
function entries(head: Head, language: boolean): Entry[] {
  const list: Entry[] = [];
  const add = (name: string, value: string, own = name) => {
    const count = list.filter((one) => one.name === name).length;
    list.push({ key: `${own}\n${count}`, name, value: value.replace(/\s+/g, " ").trim() });
  };
  if (language && head.lang) add('<html lang="…">', head.lang);
  for (const part of everything(head)) {
    const get = (name: string) => attribute(part, name) ?? "";
    if (part.name === "title") add("<title>", part.text);
    else if (part.name === "meta") {
      if (attribute(part, "charset") !== null) add("charset", get("charset").toLowerCase());
      else {
        const name = (attribute(part, "property") ?? attribute(part, "name") ?? attribute(part, "http-equiv") ?? "").trim();
        if (name) add(name + (get("media") ? ` ${get("media")}` : ""), get("content"), name.toLowerCase());
      }
    } else if (part.name === "link") {
      const rel = get("rel").toLowerCase().trim();
      if (/\b(canonical|icon|apple-touch-icon(-precomposed)?|manifest|alternate|author|license|prev|next|amphtml)\b/.test(rel)) add(`rel="${rel}"${get("hreflang") ? ` ${get("hreflang")}` : ""}`, get("href"));
    } else if (isJsonLd(part)) {
      let data: unknown = null;
      try {
        data = JSON.parse(part.text);
      } catch {
        add("JSON-LD", part.text);
      }
      for (const node of nodesOf(data)) add(`JSON-LD ${typesOf(node)[0] ?? ""}`.trim(), JSON.stringify(node));
    }
  }
  return list;
}

export function compareHeads(before: string, after: string): Change[] {
  const heads = [before, after].map(readHead);
  // Tags without the root element say nothing about the language of their page.
  const whole = heads.every(({ hasHtml }) => hasHtml);
  const [old, now] = heads.map((head) => entries(head, whole));
  const list = now.map(({ key, name, value }): Change => {
    const was = old.find((one) => one.key === key);
    return { name, state: !was ? "added" : was.value === value ? "same" : "changed", before: was?.value ?? "", after: value };
  });
  for (const { key, name, value } of old) if (!now.some((one) => one.key === key)) list.push({ name, state: "removed", before: value, after: "" });
  const order = { changed: 0, removed: 1, added: 2, same: 3 };
  return list.sort((a, b) => order[a.state] - order[b.state]);
}

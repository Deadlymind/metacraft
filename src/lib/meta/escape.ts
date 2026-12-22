import { oneLine } from "@/lib/text/measure";

export { oneLine };

/** Escapes text for a double-quoted HTML attribute value. */
export function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Escapes text placed between tags, such as `<title>`. */
export function escapeText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Escapes text for XML element content and attribute values. */
export function escapeXml(value: string): string {
  return escapeAttr(value).replace(/'/g, "&apos;");
}

/**
 * JSON that is safe inside a `<script>` element: `<`, `>` and `&` are written as unicode
 * escapes so user text can never close the script tag or open a comment.
 */
export function jsonForScript(value: unknown, indent = 2): string {
  return JSON.stringify(value, null, indent)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/** Text that is safe to put inside an HTML comment. */
export function commentText(value: string): string {
  return oneLine(value).replace(/--+/g, "-").replace(/>/g, "");
}

const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** Marks a value that should be written as raw code, not as a string literal. */
export class RawCode {
  readonly code: string;
  constructor(code: string) {
    this.code = code;
  }
}

/**
 * Serialises a plain value as JavaScript source with unquoted keys where possible.
 * Strings go through JSON.stringify, so quotes, backslashes and line breaks are escaped.
 */
export function toJs(value: unknown, depth = 0): string {
  const pad = "  ".repeat(depth + 1);
  const end = "  ".repeat(depth);
  if (value instanceof RawCode) return value.code;
  // "</script" would end the script block of a Vue or Svelte file.
  if (typeof value === "string") return JSON.stringify(value).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029").replace(/<(?=[/!s])/gi, "\\u003c");
  if (typeof value === "number" || typeof value === "boolean" || value === null) return String(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const simple = value.every((v) => typeof v === "string" || typeof v === "number");
    if (simple && value.length <= 4) {
      const inline = `[${value.map((v) => toJs(v, depth)).join(", ")}]`;
      if (inline.length <= 72) return inline;
    }
    return `[\n${value.map((v) => pad + toJs(v, depth + 1)).join(",\n")},\n${end}]`;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== undefined);
    if (entries.length === 0) return "{}";
    return `{\n${entries
      .map(([k, v]) => `${pad}${IDENT.test(k) ? k : JSON.stringify(k)}: ${toJs(v, depth + 1)}`)
      .join(",\n")},\n${end}}`;
  }
  return "undefined";
}

/** The same as a PHP value: lists and named lists in short brackets, strings in single quotes. */
export function toPhp(value: unknown, depth = 0): string {
  const pad = "    ".repeat(depth + 1);
  const end = "    ".repeat(depth);
  if (typeof value === "string") return `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.length ? `[\n${value.map((v) => `${pad}${toPhp(v, depth + 1)},`).join("\n")}\n${end}]` : "[]";
  if (value && typeof value === "object") {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined);
    return entries.length ? `[\n${entries.map(([k, v]) => `${pad}${toPhp(k)} => ${toPhp(v, depth + 1)},`).join("\n")}\n${end}]` : "[]";
  }
  return "null";
}

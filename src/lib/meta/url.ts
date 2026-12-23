/** Parses an absolute http(s) URL, or returns null. */
export function parseUrl(value: string): URL | null {
  const v = value.trim();
  if (!/^https?:\/\//i.test(v)) return null;
  try {
    return new URL(v);
  } catch {
    return null;
  }
}

export function isAbsoluteUrl(value: string): boolean {
  return parseUrl(value) !== null;
}

/** Whether an address leads to an SVG. What stands behind the question mark does not count: `logo.png?from=logo.svg` is a PNG. */
export const isSvg = (value: string): boolean => /^[^?#]*\.svg([?#]|$)/i.test(value.trim());

/** Whether only the computer or the network of the person who wrote it can open an address. */
export function isPrivateAddress(value: string): boolean {
  const host = parseUrl(value)?.hostname ?? "";
  return /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\]|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|192\.168\.\d+\.\d+)$|\.(local|localhost|test|internal)$/.test(host);
}

/** `https://example.com` for a canonical URL, or "" when it cannot be parsed. */
export function originOf(value: string): string {
  return parseUrl(value)?.origin ?? "";
}

/** One part of a name such as `xn--bcher-kva` in its own letters (RFC 3492). */
function decodeLabel(label: string): string {
  if (!/^xn--/i.test(label)) return label;
  const text = label.slice(4);
  const cut = text.lastIndexOf("-");
  const out = cut > 0 ? Array.from(text.slice(0, cut), (letter) => letter.codePointAt(0) as number) : [];
  let code = 128;
  let at = 0;
  let bias = 72;
  let index = cut > 0 ? cut + 1 : 0;
  while (index < text.length) {
    const before = at;
    let weight = 1;
    for (let step = 36; ; step += 36) {
      const letter = text.charCodeAt(index++);
      const digit = letter >= 48 && letter < 58 ? letter - 22 : letter >= 65 && letter < 91 ? letter - 65 : letter >= 97 && letter < 123 ? letter - 97 : 36;
      if (digit > 35) return label;
      at += digit * weight;
      const limit = step <= bias ? 1 : step >= bias + 26 ? 26 : step - bias;
      if (digit < limit) break;
      weight *= 36 - limit;
    }
    const size = out.length + 1;
    let delta = before === 0 ? Math.floor((at - before) / 700) : (at - before) >> 1;
    delta += Math.floor(delta / size);
    let k = 0;
    for (; delta > 455; k += 36) delta = Math.floor(delta / 35);
    bias = k + Math.floor((36 * delta) / (delta + 38));
    code += Math.floor(at / size);
    if (code > 0x10ffff) return label;
    at %= size;
    out.splice(at++, 0, code);
  }
  return String.fromCodePoint(...out);
}

/** A host as people read it: `bücher.example`, not `xn--bcher-kva.example`. */
export const readableHost = (host: string): string => host.split(".").map(decodeLabel).join(".");

/** Host without `www.`, as link cards show it, or "" when there is no usable address. */
export function displayHost(value: string): string {
  const url = parseUrl(value);
  return url ? readableHost(url.hostname).replace(/^www\./, "") : "";
}

/** The parts of the path in readable letters: `blog`, `post`. */
export function breadcrumbPath(value: string): string[] {
  const url = parseUrl(value);
  if (!url) return [];
  return url.pathname
    .split("/")
    .filter(Boolean)
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    });
}

/** Resolves a path or URL against an origin. Returns "" when neither is usable. */
export function resolveUrl(value: string, origin: string): string {
  const v = value.trim();
  if (!v) return "";
  if (isAbsoluteUrl(v)) return v;
  if (!origin || /^[a-z][a-z\d+.-]*:/i.test(v)) return "";
  try {
    return new URL(v.startsWith("/") ? v : `/${v}`, origin).toString();
  } catch {
    return "";
  }
}

/** The same address written once: percent-encoded as a browser sends it, without a #fragment. */
export function plainUrl(value: string): string {
  const url = parseUrl(value);
  if (!url) return "";
  url.hash = "";
  return url.href;
}

/** Adds the leading @ to a handle and strips profile URLs down to the handle. */
export function normaliseHandle(value: string): string {
  let v = value.trim();
  if (!v) return "";
  const fromUrl = v.match(/^https?:\/\/(?:www\.|mobile\.)?(?:twitter|x)\.com\/@?([A-Za-z0-9_]+)/i);
  if (fromUrl) v = fromUrl[1];
  v = v.replace(/^@+/, "");
  return v ? `@${v}` : "";
}

export function splitLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

export function splitList(value: string): string[] {
  return value
    .split(",")
    .map((l) => l.trim())
    .filter(Boolean);
}

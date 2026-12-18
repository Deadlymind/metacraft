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

/** `https://example.com` for a canonical URL, or "" when it cannot be parsed. */
export function originOf(value: string): string {
  return parseUrl(value)?.origin ?? "";
}

/** Host without `www.`, for the previews. */
export function displayHost(value: string): string {
  const url = parseUrl(value);
  if (!url) return "example.com";
  return url.hostname.replace(/^www\./, "");
}

/** `example.com › blog › post` style breadcrumb for the search preview. */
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
  if (!origin) return "";
  try {
    return new URL(v.startsWith("/") ? v : `/${v}`, origin).toString();
  } catch {
    return "";
  }
}

/** Adds the leading @ to a handle and strips profile URLs down to the handle. */
export function normaliseHandle(value: string): string {
  let v = value.trim();
  if (!v) return "";
  const fromUrl = v.match(/^https?:\/\/(?:www\.)?(?:twitter|x)\.com\/@?([A-Za-z0-9_]+)/i);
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

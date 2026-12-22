// What a drawn link picture looks like, before anything is painted.
export const width = 1200;
export const height = 630;

export type Layout = "left" | "center" | "split" | "banner";
export type Letters = "headline" | "sans" | "serif" | "mono";

export type Design = {
  layout: Layout;
  background: "solid" | "gradient";
  color1: string;
  color2: string;
  /** Direction of the gradient in degrees, 0 is from left to right. */
  angle: number;
  textColor: string;
  accentColor: string;
  letters: Letters;
  /** null means: the same as on the page. */
  title: string | null;
  subtitle: string | null;
  label: string | null;
  pattern: "none" | "grid" | "dots";
};

export const defaultDesign: Design = {
  layout: "left",
  background: "solid",
  color1: "#0b24d6",
  color2: "#551a8b",
  angle: 35,
  textColor: "#ffffff",
  accentColor: "#a9f0b5",
  letters: "headline",
  title: null,
  subtitle: null,
  label: null,
  pattern: "none",
};

export const layouts: readonly { id: Layout; name: string; hint: string }[] = [
  { id: "left", name: "Left", hint: "Title and subtitle stacked on the left" },
  { id: "center", name: "Centred", hint: "Everything centred, logo on top" },
  { id: "split", name: "Split", hint: "Text on the left, logo panel on the right" },
  { id: "banner", name: "Banner", hint: "Big title with a footer bar" },
];

export type Palette = { name: string } & Pick<Design, "color1" | "color2" | "textColor" | "accentColor">;
export const palettes: readonly Palette[] = [
  { name: "Link", color1: "#0b24d6", color2: "#551a8b", textColor: "#ffffff", accentColor: "#a9f0b5" },
  { name: "Harbour", color1: "#0b3a5e", color2: "#0b72b9", textColor: "#ffffff", accentColor: "#7fd4ff" },
  { name: "Ink", color1: "#17171f", color2: "#2b3140", textColor: "#f5f6f8", accentColor: "#f4c04e" },
  { name: "Paper", color1: "#fbf7ef", color2: "#efe6d4", textColor: "#1c1a17", accentColor: "#b4532a" },
  { name: "Moss", color1: "#12372a", color2: "#3f7d58", textColor: "#f2f7ee", accentColor: "#f0d264" },
  { name: "Ember", color1: "#5a1024", color2: "#d9482b", textColor: "#fff6ee", accentColor: "#ffd28a" },
  { name: "Orchid", color1: "#2a1650", color2: "#8a3fd1", textColor: "#ffffff", accentColor: "#ffb3ec" },
];

/** Restores a design from a draft. Anything unknown falls back to the default. */
export function coerceDesign(value: unknown): Design {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const one = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => (allowed.includes(raw[key] as T) ? (raw[key] as T) : fallback);
  const colour = (key: "color1" | "color2" | "textColor" | "accentColor") => (typeof raw[key] === "string" && /^#[\da-f]{6}$/i.test(raw[key]) ? raw[key] : defaultDesign[key]);
  const words = (key: "title" | "subtitle" | "label") => (typeof raw[key] === "string" ? raw[key].slice(0, 300) : null);
  return {
    layout: one("layout", ["left", "center", "split", "banner"], "left"),
    background: one("background", ["solid", "gradient"], "solid"),
    color1: colour("color1"),
    color2: colour("color2"),
    angle: typeof raw.angle === "number" && Number.isFinite(raw.angle) ? Math.min(180, Math.max(0, Math.round(raw.angle))) : defaultDesign.angle,
    textColor: colour("textColor"),
    accentColor: colour("accentColor"),
    letters: one("letters", ["headline", "sans", "serif", "mono"], "headline"),
    title: words("title"),
    subtitle: words("subtitle"),
    label: words("label"),
    pattern: one("pattern", ["none", "grid", "dots"], "none"),
  };
}

/** Contrast of two colours as WCAG counts it, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const light = (colour: string) => {
    const [r, g, blue] = [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16) / 255).map((one) => (one <= 0.03928 ? one / 12.92 : ((one + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

/** How much of a picture is left when it is cut to another shape from the middle. */
export function crop(from: { width: number; height: number }, ratio: number) {
  const own = from.width / from.height;
  const keptW = own > ratio ? ratio / own : 1;
  const keptH = own > ratio ? 1 : own / ratio;
  return { keptW, keptH, lost: Math.round((1 - keptW * keptH) * 100), from: own > ratio ? ("sides" as const) : ("ends" as const), exact: Math.abs(own - ratio) < 0.01 };
}

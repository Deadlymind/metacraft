// Paints a link picture on a canvas of 1200 × 630 pixels.
import { contrast, type Design, height, type Letters, width } from "./design";

export type Words = { title: string; subtitle: string; label: string };
export type Logo = (CanvasImageSource & { width: number; height: number }) | null;

const families: Record<Letters, string> = {
  headline: '"Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif',
  sans: '"Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'Consolas, "SF Mono", Menlo, "Courier New", monospace',
};

/** Letters of Vietnamese that the headline typeface lacks. */
const missing = /[\u01a0\u01a1\u01af\u01b0\u1ea0-\u1ef1\u1ef4-\u1ef7]/;

/** The letters for a picture with this text. A word in two typefaces looks broken, so then all of it is set in the second one. */
export const familyFor = (letters: Letters, headline: string, text: string): string =>
  letters === "headline" && headline && !missing.test(text.normalize("NFC")) ? `${headline}, ${families.headline}` : families[letters];

/** Arabic, Hebrew and their relatives run from the right, whatever language the page around them has. */
export function runsRight(text: string): boolean {
  const letter = text.match(/\p{L}/u)?.[0] ?? "";
  return /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(letter);
}

type Context = CanvasRenderingContext2D;

const wide = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/;
/** Words, with every Chinese or Japanese sign on its own. */
const wordsOf = (text: string): string[] => text.match(new RegExp(`${wide.source}|[^\\s${wide.source.slice(1, -1)}]+\\s*|\\s+`, "g")) ?? [];

function wrap(ctx: Context, text: string, room: number): string[] {
  const lines: string[] = [];
  let line = "";
  const fits = (one: string) => ctx.measureText(one.trimEnd()).width <= room;
  for (const word of wordsOf(text.trim())) {
    if (fits(line + word) || !line.trim()) line += word;
    else {
      lines.push(line.trim());
      line = word;
    }
    // A word wider than the space is broken, but never inside an emoji.
    while (!fits(line) && Array.from(line).length > 1) {
      const signs = Array.from(line);
      let cut = signs.length - 1;
      while (cut > 1 && !fits(signs.slice(0, cut).join(""))) cut -= 1;
      lines.push(signs.slice(0, cut).join(""));
      line = signs.slice(cut).join("");
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

type Block = { lines: string[]; size: number; step: number };

function shorten(ctx: Context, lines: string[], most: number, room: number): string[] {
  if (lines.length <= most) return lines;
  const kept = lines.slice(0, most);
  const last = Array.from(kept[most - 1]);
  while (last.length > 1 && ctx.measureText(`${last.join("")}…`).width > room) last.pop();
  kept[most - 1] = `${last.join("").trimEnd()}…`;
  return kept;
}

/** The largest size at which the title has room, so that a short one is loud and a long one is whole. */
function fit(ctx: Context, text: string, family: string, room: number, most: number, start: number, floor: number): Block {
  for (let size = start; ; size -= 4) {
    ctx.font = `700 ${size}px ${family}`;
    const lines = wrap(ctx, text, room);
    const whole = wordsOf(text).every((word) => ctx.measureText(word.trimEnd()).width <= room);
    if ((lines.length <= most && whole) || size <= floor) return { lines: shorten(ctx, lines, most, room), size, step: Math.round(size * 1.1) };
  }
}

export function paint(canvas: HTMLCanvasElement, design: Design, words: Words, logo: Logo = null, headline = ""): void {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const title = words.title.trim();
  const subtitle = words.subtitle.trim();
  const label = words.label.trim();
  const family = familyFor(design.letters, headline, `${title}${subtitle}${label}`);
  const right = runsRight(`${title}${subtitle}${label}`);
  // Everything is laid out from the left and turned over for scripts that run from the right.
  const at = (x: number, w = 0) => (right ? width - x - w : x);
  const pad = 72;

  if (design.background === "solid") ctx.fillStyle = design.color1;
  else {
    const turn = (design.angle * Math.PI) / 180;
    const half = (Math.abs(Math.cos(turn)) * width + Math.abs(Math.sin(turn)) * height) / 2;
    const [x, y] = [Math.cos(turn) * half, Math.sin(turn) * half];
    const fade = ctx.createLinearGradient(width / 2 - x, height / 2 - y, width / 2 + x, height / 2 + y);
    fade.addColorStop(0, design.color1);
    fade.addColorStop(1, design.color2);
    ctx.fillStyle = fade;
  }
  ctx.fillRect(0, 0, width, height);
  if (design.pattern !== "none") {
    ctx.save();
    ctx.globalAlpha = design.pattern === "grid" ? 0.14 : 0.22;
    ctx.fillStyle = design.textColor;
    for (let x = 42; x < width; x += 42) {
      if (design.pattern === "grid") ctx.fillRect(x, 0, 1, height);
      else for (let y = 21; y < height; y += 42) ctx.fillRect(x - 2, y - 2, 4, 4);
    }
    if (design.pattern === "grid") for (let y = 42; y < height; y += 42) ctx.fillRect(0, y, width, 1);
    ctx.restore();
  }

  ctx.textBaseline = "alphabetic";
  ctx.direction = right ? "rtl" : "ltr";
  const centred = design.layout === "center";
  ctx.textAlign = centred ? "center" : right ? "right" : "left";

  const write = (block: Block, x: number, y: number): number => {
    block.lines.forEach((line, index) => ctx.fillText(line, x, y + index * block.step + block.size * 0.8));
    return y + block.lines.length * block.step;
  };
  const drawLogo = (x: number, y: number, w: number, h: number, middle = false): number => {
    if (!logo?.width || !logo.height) return 0;
    const scale = Math.min(w / logo.width, h / logo.height);
    const [own, tall] = [logo.width * scale, logo.height * scale];
    const left = middle ? x + (w - own) / 2 : x;
    ctx.drawImage(logo, at(left, own), y + (h - tall) / 2, own, tall);
    return own;
  };
  const small = (text: string, size: number, room: number, most: number): Block | null => {
    if (!text) return null;
    ctx.font = `400 ${size}px ${family}`;
    return { lines: shorten(ctx, wrap(ctx, text, room), most, room), size, step: Math.round(size * 1.34) };
  };
  /** Title and subtitle one below the other. Returns where they end. */
  const texts = (head: Block, sub: Block | null, x: number, y: number, gap: number) => {
    ctx.fillStyle = design.textColor;
    ctx.font = `700 ${head.size}px ${family}`;
    const end = write(head, x, y);
    if (!sub) return end;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.font = `400 ${sub.size}px ${family}`;
    const last = write(sub, x, end + gap);
    ctx.restore();
    return last;
  };
  const tallOf = (head: Block, sub: Block | null, gap: number) => head.lines.length * head.step + (sub ? gap + sub.lines.length * sub.step : 0);
  const line = (text: string, size: number, room: number): string => {
    ctx.font = `600 ${size}px ${family}`;
    return shorten(ctx, wrap(ctx, text, room), 1, room)[0] ?? "";
  };

  if (design.layout === "center") {
    const room = width - pad * 2.4;
    const head = fit(ctx, title, family, room, 3, 104, 48);
    const sub = small(subtitle, 34, room, 2);
    const above = logo ? 132 : 0;
    const low = label ? 66 : 0;
    let y = Math.max(40, (height - low - above - tallOf(head, sub, 24)) / 2);
    if (logo) drawLogo(pad, y, width - pad * 2, 96, true);
    y += above;
    texts(head, sub, width / 2, y, 24);
    if (label) {
      ctx.fillStyle = design.accentColor;
      ctx.fillText(line(label, 28, room), width / 2, height - 48);
    }
  } else if (design.layout === "split") {
    const panel = 780;
    ctx.fillStyle = design.accentColor;
    ctx.fillRect(at(panel, width - panel), 0, width - panel, height);
    if (logo) drawLogo(panel + 60, 130, width - panel - 120, height - 260, true);
    else {
      // Without a logo the panel carries the first letter, larger than the panel itself.
      ctx.save();
      ctx.beginPath();
      ctx.rect(at(panel, width - panel), 0, width - panel, height);
      ctx.clip();
      ctx.fillStyle = design.color1;
      ctx.textAlign = "center";
      ctx.font = `700 620px ${family}`;
      ctx.fillText(Array.from(label || title)[0]?.toUpperCase() ?? "", at(panel + (width - panel) / 2), height / 2 + 222);
      ctx.restore();
    }
    const room = panel - pad - 56;
    const head = fit(ctx, title, family, room, 5, 84, 44);
    const sub = small(subtitle, 30, room, 3);
    let y = Math.max(44, (height - (label ? 60 : 0) - tallOf(head, sub, 24)) / 2);
    if (label) {
      ctx.fillStyle = design.accentColor;
      ctx.fillText(line(label, 28, room), at(pad), y + 24);
      y += 60;
    }
    texts(head, sub, at(pad), y, 24);
  } else if (design.layout === "banner") {
    const bar = 116;
    ctx.fillStyle = design.accentColor;
    ctx.fillRect(0, height - bar, width, bar);
    const own = drawLogo(pad, height - bar + 22, 220, bar - 44);
    if (label) {
      ctx.fillStyle = contrast(design.accentColor, design.color1) >= contrast(design.accentColor, design.textColor) ? design.color1 : design.textColor;
      ctx.fillText(line(label, 32, width - pad * 2 - own - 24), at(pad + (own ? own + 24 : 0)), height - bar / 2 + 11);
    }
    const room = width - pad * 2;
    const head = fit(ctx, title, family, room, 3, 128, 52);
    const sub = small(subtitle, 34, room, 2);
    texts(head, sub, at(pad), Math.max(36, (height - bar - tallOf(head, sub, 22)) / 2), 22);
  } else {
    const own = drawLogo(pad, 60, 260, 76);
    if (label) {
      ctx.fillStyle = design.accentColor;
      ctx.fillText(line(label, 32, width - pad * 2 - own - 24), at(pad + (own ? own + 24 : 0)), 60 + 48);
    }
    const room = width - pad * 2;
    const head = fit(ctx, title, family, room, 3, 116, 48);
    const sub = small(subtitle, 34, room, 2);
    texts(head, sub, at(pad), height - 60 - tallOf(head, sub, 22), 22);
  }
}

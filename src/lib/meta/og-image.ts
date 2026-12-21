import { rtl, t as translate } from "@/i18n";

/** The built-in Open Graph image maker: everything is drawn on a 1200 × 630 canvas. */

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export type OgLayout = "left" | "center" | "split" | "banner";
export type OgFont = "sans" | "serif" | "mono";

export interface OgDesign {
  layout: OgLayout;
  background: "solid" | "gradient";
  color1: string;
  color2: string;
  /** Gradient direction in degrees, 0 = left to right. */
  angle: number;
  textColor: string;
  accentColor: string;
  font: OgFont;
  title: string;
  subtitle: string;
  /** Small line of text such as the site name or domain. */
  label: string;
  pattern: "none" | "grid" | "dots";
}

export const defaultDesign: OgDesign = {
  layout: "left",
  background: "gradient",
  color1: "#0b3a5e",
  color2: "#0b72b9",
  angle: 35,
  textColor: "#ffffff",
  accentColor: "#7fd4ff",
  font: "sans",
  title: "",
  subtitle: "",
  label: "",
  pattern: "grid",
};

export const layouts: { id: OgLayout; name: string; hint: string }[] = [
  { id: "left", name: "Left", hint: "Title and subtitle stacked on the left" },
  { id: "center", name: "Centred", hint: "Everything centred, logo on top" },
  { id: "split", name: "Split", hint: "Text on the left, logo panel on the right" },
  { id: "banner", name: "Banner", hint: "Big title with a footer bar" },
];

export const palettes: { name: string; color1: string; color2: string; textColor: string; accentColor: string }[] = [
  { name: "Harbour", color1: "#0b3a5e", color2: "#0b72b9", textColor: "#ffffff", accentColor: "#7fd4ff" },
  { name: "Ink", color1: "#111318", color2: "#2b3140", textColor: "#f5f6f8", accentColor: "#f4c04e" },
  { name: "Paper", color1: "#fbf7ef", color2: "#efe6d4", textColor: "#1c1a17", accentColor: "#b4532a" },
  { name: "Moss", color1: "#12372a", color2: "#3f7d58", textColor: "#f2f7ee", accentColor: "#f0d264" },
  { name: "Ember", color1: "#5a1024", color2: "#d9482b", textColor: "#fff6ee", accentColor: "#ffd28a" },
  { name: "Orchid", color1: "#2a1650", color2: "#8a3fd1", textColor: "#ffffff", accentColor: "#ffb3ec" },
];

const families: Record<OgFont, string> = {
  sans: '"Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'Consolas, "SF Mono", Menlo, "Courier New", monospace',
};

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\n/)) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || !line) {
        line = candidate;
      } else {
        lines.push(line);
        line = word;
      }
      // A single word wider than the box is broken by characters, wherever on the line it starts.
      while (ctx.measureText(line).width > maxWidth && line.length > 1) {
        let cut = line.length - 1;
        while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxWidth) cut -= 1;
        // Never between the two halves of an emoji.
        if (cut > 1 && /[\uD800-\uDBFF]$/.test(line.slice(0, cut))) cut -= 1;
        lines.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

interface Block {
  lines: string[];
  size: number;
  lineHeight: number;
}

/** Finds the largest font size at which the text fits the box, down to a floor. */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, family: string, maxWidth: number, maxLines: number, start: number, floor: number): Block {
  let size = start;
  for (;;) {
    ctx.font = `${weight} ${size}px ${family}`;
    const lines = wrap(ctx, text, maxWidth);
    // A word wider than the box means the size is still too big: shrink before breaking the word.
    const tooWide = text.split(/\s+/).some((w) => ctx.measureText(w).width > maxWidth);
    if ((lines.length <= maxLines && !tooWide) || size <= floor) {
      const kept = lines.slice(0, maxLines);
      if (lines.length > maxLines) {
        let last = kept[maxLines - 1];
        while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
        kept[maxLines - 1] = `${last.replace(/[\uD800-\uDBFF]$/, "").trimEnd()}…`;
      }
      return { lines: kept, size, lineHeight: Math.round(size * 1.14) };
    }
    size -= 4;
  }
}

function drawPattern(ctx: CanvasRenderingContext2D, design: OgDesign) {
  if (design.pattern === "none") return;
  ctx.save();
  ctx.globalAlpha = 0.09;
  ctx.strokeStyle = design.textColor;
  ctx.fillStyle = design.textColor;
  ctx.lineWidth = 1;
  const step = 42;
  if (design.pattern === "grid") {
    ctx.beginPath();
    for (let x = step; x < OG_WIDTH; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, OG_HEIGHT);
    }
    for (let y = step; y < OG_HEIGHT; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(OG_WIDTH, y + 0.5);
    }
    ctx.stroke();
  } else {
    ctx.globalAlpha = 0.14;
    for (let x = step / 2; x < OG_WIDTH; x += step) {
      for (let y = step / 2; y < OG_HEIGHT; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawBackground(ctx: CanvasRenderingContext2D, design: OgDesign) {
  if (design.background === "solid") {
    ctx.fillStyle = design.color1;
  } else {
    const rad = (design.angle * Math.PI) / 180;
    const cx = OG_WIDTH / 2;
    const cy = OG_HEIGHT / 2;
    const half = (Math.abs(Math.cos(rad)) * OG_WIDTH + Math.abs(Math.sin(rad)) * OG_HEIGHT) / 2;
    const g = ctx.createLinearGradient(cx - Math.cos(rad) * half, cy - Math.sin(rad) * half, cx + Math.cos(rad) * half, cy + Math.sin(rad) * half);
    g.addColorStop(0, design.color1);
    g.addColorStop(1, design.color2);
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, OG_WIDTH, OG_HEIGHT);
  drawPattern(ctx, design);
}

/** Draws the logo scaled to fit inside the box, aligned to `align` horizontally. Returns the drawn width. */
function drawLogo(ctx: CanvasRenderingContext2D, logo: CanvasImageSource & { width: number; height: number }, x: number, y: number, boxW: number, boxH: number, align: "left" | "center") {
  if (!logo.width || !logo.height) return 0;
  const scale = Math.min(boxW / logo.width, boxH / logo.height);
  const w = logo.width * scale;
  const h = logo.height * scale;
  const dx = align === "center" ? x + (boxW - w) / 2 : x;
  ctx.drawImage(logo, dx, y + (boxH - h) / 2, w, h);
  return w;
}

function drawLines(ctx: CanvasRenderingContext2D, block: Block, x: number, y: number): number {
  let cursor = y;
  for (const line of block.lines) {
    ctx.fillText(line, x, cursor + block.size * 0.82);
    cursor += block.lineHeight;
  }
  return cursor;
}

export type LogoSource = (CanvasImageSource & { width: number; height: number }) | null;

/** Renders the design. Safe to call on every change: it is a few milliseconds of canvas work. */
export function drawOgImage(canvas: HTMLCanvasElement, design: OgDesign, logo: LogoSource): void {
  canvas.width = OG_WIDTH;
  canvas.height = OG_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const family = families[design.font];
  const title = design.title.trim() || translate("Your page title");
  const subtitle = design.subtitle.trim();
  const label = design.label.trim();
  const pad = 80;

  drawBackground(ctx, design);
  ctx.textBaseline = "alphabetic";
  ctx.direction = rtl() ? "rtl" : "ltr";
  // Keep the explicit left and split layouts anchored even when the text runs RTL.
  ctx.textAlign = "left";

  if (design.layout === "center") {
    const maxWidth = OG_WIDTH - pad * 2.5;
    const t = fit(ctx, title, 800, family, maxWidth, 3, 84, 44);
    ctx.font = `400 34px ${family}`;
    const s = subtitle ? { lines: wrap(ctx, subtitle, maxWidth).slice(0, 2), size: 34, lineHeight: 46 } : null;
    const logoH = logo ? 96 : 0;
    const total = (logo ? logoH + 36 : 0) + t.lines.length * t.lineHeight + (s ? 22 + s.lines.length * s.lineHeight : 0);
    let y = Math.max(pad * 0.6, (OG_HEIGHT - total) / 2 - (label ? 20 : 0));
    if (logo) {
      drawLogo(ctx, logo, pad, y, OG_WIDTH - pad * 2, logoH, "center");
      y += logoH + 36;
    }
    ctx.textAlign = "center";
    ctx.fillStyle = design.textColor;
    ctx.font = `800 ${t.size}px ${family}`;
    y = drawLines(ctx, t, OG_WIDTH / 2, y);
    if (s) {
      ctx.globalAlpha = 0.82;
      ctx.font = `400 ${s.size}px ${family}`;
      drawLines(ctx, s, OG_WIDTH / 2, y + 22);
      ctx.globalAlpha = 1;
    }
    if (label) {
      ctx.fillStyle = design.accentColor;
      ctx.font = `600 26px ${family}`;
      ctx.fillText(label, OG_WIDTH / 2, OG_HEIGHT - 52);
    }
    ctx.textAlign = "left";
    return;
  }

  if (design.layout === "split") {
    const panelX = 760;
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = design.textColor;
    ctx.fillRect(panelX, 0, OG_WIDTH - panelX, OG_HEIGHT);
    ctx.restore();
    ctx.fillStyle = design.accentColor;
    ctx.fillRect(panelX - 6, 0, 6, OG_HEIGHT);
    if (logo) {
      drawLogo(ctx, logo, panelX + 60, 150, OG_WIDTH - panelX - 120, OG_HEIGHT - 300, "center");
    } else {
      // Without a logo the panel carries a large initial, so it never looks empty.
      const initial = [...(label || title)][0]?.toUpperCase() ?? "";
      ctx.fillStyle = design.textColor;
      ctx.globalAlpha = 0.9;
      ctx.textAlign = "center";
      ctx.font = `800 260px ${family}`;
      ctx.fillText(initial, panelX + (OG_WIDTH - panelX) / 2, OG_HEIGHT / 2 + 92);
      ctx.textAlign = "left";
      ctx.globalAlpha = 1;
    }
    const maxWidth = panelX - pad - 70;
    const t = fit(ctx, title, 800, family, maxWidth, 4, 72, 40);
    ctx.font = `400 30px ${family}`;
    const s = subtitle ? { lines: wrap(ctx, subtitle, maxWidth).slice(0, 3), size: 30, lineHeight: 42 } : null;
    const total = (label ? 58 : 0) + t.lines.length * t.lineHeight + (s ? 24 + s.lines.length * s.lineHeight : 0);
    let y = Math.max(pad * 0.7, (OG_HEIGHT - total) / 2);
    if (label) {
      ctx.fillStyle = design.accentColor;
      ctx.font = `700 26px ${family}`;
      ctx.fillText(label.toUpperCase(), pad, y + 24);
      y += 58;
    }
    ctx.fillStyle = design.textColor;
    ctx.font = `800 ${t.size}px ${family}`;
    y = drawLines(ctx, t, pad, y);
    if (s) {
      ctx.globalAlpha = 0.82;
      ctx.font = `400 ${s.size}px ${family}`;
      drawLines(ctx, s, pad, y + 24);
      ctx.globalAlpha = 1;
    }
    return;
  }

  if (design.layout === "banner") {
    const barH = 112;
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, OG_HEIGHT - barH, OG_WIDTH, barH);
    ctx.restore();
    ctx.fillStyle = design.accentColor;
    ctx.fillRect(0, OG_HEIGHT - barH, OG_WIDTH, 5);
    let x = pad;
    if (logo) x += drawLogo(ctx, logo, pad, OG_HEIGHT - barH + 26, 220, barH - 48, "left") + 24;
    ctx.fillStyle = design.textColor;
    ctx.font = `600 30px ${family}`;
    if (label) ctx.fillText(label, x, OG_HEIGHT - barH / 2 + 12);
    const maxWidth = OG_WIDTH - pad * 2;
    const t = fit(ctx, title, 800, family, maxWidth, 3, 96, 48);
    ctx.font = `400 34px ${family}`;
    const s = subtitle ? { lines: wrap(ctx, subtitle, maxWidth).slice(0, 2), size: 34, lineHeight: 46 } : null;
    const area = OG_HEIGHT - barH;
    const total = t.lines.length * t.lineHeight + (s ? 20 + s.lines.length * s.lineHeight : 0);
    let y = Math.max(40, (area - total) / 2);
    ctx.font = `800 ${t.size}px ${family}`;
    y = drawLines(ctx, t, pad, y);
    if (s) {
      ctx.globalAlpha = 0.82;
      ctx.font = `400 ${s.size}px ${family}`;
      drawLines(ctx, s, pad, y + 20);
      ctx.globalAlpha = 1;
    }
    return;
  }

  // "left": logo and label on top, title and subtitle anchored to the bottom left.
  let headerX = pad;
  if (logo) headerX += drawLogo(ctx, logo, pad, 64, 260, 72, "left") + 22;
  if (label) {
    ctx.fillStyle = design.textColor;
    ctx.font = `700 30px ${family}`;
    ctx.fillText(label, headerX, 64 + 46);
  }
  const maxWidth = OG_WIDTH - pad * 2 - 80;
  const t = fit(ctx, title, 800, family, maxWidth, 3, 84, 44);
  ctx.font = `400 34px ${family}`;
  const s = subtitle ? { lines: wrap(ctx, subtitle, maxWidth).slice(0, 2), size: 34, lineHeight: 46 } : null;
  const total = t.lines.length * t.lineHeight + (s ? 20 + s.lines.length * s.lineHeight : 0);
  let y = OG_HEIGHT - 76 - total;
  ctx.fillStyle = design.accentColor;
  ctx.fillRect(pad, y - 34, 96, 8);
  ctx.fillStyle = design.textColor;
  ctx.font = `800 ${t.size}px ${family}`;
  y = drawLines(ctx, t, pad, y);
  if (s) {
    ctx.globalAlpha = 0.82;
    ctx.font = `400 ${s.size}px ${family}`;
    drawLines(ctx, s, pad, y + 20);
    ctx.globalAlpha = 1;
  }
}

export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

/** How much of an image survives a centre crop to `ratio` (width / height). */
export function cropReport(width: number, height: number, ratio: number) {
  const current = width / height;
  const keptW = current > ratio ? (height * ratio) / width : 1;
  const keptH = current > ratio ? 1 : width / ratio / height;
  const lost = Math.round((1 - keptW * keptH) * 100);
  return {
    /** Fraction of the width and height that stays visible. */
    keptW,
    keptH,
    lostPercent: lost,
    axis: current > ratio ? ("sides" as const) : ("top and bottom" as const),
    exact: Math.abs(current - ratio) < 0.01,
  };
}

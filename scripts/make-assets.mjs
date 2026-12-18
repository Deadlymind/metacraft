// Generates the Open Graph image for the site itself (public/og.png).
// Run with: node scripts/make-assets.mjs
// Uses sharp, which is installed alongside Next.js. All artwork is drawn here.
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const font = "Segoe UI, Helvetica Neue, Arial, sans-serif";
const mono = "Consolas, Menlo, monospace";
const brand = "#0b72b9";

const code = [
  ["<title>", "Your page title", "</title>"],
  ['<meta name="description"', ' content="…"', ">"],
  ['<link rel="canonical"', ' href="https://…"', ">"],
  ['<meta property="og:image"', ' content="…/og.png"', ">"],
]
  .map(([a, b, c], i) => {
    const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return `<text x="706" y="${198 + i * 38}" font-family="${mono}" font-size="17" xml:space="preserve"><tspan fill="${brand}">${esc(a)}</tspan><tspan fill="#1f2933">${esc(b)}</tspan><tspan fill="${brand}">${esc(c)}</tspan></text>`;
  })
  .join("\n");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="${brand}" stroke-opacity=".13" stroke-width="1"/></pattern>
    <linearGradient id="card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b3a5e"/><stop offset="1" stop-color="${brand}"/></linearGradient>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur in="SourceAlpha" stdDeviation="16"/><feOffset dy="12"/><feComponentTransfer><feFuncA type="linear" slope=".18"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="1200" height="630" fill="#f7fafc"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <g transform="translate(72 70) scale(2.25)">
    <rect width="32" height="32" rx="7" fill="${brand}"/>
    <path d="M11.5 9.5 5.5 16l6 6.5M20.5 9.5l6 6.5-6 6.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="13.4" y="13.4" width="5.2" height="5.2" rx="1.2" fill="#fff"/>
  </g>
  <text x="164" y="122" font-family="${font}" font-size="40" font-weight="700" fill="#111827">Meta<tspan fill="${brand}">Craft</tspan></text>
  <text font-family="${font}" font-size="62" font-weight="800" fill="#111827" letter-spacing="-1.5">
    <tspan x="72" y="262">Meta tags that</tspan>
    <tspan x="72" y="334">look right</tspan>
    <tspan x="72" y="406" fill="${brand}">before you ship.</tspan>
  </text>
  <text x="72" y="474" font-family="${font}" font-size="24" fill="#4b5563">Meta tag, Open Graph and social preview generator.</text>
  <text x="72" y="510" font-family="${font}" font-size="24" fill="#4b5563">Free. Runs in your browser. Nothing is uploaded.</text>
  <g filter="url(#shadow)"><rect x="680" y="112" width="456" height="270" rx="18" fill="#fff"/></g>
  <rect x="680" y="112" width="456" height="270" rx="18" fill="none" stroke="#d9e1e8"/>
  <circle cx="706" cy="140" r="6" fill="#d5dbe1"/><circle cx="726" cy="140" r="6" fill="#d5dbe1"/><circle cx="746" cy="140" r="6" fill="#d5dbe1"/>
  <path d="M680 160h456" stroke="#e5eaef"/>
  ${code}
  <g filter="url(#shadow)"><rect x="792" y="340" width="344" height="218" rx="16" fill="#fff"/></g>
  <path d="M792 356a16 16 0 0 1 16-16h312a16 16 0 0 1 16 16v118H792z" fill="url(#card)"/>
  <rect x="816" y="412" width="44" height="6" rx="3" fill="#7fd4ff"/>
  <text x="816" y="448" font-family="${font}" font-size="24" font-weight="800" fill="#fff">Your link, previewed</text>
  <text x="816" y="500" font-family="${font}" font-size="12" letter-spacing="1" fill="#6b7280">EXAMPLE.COM</text>
  <rect x="816" y="512" width="230" height="12" rx="6" fill="#1f2933"/>
  <rect x="816" y="532" width="290" height="9" rx="4.5" fill="#cfd6dd"/>
  <rect x="792" y="340" width="344" height="218" rx="16" fill="none" stroke="#d9e1e8"/>
</svg>`;

const out = path.join(root, "public", "og.png");
await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(out);
console.log("wrote", path.relative(root, out));

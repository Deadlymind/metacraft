# MetaCraft

**Live site: [metacraft.deadlymind.com](https://metacraft.deadlymind.com)**

A free meta tag, Open Graph and social preview generator that runs entirely in the browser. There is no backend, database, authentication or paid API: tags are generated, HTML is audited and social images are drawn on the user's device.

## Two designs

Two designs of this app live at the same address: the classic one, which visitors see first, and the new one. The button in the header changes between them, and a cookie remembers the choice. This branch holds the classic design; the new one is in the branch [`new-design`](https://github.com/Deadlymind/metacraft/tree/new-design). `.github/workflows/publish.yml` builds both and publishes them together, and `src/design/` explains how the change works.

## Features

- **One form for the whole head**: title, description, canonical URL, site name, language and Open Graph locale, author, theme colour, and the charset and viewport tags.
- **Robots directives**: index or noindex, follow or nofollow, `max-snippet`, `max-image-preview`, `max-video-preview`, `nosnippet`, `noarchive`, `noimageindex` and `notranslate`, with the resulting value shown as you toggle.
- **Open Graph**: website, article, product and profile types, each with its own fields (published and modified dates, section and tags; price, currency, availability and brand; first name, last name and username).
- **Twitter / X cards**: `summary_large_image` or `summary`, with site and creator handles.
- **Icons**: link tags for a favicon, an SVG icon, an Apple touch icon and a web app manifest.
- **Length guidance**: character and approximate pixel-width counters for the title and description, with the usual desktop and mobile cut-off points marked on a ruler.
- **Checks**: warnings for missing tags (no description, no social image), malformed values (relative canonical or image URL, bad dates, bad currency codes) and conflicts (`nosnippet` with `max-snippet`, `noindex` with a sitemap entry, a blocking `robots.txt` on an indexable page, tag dimensions that do not match the image you added).
- **Social image check**: add or drop an image to see it in the previews. It stays in the tab's memory and is never uploaded. A crop check shows what survives at 1200 × 630 (1.91:1) and at 1:1.
- **Open Graph image maker**: draws a 1200 × 630 PNG from a title, subtitle, site label and optional logo, with four layouts, solid or gradient backgrounds, six palettes, three typefaces and two textures.
- **Previews**: a desktop and a mobile search result, a large link card, a compact link card and a chat app unfurl, in light and dark. They are generic mock-ups and do not copy any product's interface.
- **Output**, each with copy and download:
  - the full `<head>` block as HTML
  - a typed `metadata` (and `viewport`) export for the Next.js App Router
  - JSON-LD for WebSite, Organization, Article, Product, FAQPage and BreadcrumbList, each with a small form
  - a starting `robots.txt`
  - a minimal `sitemap.xml`
- **Import and audit**: paste a full page or just a `<head>`. The tags are parsed into the form, and an audit lists what is missing or duplicated with a score out of 100. The HTML is parsed with `DOMParser`, which does not run scripts or load resources.
- **Projects and presets**: the current form is saved automatically, named projects can be saved and reopened, and there are starter presets for a blog post, product page, landing page and portfolio. Everything is stored in `localStorage`.
- **Pages and SEO**: landing page, FAQ (with FAQPage JSON-LD), privacy policy, light and dark mode, Open Graph image, `sitemap.xml`, `robots.txt` and a web manifest.

## Tech stack

Next.js 16 (App Router, static export) · TypeScript · Tailwind CSS v4 · shadcn/ui (Radix) · Canvas 2D · Lucide icons · next-themes · Sonner

## Getting started

Requirements: Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Try http://localhost:3000/generator/?preset=blog to start from the blog post preset, or http://localhost:3000/generator/?import=1 to open the HTML audit.

### Scripts

| Script              | What it does                                                         |
| ------------------- | -------------------------------------------------------------------- |
| `npm run dev`       | Starts the development server                                        |
| `npm run build`     | Builds the static site into `out/` (then runs the export fix below)  |
| `npm start`         | Serves `out/` locally (runs `npx serve`)                             |
| `npm run lint`      | Runs ESLint                                                          |
| `npm run typecheck` | Generates route types and runs `tsc --noEmit`                        |
| `npm run check`     | Runs lint, type check and build together                             |

`node scripts/make-assets.mjs` regenerates the site's own Open Graph image (`public/og.png`). The artwork is drawn by the script.

## Configuration

| Variable               | Purpose                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | Your production URL, for example `https://metacraft.example.com`. Used for canonical URLs, Open Graph, the sitemap and robots.txt. Defaults to `http://localhost:3000`. **Set it at build time.** |

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain.com npm run build
```

On Windows PowerShell:

```powershell
$env:NEXT_PUBLIC_SITE_URL="https://your-domain.com"; npm run build
```

## Deployment

`next.config.ts` sets `output: "export"`, so `npm run build` produces a fully static site in `out/` that any static host can serve. The site uses trailing slashes (`/generator/` maps to `/generator/index.html`), so no rewrites are needed.

### Vercel

1. Import the repository in Vercel. The Next.js preset is detected automatically.
2. Add the `NEXT_PUBLIC_SITE_URL` environment variable.
3. Deploy. Vercel serves the static export.

### Netlify

- Build command: `npm run build`
- Publish directory: `out`
- Environment variable: `NEXT_PUBLIC_SITE_URL`

### Cloudflare Pages

- Framework preset: None
- Build command: `npm run build`
- Build output directory: `out`
- Environment variables: `NEXT_PUBLIC_SITE_URL`, and `NODE_VERSION=20` if needed

### GitHub Pages

Deploy the `out/` folder, for example with the `actions/upload-pages-artifact` and `actions/deploy-pages` actions after running `npm ci && npm run build`. Add an empty `out/.nojekyll` file so the `_next` folder is served.

The site expects to be served from the root of a domain (a custom domain or a `username.github.io` repository). To serve it from a project subpath such as `/metacraft`, add `basePath: "/metacraft"` to `next.config.ts`, include the subpath in `NEXT_PUBLIC_SITE_URL`, and update the absolute paths in `src/app/manifest.ts` and the sitemap link in `src/components/site/site-footer.tsx`.

### Any other static host (S3, nginx, Apache, …)

Upload the contents of `out/`. Serve `404.html` for unknown paths. For nginx:

```nginx
location / {
  try_files $uri $uri/ $uri.html =404;
}
error_page 404 /404.html;
```

### Building on Windows

Next.js 16.5 writes the per-page prefetch files of a static export with Windows path separators, which breaks client-side navigation (the next page stays empty). `scripts/fix-export.mjs` runs automatically after `npm run build` and renames those files. It does nothing on macOS and Linux, where the export is already correct.

## Project structure

```
src/
  app/
    (site)/               Landing page, generator (/generator), FAQ and privacy
    layout.tsx            Root layout, metadata, fonts, theme and toasts
    sitemap.ts, robots.ts, manifest.ts, icon.svg
  components/
    tool/
      workspace.tsx       State, toolbar, form tabs, previews, code and checks
      form-tabs.tsx       Page, Robots, Social, Icons and Files tabs
      image-tab.tsx       Social image fields, local image and crop check
      og-maker.tsx        Open Graph image maker dialog
      schema-tab.tsx      JSON-LD forms
      previews.tsx        Search result, link card and chat unfurl mock-ups
      output-panel.tsx    HTML, Next.js, JSON-LD, robots.txt and sitemap.xml
      import-dialog.tsx   Paste HTML, audit, load into the form
      projects-dialog.tsx Save, open and delete projects
      fields.tsx          Form fields and the length meter
    site/                 Header, footer, logo, theme toggle
    ui/                   shadcn/ui components
  lib/
    meta/
      types.ts            Project state, defaults, and validation of saved data
      tags.ts             Form state to an ordered list of head tags
      generate.ts         HTML, Next.js metadata, robots.txt and sitemap.xml
      jsonld.ts           JSON-LD builders
      escape.ts           HTML, XML, script-safe JSON and JavaScript escaping
      measure.ts          Pixel-width measuring, truncation and length reports
      validate.ts         Missing, malformed and conflicting tag checks
      parse.ts            HTML import and the audit score
      og-image.ts         Canvas renderer for the image maker, crop maths
      presets.ts          Starter presets
      storage.ts          Draft and projects in localStorage
      url.ts, download.ts Small helpers
scripts/
  make-assets.mjs         Generates the site's Open Graph image
  fix-export.mjs          Post-build fix for static exports built on Windows
public/og.png             Open Graph image
```

The form state is one plain object (`Project`: head fields, JSON-LD forms and file settings). `buildTags` turns it into an ordered list of tag descriptors, and every output is rendered from that list or from the same state, so the HTML, the Next.js object and the JSON-LD cannot drift apart. User text is escaped per output: HTML attributes and text for the head block, unicode escapes for `<`, `>` and `&` inside JSON-LD scripts, `JSON.stringify` string literals for the Next.js object, and XML entities for the sitemap.

## Privacy

Nothing a user types, pastes or adds is sent anywhere. The app is static HTML, CSS and JavaScript. Images are read with the browser File API and kept in memory only, and exports are generated as local downloads. The image at the social image URL is requested only when the user presses "Load the image from its URL". The things saved in `localStorage` are the light or dark theme preference, the current form and any saved projects.

## Limitations

- The previews are generic mock-ups. Real search engines and apps use their own fonts, spacing and cut-off points, change them over time, and may rewrite a title or description entirely.
- Pixel widths are measured with Arial on a canvas, the face search results are usually set in. On systems without Arial the substitute font shifts the numbers slightly.
- The cut-off points (about 580px for titles, 920px desktop and 680px mobile for descriptions) are common guidance, not published limits.
- The form covers four Open Graph types and two Twitter card types. On import, other types are read as `website` or `summary_large_image`, and only the first `og:image` is kept.
- Next.js has no built-in Open Graph product type, so product tags in the Next.js output go through `other`, which writes them with `name` rather than `property`.
- The image maker uses fonts installed on the device (a sans, a serif and a monospace stack), so the same design can look slightly different on another machine.
- The social image added for the preview is not saved with a project, and MetaCraft does not host images: the exported PNG has to be uploaded to your own site.
- The audit checks the tags in the HTML you paste. It does not fetch the page, follow redirects, or see tags that are added by JavaScript at runtime.
- Projects live in one browser's `localStorage`. They do not sync between devices and are removed when site data is cleared.

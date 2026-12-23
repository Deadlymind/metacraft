![MetaCraft: the title, description and picture of one page, with threads that lead to a search result, a browser tab, a chat, a feed and a screen reader](.github/screenshot.jpg)

# MetaCraft

**[metacraft.deadlymind.com](https://metacraft.deadlymind.com)**

One page, five readers. Write the title, description and picture of a web page once and see what a search engine, a browser tab, a chat, a feed and a screen reader make of it. MetaCraft writes the tags, marks the head of pages that exist already, and does the same for a whole list of pages. Everything happens in the browser: there is no server, no account and no upload.

## What it does

**One page, five readers**

- Threads lead from each part of the page to the readers that show it. Every change arrives at all five at once.
- Each reader cuts the text where its room ends, says how wide it is, and names the words that are lost.
- For computers and phones, in light and dark. The drawings are neutral and copy no network. They are close estimates, and the app says so.

**The generator**

- Title, description, address, robots rules, author, theme colour, Open Graph for websites, articles, products and profiles, the card for X, and icons.
- Code for HTML, Next.js, Nuxt, Astro, SvelteKit and PHP. All of it is written from one list of tags, so it says the same everywhere. Also JSON-LD, `robots.txt` and `sitemap.xml`, to copy or to download.
- Checks that lead into the field they are about. Where the answer is clear, a button puts it right.
- Structured data for articles, products, events, recipes, questions, breadcrumbs, organisations and websites. It names what Google requires, and says which results Google no longer shows.
- Links to other languages with `hreflang`. Paste the head of another version to see whether it links back.
- A picture from the device is checked for its size and for what is lost when a card crops it. Or make one of 1200 by 630 pixels from the title: four layouts, seven sets of colours, your own logo.

**Check a page**

- Paste the head of any page or open an HTML file. It comes back marked line by line, like a corrected essay: what is good, what is wrong and where, and what is missing.
- Load it into the form, and see beside the code which tags change, which are new and which would be gone.

**Many pages**

- Paste a table from a spreadsheet or open a CSV file with up to 2,000 pages. MetaCraft finds titles that are too long, missing descriptions, doubled texts, wrong addresses and pictures.
- Download the tags of every page as a ZIP for any of the six formats, or all of them as JSON or CSV.

**Nothing gets lost**

- The page and the list are kept in the browser, and 80 steps can be undone. Pages can be saved as projects, and a page that was replaced by another one can be opened again later.
- Every tool works with the mouse, with fingers and with the keyboard. Press `?` for the shortcuts and Ctrl+K for all commands.
- 20 languages, light and dark, and it works offline once it has been opened.

## About the numbers

Google publishes no maximum length for a title or a description and says that it shortens them to fit the device. MetaCraft uses what can be measured in results today: about 580 pixels for a title and 920 for a description on a computer. Sizes and rules for pictures, robots, structured data and languages follow the public pages of Google, Microsoft, Meta, LinkedIn and X as they were in December 2026. The points under "Check a page" are MetaCraft's own, and no search engine gives such a mark.

## Two designs

Two designs of this app live at the same address: the classic one, which visitors see first, and this new one. The button in the header changes between them, and a cookie remembers the choice. The branch `new-design` holds the finished state of the new design, [`main`](https://github.com/Deadlymind/metacraft/tree/main) the classic one. `.github/workflows/publish.yml` on `main` builds both and publishes them together, and `src/design/` explains how the change works. Work saved in the classic design turns up in the new one too, and is only read there.

## Privacy

What you type, paste or add never leaves the device. The page, its picture, the list of pages and the projects are kept in this browser together with the language and the theme, and the privacy page has a button that deletes the work. The one cookie there is remembers the design if you change it. A picture is loaded from its address only when you ask for it.

## How it is built

Next.js 16 as a static export, React 19, TypeScript and plain CSS. There is no component library.

- **One list of tags.** `buildTags(project)` decides which tags a page has. Each format is a way of writing down that list, and a test reads all of them back and compares.
- **Widths without a font.** `text/arial.ts` holds the advance widths and the kerning of Arial as numbers. A title measures the same on a phone without Arial, while the site is built and in the tests. Only scripts that the table does not cover are measured by the browser.
- **Threads.** `readers/threads.ts` turns places into paths. A browser test measures at six widths, from left to right and from right to left, that no thread runs across a word.
- **Marking.** `head/scan.ts` takes HTML apart by the rules of the standard and remembers where each part stood, so a remark points to the exact words in the pasted text. Nothing in it is run or loaded.
- **JSON-LD.** `head/json.ts` finds the first mistake in a block that a browser would refuse, and says in words what it is: a comma too many, a curly quotation mark, a space that is none.
- **Tables.** `files/csv.ts` works out the separator and the columns of a pasted table, also with line breaks and quotation marks inside a cell.
- **ZIP.** `files/zip.ts` writes ZIP files without a dependency.

```
src/
  app/                 Pages: home, generator, check, many pages, FAQ, privacy
  components/
    home/              The page with its threads, the essay, the picture maker
    tool/              The generator: form, readers, code, checks, windows
    readers/           The five readers and the example pictures
    essay/  pages/     The corrected head and the table
    form/  picture/    Fields, and the canvas of the picture maker
    site/              Header, footer, saved work
  lib/                 The engine, without React
    text/  readers/    Widths, cuts, and what each reader shows
    head/  essay/      Reading HTML, and marking it
    meta/  schema/     Tags, formats, checks, import, structured data
    pages/  files/     The table, CSV and ZIP
    picture/           Drawing the 1200 by 630 picture
  state/               What is kept between visits
  kit/                 Parts shared by all Loadout apps
e2e/                   Browser tests
```

## Development

Node.js 22 or newer.

```bash
npm ci
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck
npm test           # unit tests of the engine
npm run build      # static site in out/
npm run e2e        # browser tests against out/
```

`/generator/?preset=blog`, `product`, `landing` or `portfolio` opens the generator with an example, `?blank=1` with an empty form and `?import=1` with the import window. Set `NEXT_PUBLIC_SITE_URL` when you build for another address. `out/` can be served by any static host from the root of a domain.

## Limits

- The drawings use the letters of Arial and typical sizes. Real apps have their own letters, sizes and cuts, and change them.
- A search engine may write its own title or pick another sentence from the page, whatever the tags say.
- Pages are checked as pasted HTML. MetaCraft does not fetch pages from an address, because a browser may not read other sites.
- Pictures may have up to 40 MB, a list up to 2,000 pages.

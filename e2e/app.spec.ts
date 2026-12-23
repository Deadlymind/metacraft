// The main journeys: write a page and take its tags away, on a computer, on a phone and without a mouse; come back to
// the draft; pictures, projects, imports, languages and structured data; and work that an older version has saved.
import { expect, type Page, test } from "@playwright/test";
import { button, codeFor, copied, field, open, part, saved, section, tagsOf, undo, unzipped, view, dialog } from "./generator";
import { png } from "./samples";
import { calm, overflow, settle, shoot, watch } from "./site";

const title = 'Tea & "Biscuits" <now>';
const description = "A cup, a plate & nobody who counts.";

async function writePage(page: Page): Promise<void> {
  await field(page, "Title").fill(title);
  await field(page, "Description").fill(description);
  await field(page, "Address").fill("https://tea.example/biscuits?for=two&sugar=1");
}

test("writes tags that a browser reads as they were meant, and finds the draft again", async ({ page }) => {
  const problems = watch(page);
  await open(page, "/generator/");
  await expect(page.getByText("This is an example")).toBeVisible();
  await writePage(page);
  await expect(part(page, "search", "title")).toHaveText(title);
  await expect(part(page, "feed", "address")).toHaveText("tea.example");
  await expect(part(page, "voice", "title")).toContainText(title);

  const code = await copied(page);
  await expect(page.getByText("Copied HTML.")).toBeVisible();
  const tags = await tagsOf(page, code);
  expect(tags.title).toBe(title);
  expect(tags.meta).toMatchObject({
    charset: "utf-8",
    viewport: "width=device-width, initial-scale=1",
    description,
    "og:title": title,
    "og:description": description,
    "og:url": "https://tea.example/biscuits?for=two&sugar=1",
    "og:type": "article",
    "og:image": "https://www.example.com/images/offended-cat.png",
    "og:image:width": "1200",
    "og:image:height": "630",
    "twitter:card": "summary_large_image",
  });
  expect(tags.links).toContainEqual(["canonical", "https://tea.example/biscuits?for=two&sugar=1", ""]);
  expect(tags.data).toHaveLength(1);
  expect(tags.data[0]).toMatchObject({ "@type": "Article", headline: title, description });
  expect(tags.body).toBe("");

  // The file is the same as what was copied, letter by letter.
  const file = await saved(page, () => button(page, "Download head.html").click());
  expect(file.name).toBe("head.html");
  expect(file.bytes.toString("utf8").trim()).toBe(code.trim());

  await undo(page).click();
  await expect(part(page, "feed", "address")).toHaveText("example.com");
  await undo(page).click();
  await expect(field(page, "Description")).toHaveValue(/Sit down on the floor/);
  await button(page, "Redo").click();
  await button(page, "Redo").click();
  await expect(field(page, "Address")).toHaveValue("https://tea.example/biscuits?for=two&sugar=1");

  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(field(page, "Title")).toHaveValue(title);
  await expect(field(page, "Description")).toHaveValue(description);
  expect((await tagsOf(page, await copied(page))).title).toBe(title);
  expect(problems).toEqual([]);
});

test("says the same in every format, and remembers which one was chosen", async ({ page }) => {
  await open(page, "/generator/");
  await field(page, "Title").fill("Tea at Four");
  for (const [name, file, piece] of [
    ["Next.js", "metadata.ts", 'title: "Tea at Four"'],
    ["Nuxt", "head.vue", "Tea at Four"],
    ["Astro", "Head.astro", "Tea at Four"],
    ["SvelteKit", "Head.svelte", 'const title = "Tea at Four";'],
    ["PHP", "head.php", "'Tea at Four'"],
  ]) {
    await codeFor(page, name);
    await expect(page.locator(".pane-side .code")).toContainText(piece);
    expect(await copied(page)).toContain(piece);
    expect((await saved(page, () => button(page, `Download ${file}`).click())).name).toBe(file);
  }
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Code for")).toHaveValue("php");
});

test("marks what is wrong and puts it right", async ({ page }) => {
  await open(page, "/generator/");
  await field(page, "Address").fill("http://localhost:3000/tea");
  await field(page, "Description").fill("");
  await view(page, "Checks").click();
  // On a computer the form and the readers stay beside the checks.
  await expect(field(page, "Title")).toBeVisible();
  await expect(part(page, "search", "title")).toBeInViewport();
  await expect(page.locator('[data-check="canonical:private"]')).toContainText("Only your own computer or network can reach this address.");
  await expect(page.locator('[data-check="description:none"]')).toBeVisible();
  // A press on a remark leads into the field it is about.
  await section(page, "Files").click();
  await page.locator('[data-check="description:none"] .check-go').click();
  await expect(field(page, "Description")).toBeFocused();
  await page.keyboard.type("Hot water, leaves and patience, explained by people who forget the milk every time.");
  await expect(page.locator('[data-check="description:none"]')).toHaveCount(0);

  await page.locator('[data-check="title:long"]').getByRole("button", { name: "Leave out the site name" }).click();
  await expect(field(page, "Title")).toHaveValue("How to Apologise to a Cat You Have Just Stepped On");
  await expect(page.locator('[data-check="title:long"]')).toHaveCount(0);

  // The page is somebody's own by now, but its picture and its author still belong to the cat. That is named and
  // stands in no code any more after one press for each part of the form.
  await field(page, "Title").fill("Tea for people who forget the milk");
  await field(page, "Address").fill("https://tea.example/milk/");
  const leftover = page.locator('[data-check^="example:"]');
  await expect(leftover).toHaveCount(4);
  await expect(page.locator('[data-check="example:page"]')).toContainText("“Small Regrets” and “Nell Quill”");
  await expect(page.locator('.entry[data-left] >> text="Author"')).toBeVisible();
  expect(await copied(page)).toContain("offended-cat.png");
  await expect(page.getByText("Some of it is still from the example, see “Checks”.")).toBeVisible();
  await view(page, "Checks").click();
  for (let left = 4; left; left -= 1) {
    await leftover.first().getByRole("button", { name: "Empty" }).press("Enter");
    await expect(leftover).toHaveCount(left - 1);
  }
  expect(await copied(page)).not.toMatch(/example\.com|Nell Quill|Regrets|\bcat\b/i);
  await undo(page).click();
  await expect(leftover).toHaveCount(1);
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(leftover).toHaveCount(0);

  await field(page, "Site name").fill("Tea Time");
  await field(page, "Author").fill("Ada Leaf");
  await section(page, "Picture").click();
  await field(page, "Picture address").fill("https://tea.example/milk.png");
  await field(page, "The picture in words").fill("A jug of milk that nobody remembers");
  await section(page, "Social").click();
  await field(page, "Published").fill("2026-12-20");
  await view(page, "Checks").click();
  await expect(page.getByText("Nothing to correct.")).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("does the same job with the thumb", async ({ page }) => {
    const problems = watch(page);
    await open(page, "/generator/");
    await writePage(page);
    // The result stands right above the form while it is being written.
    await expect(page.locator('.peek [data-part="title"]')).toHaveText(title);
    await expect(page.locator(".peek")).toBeInViewport();

    // Each view opens at its top, and the tabs never leave their place.
    const tabs = page.getByRole("tablist", { name: "View" });
    await page.locator('.pane-form [data-field="includeBasics"]').scrollIntoViewIfNeeded();
    const below = await page.evaluate(() => scrollY);
    expect(below).toBeGreaterThan(300);
    const places: number[] = [];
    for (const [name, first] of [["Readers", ".pane-readers .reader-search .drawing"], ["Code", ".code-pane > p"], ["Checks", ".pane-side"], ["Compare", ".pane-side .empty"]]) {
      await view(page, name).tap();
      await expect(page.locator(first)).toBeInViewport();
      places.push(Math.round((await tabs.boundingBox())?.y ?? -1));
      expect(await overflow(page)).toEqual([]);
    }
    expect(new Set(places).size, String(places)).toBe(1);
    await view(page, "Page").tap();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(below - 60);
    await expect(page.locator('.pane-form [data-field="includeBasics"]')).toBeInViewport();

    await view(page, "Readers").tap();
    await expect(part(page, "chat", "title")).toContainText("Tea");
    const tags = await tagsOf(page, await copied(page));
    expect(tags.title).toBe(title);
    expect(tags.meta["og:description"]).toBe(description);

    await view(page, "Page").tap();
    await page.waitForTimeout(1200);
    await page.reload();
    await expect(field(page, "Title")).toHaveValue(title);
    expect(problems).toEqual([]);
  });

  test("scrolls a long window down to its last button, and no further", async ({ page }) => {
    await open(page, "/generator/");
    await section(page, "Picture").tap();
    await button(page, "Make a picture").tap();
    const maker = dialog(page, "Make a picture");
    const last = maker.getByRole("button").last();
    await expect(last).not.toBeInViewport();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
    // The picture is still there to be seen, whatever is changed down here.
    await expect(maker.locator(".painted").first()).toBeInViewport({ ratio: 0.95 });
    // The window itself stays where it is. What is hidden in it once made it scroll into the empty.
    const below = await maker.evaluate((one) => {
      one.scrollTop = 5000;
      return one.scrollTop;
    });
    expect(below).toBe(0);
  });
});

/** Presses Tab until something has the focus, as somebody without a mouse does. */
async function tabTo(page: Page, target: string, back = false): Promise<void> {
  for (let presses = 0; presses < 60; presses += 1) {
    if (await page.evaluate((selector) => document.activeElement?.matches(selector), target)) return;
    await page.keyboard.press(back ? "Shift+Tab" : "Tab");
  }
  throw new Error(`${target} cannot be reached with Tab`);
}

test("one page, five readers, and all of it without a mouse", async ({ page }) => {
  await open(page, "/");
  await tabTo(page, "#page-title");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Lost Teapots of Leeds");
  for (const reader of ["search", "tab", "chat", "feed", "voice"]) await expect(page.locator(`.reader-${reader} [data-part="title"]`).filter({ visible: true }).first()).toContainText("Lost Teapots of Leeds");
  await tabTo(page, "#page-text");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Three of them pour.");
  await expect(page.locator('.reader-search [data-part="description"]').filter({ visible: true }).first()).toHaveText("Three of them pour.");
  await shoot(page, "app-home-written");
  // One reader alone, with its name as the switch.
  await tabTo(page, ".reader-chat .reader-name button");
  await page.keyboard.press("Enter");
  await expect(page.locator(".stage")).toHaveAttribute("data-only", "chat");
  await page.keyboard.press("Enter");

  await tabTo(page, ".intro .btn", true);
  await page.keyboard.press("Enter");
  await page.waitForURL("**/generator/");
  await expect(field(page, "Title")).toHaveValue("Lost Teapots of Leeds");
  await expect(field(page, "Description")).toHaveValue("Three of them pour.");
  // Arrow keys move through the sections, and a section leads on into its fields.
  await tabTo(page, '.sections [role="tab"]');
  await page.keyboard.press("ArrowRight");
  await expect(section(page, "Social")).toBeFocused();
  await tabTo(page, '[data-field="ogTitle"] textarea');
  await page.keyboard.type("Look at these teapots");
  await expect(part(page, "feed", "title")).toHaveText("Look at these teapots");
  await expect(part(page, "search", "title")).toHaveText("Lost Teapots of Leeds");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page.getByText("Copied HTML.")).toBeVisible();
  const { meta } = await tagsOf(page, await page.evaluate(() => navigator.clipboard.readText()));
  expect(meta["og:title"]).toBe("Look at these teapots");
});

for (const [width, height, lang] of [[1440, 900, "en"], [1240, 800, "en"], [1440, 900, "ar"], [1024, 768, "en"], [768, 1024, "ar"], [390, 844, "en"], [390, 844, "ar"], [320, 640, "de"]] as const)
  test(`no thread runs across words at ${width} pixels in ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/?lang=${lang}`);
    await page.waitForFunction((code) => document.documentElement.lang === code, lang);
    await settle(page, 600);
    await expect(page.locator(".threads .thread")).toHaveCount(12);
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter((one) => one.playState === "running").length)).toBe(0);
    const crossed = await page.evaluate(() => {
      const words: { box: DOMRect; text: string }[] = [];
      const walker = document.createTreeWalker(document.querySelector(".stage") as Element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.nodeValue?.trim() || !node.parentElement?.checkVisibility()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const box of range.getClientRects()) if (box.width > 3) words.push({ box, text: node.nodeValue.trim().slice(0, 40) });
      }
      const found = new Set<string>();
      for (const path of document.querySelectorAll<SVGPathElement>(".threads .thread > path:first-child")) {
        const place = path.getScreenCTM() as DOMMatrix;
        const reader = path.closest("[data-reader]")?.getAttribute("data-reader");
        for (let at = 0, end = path.getTotalLength(); at <= end; at += 3) {
          const { x, y } = path.getPointAtLength(at).matrixTransform(place);
          for (const { box, text } of words) if (x > box.left + 1 && x < box.right - 1 && y > box.top + 3 && y < box.bottom - 3) found.add(`${reader} over “${text}”`);
        }
      }
      return [...found];
    });
    expect(crossed).toEqual([]);
  });

test("the header keeps to one line where the words are long", async ({ page }) => {
  for (const lang of ["ru", "uk", "es", "fr"]) {
    await page.goto(`/generator/?lang=${lang}`);
    await page.waitForFunction((code) => document.documentElement.lang === code, lang);
    await calm(page);
    for (const width of [1440, 1280, 1100, 1024]) {
      await page.setViewportSize({ width, height: 800 });
      const tall = await page.locator(".top").evaluate((top) => top.getBoundingClientRect().height);
      expect(tall, `${lang} at ${width} pixels`).toBeLessThan(64);
    }
  }
});

test("shows a picture from the device without sending it anywhere", async ({ page, baseURL }) => {
  const sent: string[] = [];
  page.on("request", (request) => {
    const own = request.url().startsWith(baseURL ?? "-") || /^(blob|data):/.test(request.url());
    if (!own || !/^(GET|HEAD)$/.test(request.method())) sent.push(`${request.method()} ${request.url()}`);
  });
  await open(page, "/generator/");
  await section(page, "Picture").click();
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), button(page, "Choose a file").click()]);
  await chooser.setFiles(png(1000, 800, () => [30, 120, 60, 255], "kettle.png"));
  await expect(page.getByText("1,000 × 800 pixels").or(page.getByText("1000 × 800 pixels"))).toBeVisible();
  await expect(page.getByText("Smaller than 1200 × 630")).toBeVisible();
  // 1000 pixels at 1.91 to 1 are 524 of 800 in height, so 34 or 35 percent go.
  await expect(page.locator(".cut").first()).toContainText("35% is cut off at the top and the bottom.");
  await expect(page.locator(".cut").nth(1)).toContainText("20% is cut off at the sides.");
  await expect(page.locator('.reader-feed img[src^="blob:"]')).toBeVisible();
  const { meta } = await tagsOf(page, await copied(page));
  expect(meta).toMatchObject({ "og:image": "https://www.example.com/images/offended-cat.png", "og:image:width": "1000", "og:image:height": "800" });
  // The words described the picture before.
  await expect(field(page, "The picture in words")).toHaveValue("");

  // A file that is no picture is refused in words, and the picture stays.
  const [again] = await Promise.all([page.waitForEvent("filechooser"), button(page, "Replace").click()]);
  await again.setFiles({ name: "broken.png", mimeType: "image/png", buffer: Buffer.from("not a picture") });
  await expect(page.getByText("The image could not be read. Try a PNG or JPEG.")).toBeVisible();
  await expect(page.locator('.reader-feed img[src^="blob:"]')).toBeVisible();

  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator('.reader-feed img[src^="blob:"]')).toBeVisible();
  expect(sent).toEqual([]);
});

test("makes a picture with the title of the page", async ({ page }) => {
  await open(page, "/generator/");
  await field(page, "Title").fill("Tea at Four | Small Regrets");
  await section(page, "Picture").click();
  await button(page, "Make a picture").click();
  const maker = dialog(page, "Make a picture");
  await expect(maker.getByLabel("Title", { exact: true })).toHaveValue("Tea at Four");
  await maker.getByRole("button", { name: "Split" }).click();
  await maker.getByRole("button", { name: "Harbour" }).click();
  await shoot(page, "app-maker");
  const file = await saved(page, () => maker.getByRole("button", { name: "Download PNG" }).click());
  expect(file.name).toBe("Tea at Four.png");
  expect(file.bytes.toString("latin1", 1, 4)).toBe("PNG");
  expect([file.bytes.readUInt32BE(16), file.bytes.readUInt32BE(20)]).toEqual([1200, 630]);

  await maker.getByRole("button", { name: "Use in the previews" }).click();
  await expect(maker).toBeHidden();
  await expect(page.locator('.reader-chat img[src^="blob:"]')).toBeVisible();
  await undo(page).click();
  await expect(page.locator('.reader-chat img[src^="blob:"]')).toHaveCount(0);
});

test("keeps projects, and nothing is lost with one press", async ({ page }) => {
  await open(page, "/generator/");
  await field(page, "Title").fill("Tea shop");
  await button(page, "Projects").click();
  const shelf = dialog(page, "Projects");
  await expect(shelf.getByText("Nothing saved yet.")).toBeVisible();
  await shelf.getByLabel("Save the current form as").fill("Kettles");
  await shelf.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved “Kettles” in this browser.")).toBeVisible();
  await shelf.locator(".window-top").getByRole("button", { name: "Close" }).click();
  await field(page, "Title").fill("Coffee shop");
  // The same name again takes the place of the first, and can be taken back.
  await button(page, "Projects").click();
  await shelf.getByRole("button", { name: "Replace", exact: true }).click();
  const replaced = page.locator("[data-kit]").filter({ hasText: "Saved in place of the older “Kettles”." });
  await replaced.getByRole("button", { name: "Undo" }).last().click();
  // The list waits for whatever is still being written.
  await shelf.locator(".window-top").getByRole("button", { name: "Close" }).click();
  await button(page, "Projects").click();
  await expect(shelf.locator(".projects > li")).toHaveCount(1);
  await page.reload();
  await button(page, "Projects").click();
  await expect(shelf.locator(".projects > li")).toHaveCount(1);
  await shelf.locator(".project-open").click();
  await expect(field(page, "Title")).toHaveValue("Tea shop");
  // What was open before can be brought back, also later.
  await button(page, "Projects").click();
  await expect(shelf.getByRole("heading", { name: "Replaced lately" })).toBeVisible();
  await expect(shelf.locator(".projects").last()).toContainText("Coffee shop");
  await shelf.getByRole("button", { name: "Delete Kettles" }).click();
  await expect(shelf.getByText("Nothing saved yet.")).toBeVisible();
  await page.locator("[data-kit]").filter({ hasText: "Deleted “Kettles”." }).getByRole("button", { name: "Undo" }).last().click();
  await expect(shelf.locator(".project-open").first()).toContainText("Kettles");
});

const oldHead = `<html lang="de"><head>
<title>Teekannen &amp; mehr</title>
<meta name="description" content="Drei davon gießen.">
<link rel="canonical" href="https://tee.example/kannen">
<meta property="og:title" content="Kannen">
<meta name="geo.region" content="DE-SN">
</head>`;

test("takes over the head of a page and shows what changes", async ({ page }) => {
  await open(page, "/generator/?import=1");
  const desk = dialog(page, "Import HTML");
  await expect(button(page, "Load these tags into the form")).toBeDisabled();
  await expect(desk.getByLabel("The head of your page, or the whole page")).toBeFocused();
  await desk.getByLabel("The head of your page, or the whole page").fill(oldHead);
  await expect(desk.getByRole("status")).toContainText("of 100 points.");
  await button(page, "Load these tags into the form").click();
  await expect(field(page, "Title")).toHaveValue("Teekannen & mehr");
  await expect(field(page, "Language")).toHaveValue("de");
  // The tag it does not know is named, not dropped in silence.
  await expect(page.locator(".compare-notes")).toContainText("geo.region");
  await expect(page.locator('.changes [data-state="removed"]')).toContainText("geo.region");

  await field(page, "Title").fill("Teekannen");
  const change = page.locator('.changes [data-state="changed"]').first();
  await expect(change.locator("del")).toHaveText("Teekannen & mehr");
  await expect(change.locator("ins")).toHaveText("Teekannen");
  await undo(page).click();
  await undo(page).click();
  await expect(field(page, "Title")).toHaveValue(/How to Apologise to a Cat/);
});

test("opens examples from a link, and the draft before stays in reach", async ({ page }) => {
  await open(page, "/generator/");
  await field(page, "Title").fill("My own page");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  for (const [link, name] of [["product", "Product page"], ["portfolio", "Portfolio"]]) {
    await page.goto(`/generator/?preset=${link}`);
    await expect(page.getByText(`Opened the example “${name}”.`)).toBeVisible();
    expect(new URL(page.url()).search).toBe("");
  }
  await page.goto("/generator/?blank=1");
  await expect(field(page, "Title")).toHaveValue("");
  await expect(page.locator(".pane-side .code")).not.toContainText("og:title");
  await button(page, "Projects").click();
  await dialog(page, "Projects").locator(".project-open", { hasText: "My own page" }).click();
  await expect(field(page, "Title")).toHaveValue("My own page");
});

test("links the versions in other languages, and checks whether they link back", async ({ page }) => {
  await open(page, "/generator/");
  await field(page, "Address").fill("https://tea.example/en/");
  await section(page, "Languages").click();
  await button(page, "Add a language").click();
  await page.getByLabel("Language 1", { exact: true }).fill("de");
  await expect(page.locator(".language-name")).toHaveText("German");
  await page.getByLabel("Address of version 1").fill("https://tea.example/de/");
  await page.getByLabel("For everybody else (x-default)").fill("https://tea.example/");
  await expect.poll(async () => (await tagsOf(page, await copied(page))).links.filter(([rel]) => rel === "alternate")).toEqual([
    ["alternate", "https://tea.example/en/", "en"],
    ["alternate", "https://tea.example/de/", "de"],
    ["alternate", "https://tea.example/", "x-default"],
  ]);
  await button(page, "Check whether they link back").click();
  const links = dialog(page, "Do they link back?");
  await links.getByLabel("Paste the head of another version").fill('<html lang="de"><head><link rel="canonical" href="https://tea.example/de/"><link rel="alternate" hreflang="de" href="https://tea.example/de/"><link rel="alternate" hreflang="en" href="https://tea.example/english/"></head>');
  await expect(links.getByRole("status")).toContainText("This is the version for de.");
  await expect(links.getByRole("status")).toContainText("It does not link to x-default: https://tea.example/");
  await expect(links.getByRole("status")).toContainText("For en it points to https://tea.example/english/ and not to https://tea.example/en/.");
});

test("builds structured data and says what a search engine misses", async ({ page }) => {
  await open(page, "/generator/?blank=1");
  await field(page, "Title").fill("Night of Tea");
  await section(page, "Structured data").click();
  await page.getByRole("checkbox", { name: "Event" }).check();
  const start = page.locator('[data-field="schema.event.startDate"]');
  await expect(start.locator(".field-issue")).toContainText("startDate is missing");
  await field(page, "Starts").fill("21.05.2027");
  await expect(start.locator(".field-issue")).toBeVisible();
  await field(page, "Starts").fill("2027-05-21T19:30");
  await expect(start.locator(".field-issue")).toHaveCount(0);

  // A check leads to its field far down in the form, and the page around the form stays where it is.
  await view(page, "Checks").click();
  await page.locator(".check-go", { hasText: "location.address is missing" }).click();
  await expect(field(page, "Street and number")).toBeFocused();
  await expect(field(page, "Street and number")).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await field(page, "Place").fill("Halfway Hall");
  await field(page, "City").fill("Leeds");
  await codeFor(page, "JSON-LD");
  const [event] = (await tagsOf(page, await copied(page))).data;
  expect(event).toMatchObject({ "@context": "https://schema.org", "@type": "Event", name: "Night of Tea", startDate: "2027-05-21T19:30", location: { "@type": "Place", name: "Halfway Hall", address: { addressLocality: "Leeds" } } });
});

test("takes a double click for one press", async ({ page }) => {
  await open(page, "/generator/");
  const slowly = { delay: 60 };
  // The second half would fall on the veil and close the window again.
  await button(page, "Import HTML").dblclick(slowly);
  await expect(dialog(page, "Import HTML")).toBeVisible();
  await expect(dialog(page, "Import HTML").getByRole("textbox")).toBeFocused();
  await page.keyboard.press("Escape");
  await button(page, "Projects").click();
  await button(page, "Save").dblclick(slowly);
  await expect(page.getByText(/^Saved “.*” in this browser\.$/)).toBeVisible();
  await expect(page.getByText(/^Saved in place of/)).toHaveCount(0);
  await expect(dialog(page, "Projects").locator(".projects > li")).toHaveCount(1);
  await page.keyboard.press("Escape");
  // Each line that goes makes the next one move up, right under the pointer.
  await section(page, "Languages").click();
  for (let count = 0; count < 3; count += 1) await button(page, "Add a language").click();
  const lines = page.locator(".rows > li");
  await button(page, "Remove language 1").dblclick(slowly);
  await expect(lines).toHaveCount(2);
  await button(page, "Remove language 1").click();
  await expect(lines).toHaveCount(1);
  // Only what is pressed again and again on purpose counts both. Each press takes back one line.
  await undo(page).dblclick(slowly);
  await expect(lines).toHaveCount(3);

  await page.goto("/pages/");
  await expect(page.locator(".many-find")).toContainText("6 pages");
  await button(page, "Remove page 2").dblclick(slowly);
  await expect(page.locator(".many-find")).toContainText("5 pages");
  await button(page, "Add a page").dblclick(slowly);
  await expect(page.locator(".many-find")).toContainText("6 pages");
  await expect(page.locator('[data-page="1"]').getByLabel("Title")).toBeFocused();
  const files: string[] = [];
  page.on("download", (file) => files.push(file.suggestedFilename()));
  await button(page, "Download").dblclick(slowly);
  await expect.poll(() => files.length).toBe(1);
  await page.waitForTimeout(600);
  expect(files).toHaveLength(1);
});

test("writes robots.txt and a sitemap for the whole site", async ({ page }) => {
  await open(page, "/generator/");
  await field(page, "Address").fill("https://tea.example/en/");
  await section(page, "Files").click();
  await field(page, "Disallowed paths").fill("/admin/\n/my page/");
  await codeFor(page, "robots.txt");
  expect(await copied(page)).toBe("User-agent: *\nDisallow: /admin/\nDisallow: /my%20page/\n\nSitemap: https://tea.example/sitemap.xml\n");
  await field(page, "Pages").fill("/\n/about/?a=1&b=2");
  await codeFor(page, "sitemap.xml");
  const file = await saved(page, () => button(page, "Download sitemap.xml").click());
  const addresses = await page.evaluate((text) => Array.from(new DOMParser().parseFromString(text, "application/xml").getElementsByTagName("loc"), (one) => one.textContent), file.bytes.toString("utf8"));
  expect(addresses).toEqual(["https://tea.example/", "https://tea.example/about/?a=1&b=2"]);
});

test("checks a whole list of pages and hands out a file for each", async ({ page }) => {
  await open(page, "/pages/");
  await expect(page.locator(".many-find")).toContainText("6 pages");
  await button(page, "Paste a table").click();
  const paste = dialog(page, "Paste a table");
  await expect(paste.getByRole("textbox")).toBeFocused();
  // As wide as the window, although no other page was visited before.
  const [wide, room] = await Promise.all([paste.getByRole("textbox"), paste.locator(".window-label")].map((one) => one.evaluate((element) => element.getBoundingClientRect().width)));
  expect(wide).toBe(room);
  await expect(button(page, "Load the pages")).toBeDisabled();
  await paste.getByRole("textbox").fill("Title\tDescription\tURL\nTea\tA cup, with milk.\t/tea/\nCoffee\tA cup, without.\t/coffee/\nTea\tA cup, with ice.\t/tea/\n");
  await button(page, "Load 3 pages").click();
  await expect(page.getByText("Loaded 3 pages.")).toBeVisible();
  await expect(page.locator(".many-find")).toContainText("3 pages");
  const line = (number: number) => page.locator(`[data-page="${number}"]`);
  await expect(line(1)).toContainText("The same title as page 3.");
  await expect(line(3)).toContainText("The same address as page 1.");
  // The museum of the example has nothing to do with these cups.
  await expect(page.getByLabel("Site name")).toHaveValue("");
  await expect(page.getByLabel("Address of the site")).toHaveValue("");
  await expect(line(1)).toContainText("give the address of the site above");

  await page.getByLabel("Address of the site").fill("https://cups.example");
  await line(3).getByRole("button", { name: "Edit" }).click();
  await line(3).getByLabel("Title").fill("Iced tea");
  await line(3).getByLabel("Address").fill("/iced/");
  await line(3).getByRole("button", { name: "Done" }).click();
  await expect(line(1).locator(".ledger-remarks > li")).toHaveCount(0);
  await expect(line(3).locator(".ledger-title")).toHaveText("Iced tea");

  const packed = await saved(page, () => button(page, "Download").click());
  expect(packed.name).toBe("pages.zip");
  const files = unzipped(packed.bytes);
  expect(Object.keys(files)).toEqual(["tea.html", "coffee.html", "iced.html", "sitemap.xml"]);
  const iced = await tagsOf(page, files["iced.html"]);
  expect(iced.title).toBe("Iced tea");
  expect(iced.meta["og:description"]).toBe("A cup, with ice.");
  expect(iced.links).toContainEqual(["canonical", "https://cups.example/iced/", ""]);
  expect(files["sitemap.xml"].match(/<loc>.*?<\/loc>/g)).toEqual(["<loc>https://cups.example/tea/</loc>", "<loc>https://cups.example/coffee/</loc>", "<loc>https://cups.example/iced/</loc>"]);
  await page.getByLabel("What to download").selectOption("json");
  const json = JSON.parse((await saved(page, () => button(page, "Download").click())).bytes.toString("utf8")) as { url: string; title: string }[];
  expect(json.map(({ url, title: name }) => [url, name])).toEqual([["https://cups.example/tea/", "Tea"], ["https://cups.example/coffee/", "Coffee"], ["https://cups.example/iced/", "Iced tea"]]);

  await line(2).getByRole("button", { name: "Remove page 2" }).click();
  await expect(page.locator(".many-find")).toContainText("2 pages");
  await undo(page).click();
  await expect(line(2)).toContainText("Coffee");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator(".many-find")).toContainText("3 pages");
  // One of them goes on into the generator.
  await line(3).getByRole("button", { name: "Open in the generator" }).click();
  await page.waitForURL("**/generator/");
  await expect(field(page, "Title")).toHaveValue("Iced tea");
  await expect(field(page, "Address")).toHaveValue("https://cups.example/iced/");
});

test("marks a head line by line, out of the clipboard and out of a file", async ({ page }) => {
  await open(page, "/check/");
  const mark = page.getByRole("status").filter({ hasText: "of 100 points." });
  await expect(mark).toBeVisible();
  await button(page, "Mark your own page").click();
  await expect(page.getByLabel("The head of your page, or the whole page")).toBeFocused();
  // What is pasted comes back corrected at once, and what is typed on request.
  await page.evaluate(() => navigator.clipboard.writeText("<title>Tea</title>"));
  await page.keyboard.press("ControlOrMeta+v");
  await expect(page.locator(".essay-lines > li").first()).toContainText("<title>Tea</title>");
  await expect(mark).toContainText("things to correct.");
  await expect(mark).toBeFocused();
  await button(page, "Change the text").click();
  await page.keyboard.press("ControlOrMeta+End");
  await page.keyboard.insertText('\n<meta name="description" content="Hot">');
  await expect(page.getByLabel("The head of your page, or the whole page")).toHaveValue('<title>Tea</title>\n<meta name="description" content="Hot">');
  await button(page, "Show the marks").click();
  await expect(page.locator(".essay-lines > li").nth(1)).toContainText('content="Hot"');

  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), button(page, "Open an HTML file").click()]);
  // Many old pages are not written in UTF-8.
  await chooser.setFiles({ name: "kannen.html", mimeType: "text/html", buffer: Buffer.from(oldHead.replace("<head>", '<head>\n<meta charset="windows-1252">'), "latin1") });
  await expect(page.locator(".essay-lines")).toContainText("Drei davon gießen.");
  await button(page, "Load these tags into the form").click();
  await page.waitForURL("**/generator/");
  await expect(field(page, "Title")).toHaveValue("Teekannen & mehr");
  await expect(field(page, "Description")).toHaveValue("Drei davon gießen.");
  await expect(page.locator('.changes [data-state="removed"]')).toContainText("geo.region");
});

// What the version before the redesign kept in the browser, shortened.
const oldDraft = JSON.stringify({ meta: { title: "My soup", description: "Good soup, slowly made.", canonical: "https://pots.example/soup", siteName: "Pots", lang: "de", maxSnippet: "-1", ogType: "website", twitterCard: "summary" }, schema: { inHead: true }, files: { robotsMode: "allow", disallow: "/admin/", sitemapUrls: "/", lastmod: true, includeSitemapLine: true, changefreq: "", sitemapUrl: "" } });
const oldProjects = JSON.stringify([{ id: "p1", name: "Bread page", savedAt: 1764800000000, data: { meta: { title: "Bread" } } }]);

test("opens what an older version has saved, and leaves it as it is", async ({ page }) => {
  await page.addInitScript(([draft, projects]) => {
    if (localStorage.getItem("metacraft:draft:v1")) return;
    localStorage.setItem("metacraft:draft:v1", draft);
    localStorage.setItem("metacraft:projects:v1", projects);
  }, [oldDraft, oldProjects]);
  await open(page, "/generator/");
  await expect(field(page, "Title")).toHaveValue("My soup");
  await expect(field(page, "Language")).toHaveValue("de");
  expect((await tagsOf(page, await copied(page))).meta).toMatchObject({ description: "Good soup, slowly made.", "twitter:card": "summary" });
  await button(page, "Projects").click();
  await dialog(page, "Projects").locator(".project-open", { hasText: "Bread page" }).click();
  await expect(field(page, "Title")).toHaveValue("Bread");
  expect(await page.evaluate(() => [localStorage.getItem("metacraft:draft:v1"), localStorage.getItem("metacraft:projects:v1")])).toEqual([oldDraft, oldProjects]);

  // Only the button on the privacy page deletes it. It says how much there is, and one press is not enough.
  await open(page, "/privacy/");
  await button(page, "Clear saved work").click();
  await expect(page.getByRole("group", { name: "This deletes your page, your list and 1 project for good." })).toBeFocused();
  await button(page, "Keep it").click();
  await expect(button(page, "Clear saved work")).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem("metacraft:projects:v1"))).toBe(oldProjects);
  await button(page, "Clear saved work").click();
  await button(page, "Delete everything").click();
  await expect(page.getByText("Saved work deleted, in both designs.")).toBeVisible();
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("metacraft:")))).toEqual([]);
});

// Pages and projects that people save in one design and look for in the other. Runs with both designs behind the
// real web server.
import { expect, type Page, test } from "@playwright/test";
import { listen, open, stored } from "./both/steps";

const page1 = "Ferries to the islands";
const page2 = "Ferries to the islands in winter";
const own = "Prices for the ferries";

/** What the classic design keeps, letter by letter. */
const classic = async (page: Page) => {
  const all = await stored(page);
  return { page: all["local metacraft:draft:v1"], projects: all["local metacraft:projects:v1"] };
};

/** Types a title in the classic design and saves the form there as a project. */
async function saveClassic(page: Page, title: string, name: string): Promise<void> {
  await open(page, "/generator/", "classic");
  await page.locator("#f-title").fill(title);
  await page.getByRole("button", { name: "Projects" }).click();
  const shelf = page.getByRole("dialog");
  await shelf.getByLabel("Save the current form as").fill(name);
  await shelf.getByRole("button", { name: "Save", exact: true }).click();
  await expect(shelf.getByText(name, { exact: true })).toBeVisible();
  // The classic design writes the open page a moment later.
  await expect.poll(async () => (await classic(page)).page).toContain(title);
}

const title = (page: Page) => page.locator(".pane-form").getByLabel("Title", { exact: true });
const shelf = (page: Page) => page.getByRole("dialog", { name: "Projects" });
/** A saved project. Below them stands a second list, of pages that were replaced lately. */
const project = (page: Page, name: string) => shelf(page).locator(".projects").first().locator(".project-open", { hasText: name });

test("a page and projects from the classic design are there in the new one, and stay in both", async ({ page }) => {
  const faults = listen(page);
  await saveClassic(page, page1, "Harbour");
  const before = await classic(page);

  // Nothing is open in the new design yet, so it goes on with the page of the classic one.
  await open(page, "/generator/", "new");
  await expect(title(page)).toHaveValue(page1);
  await page.getByRole("button", { name: "Projects" }).click();
  await expect(project(page, "Harbour")).toHaveCount(1);
  await shelf(page).getByLabel("Save the current form as").fill("Prices");
  await shelf(page).getByRole("button", { name: "Save", exact: true }).click();
  await expect(project(page, "Prices")).toHaveCount(1);
  await shelf(page).locator(".window-top").getByRole("button", { name: "Close" }).click();
  await title(page).fill(own);
  await expect(page.locator(".bar .saved")).toContainText("Saved");
  await page.reload();
  await expect(title(page)).toHaveValue(own);
  // The classic design keeps its own page and its own list, letter by letter.
  expect(await classic(page)).toEqual(before);

  // Later the page there is changed, and one more project is saved. The page here stays open and the other is offered.
  await saveClassic(page, page2, "Winter");
  const later = await classic(page);
  await open(page, "/generator/", "new");
  await expect(page.getByText("You also changed this in the classic design.")).toBeVisible();
  await expect(title(page)).toHaveValue(own);
  await page.getByRole("button", { name: "Open that version" }).click();
  await expect(title(page)).toHaveValue(page2);
  await page.locator(".bar").getByRole("button", { name: "Undo" }).click();
  await expect(title(page)).toHaveValue(own);
  await page.getByRole("button", { name: "Projects" }).click();
  for (const name of ["Harbour", "Prices", "Winter"]) await expect(project(page, name)).toHaveCount(1);
  expect(await classic(page)).toEqual(later);
  expect(faults).toEqual([]);
});

test("the button on the privacy page deletes the work of both designs, after a question", async ({ page }) => {
  const faults = listen(page);
  await saveClassic(page, page1, "Harbour");
  await open(page, "/privacy/", "new");
  await page.getByRole("button", { name: "Clear saved work" }).click();
  await expect(page.getByRole("group", { name: "This deletes your page, your list and 1 project for good." })).toBeVisible();
  expect((await classic(page)).projects).toContain("Harbour");
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect.poll(() => classic(page)).toEqual({ page: undefined, projects: undefined });

  await open(page, "/generator/", "new");
  await expect(title(page)).toHaveValue(/How to Apologise to a Cat/);
  await open(page, "/generator/", "classic");
  await page.getByRole("button", { name: "Projects" }).click();
  await expect(page.getByRole("dialog").getByText("Nothing saved yet.")).toBeVisible();
  expect(faults).toEqual([]);
});

test("robots.txt of the classic design keeps the spaces of an address", async ({ page }) => {
  const faults = listen(page);
  await open(page, "/generator/", "classic");
  await page.getByRole("tablist", { name: "Form sections" }).getByRole("tab", { name: "Files" }).click();
  await page.locator("#f-disallow").fill("/my page/\nDisallow: /timetable 2025/\nhttps://ferries.example/cart/");
  await page.getByRole("tablist", { name: "Result views" }).getByRole("tab", { name: "Code" }).click();
  await page.getByRole("tablist", { name: "Output format" }).getByRole("tab", { name: "robots.txt" }).click();
  // "/mypage/" was another address, and the page that nobody should find stood open.
  for (const line of ["Disallow: /my%20page/", "Disallow: /timetable%202025/", "Disallow: /cart/"]) await expect(page.getByLabel("robots.txt output")).toContainText(line);
  expect(faults).toEqual([]);
});

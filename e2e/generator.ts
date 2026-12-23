// What a visitor does in the generator, as steps for the tests.
import { readFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";
import { settle } from "./site";

export async function open(page: Page, route: string): Promise<void> {
  await page.goto(route);
  await settle(page);
}

/** A field of the form by its name. */
export const field = (page: Page, name: string) => page.locator(".pane-form").getByLabel(name, { exact: true });
export const section = (page: Page, name: string) => page.getByRole("tablist", { name: "Sections" }).getByRole("tab", { name });
export const view = (page: Page, name: string) => page.getByRole("tablist", { name: "View" }).getByRole("tab", { name });
/** A part of what one of the five readers shows. */
export const part = (page: Page, reader: "search" | "tab" | "chat" | "feed" | "voice", name: string) => page.locator(`.pane-readers .reader-${reader} [data-part="${name}"]`);
export const dialog = (page: Page, name: string) => page.getByRole("dialog", { name });
export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** The button in the bar. A message may offer another one with the same name. */
export const undo = (page: Page) => page.locator(".bar").getByRole("button", { name: "Undo" });

/** Which code Copy and Download take. */
export const codeFor = (page: Page, name: string) => page.getByLabel("Code for").selectOption({ label: name });

export async function copied(page: Page): Promise<string> {
  await page.evaluate(() => navigator.clipboard.writeText("nothing yet"));
  await button(page, "Copy").click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).not.toBe("nothing yet");
  return page.evaluate(() => navigator.clipboard.readText());
}

/** The file that a press on something saves. */
export async function saved(page: Page, press: () => Promise<void>): Promise<{ name: string; bytes: Buffer }> {
  const [download] = await Promise.all([page.waitForEvent("download"), press()]);
  return { name: download.suggestedFilename(), bytes: await readFile(await download.path()) };
}

export type Tags = { title: string; meta: Record<string, string>; links: [rel: string, href: string, hreflang: string][]; data: Record<string, unknown>[]; body: string };
/** What a browser finds in a head. */
export const tagsOf = (page: Page, head: string): Promise<Tags> =>
  page.evaluate((source) => {
    const found = new DOMParser().parseFromString(`<!doctype html><html><head>${source}</head><body></body></html>`, "text/html");
    return {
      title: found.title,
      meta: Object.fromEntries(Array.from(found.querySelectorAll("meta"), (one) => [one.getAttribute("name") ?? one.getAttribute("property") ?? "charset", one.getAttribute("content") ?? one.getAttribute("charset") ?? ""])),
      links: Array.from(found.querySelectorAll("link"), (one) => [one.rel, one.getAttribute("href") ?? "", one.hreflang] as [string, string, string]),
      data: Array.from(found.querySelectorAll('script[type="application/ld+json"]'), (one) => JSON.parse(one.textContent ?? "") as Record<string, unknown>),
      // Whatever does not belong into a head ends up here, together with all that follows it.
      body: found.body.innerHTML.trim(),
    };
  }, head);

/** The files in a ZIP whose entries are stored as they are. */
export function unzipped(bytes: Buffer): Record<string, string> {
  const files: Record<string, string> = {};
  for (let at = 0; bytes.readUInt32LE(at) === 0x04034b50; ) {
    const size = bytes.readUInt32LE(at + 18);
    const name = bytes.readUInt16LE(at + 26);
    const start = at + 30 + name + bytes.readUInt16LE(at + 28);
    files[bytes.toString("utf8", at + 30, at + 30 + name)] = bytes.toString("utf8", start, start + size);
    at = start + size;
  }
  return files;
}

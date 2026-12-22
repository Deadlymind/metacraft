import { asideOf, removeKeys } from "@/kit";
import { clearProjects, loadProjects } from "@/lib/meta/storage";
import { extrasOf, kept } from "./keys";

/** Deletes everything this app keeps of somebody's pages, also what the first version left behind. Preferences stay. */
export async function clearSavedWork(): Promise<void> {
  const projects = loadProjects().map(({ id }) => extrasOf(id));
  clearProjects();
  await removeKeys([...Object.values(kept), asideOf(kept.page), asideOf(kept.pages), ...projects]);
}

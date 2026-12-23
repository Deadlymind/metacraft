import { asideOf, removeKeys } from "@/kit";
import { clearClassic } from "@/lib/meta/classic";
import { kept } from "./keys";
import { deleteProjects } from "./projects";

/** Deletes everything this browser keeps of somebody's pages, in this design and in the classic one. Preferences stay. */
export async function clearSavedWork(): Promise<void> {
  await deleteProjects();
  await removeKeys([...Object.values(kept), asideOf(kept.page), asideOf(kept.pages)]);
  clearClassic();
}

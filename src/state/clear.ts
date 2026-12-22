import { asideOf, removeKeys } from "@/kit";
import { clearProjects } from "@/lib/meta/storage";

/** Everything this app keeps: both drafts with their spare copies, the page on its way to the generator and the projects. */
export async function clearSavedWork(): Promise<void> {
  clearProjects();
  const drafts = ["draft:generator", "draft:pages"];
  await removeKeys([...drafts, ...drafts.map(asideOf), "handover"]);
}

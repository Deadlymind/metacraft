// Saved projects: the form in the list of the first version, picture and design beside it.
import { readKey, removeKey, writeKey } from "@/kit";
import { deleteProject, restoreProject, type SavedProject, saveProject } from "@/lib/meta/storage";
import { extrasOf } from "./keys";
import { coerceWork, type Work, workOf } from "./work";

type Extras = Pick<Work, "picture" | "design" | "logo" | "before">;
const extras = ({ picture, design, logo, before }: Work): Extras => ({ picture, design, logo, before });
const read = (id: string) => readKey<Extras>(extrasOf(id)).catch(() => undefined);

export type SaveResult = { list: SavedProject[]; /** Brings back what was replaced, or takes the new one away again. */ undo: () => Promise<SavedProject[]>; replaced: boolean } | { refused: "full" | "storage" };

export async function saveWork(name: string, work: Work, now: number): Promise<SaveResult> {
  const saved = saveProject(name, work.project, now);
  if ("refused" in saved) return saved;
  const { id } = saved.list[0];
  const before = saved.replaced ? await read(id) : undefined;
  await writeKey(extrasOf(id), extras(work)).catch(() => {});
  return {
    list: saved.list,
    replaced: Boolean(saved.replaced),
    undo: async () => {
      if (!saved.replaced) {
        await removeKey(extrasOf(id)).catch(() => {});
        return deleteProject(id);
      }
      await (before ? writeKey(extrasOf(id), before) : removeKey(extrasOf(id))).catch(() => {});
      return restoreProject(saved.replaced);
    },
  };
}

export async function openWork(project: SavedProject): Promise<Work> {
  return coerceWork({ ...workOf(project.data), ...(await read(project.id)), project: project.data, name: project.name });
}

export async function deleteWork(project: SavedProject): Promise<{ list: SavedProject[]; undo: () => Promise<SavedProject[]> }> {
  const before = await read(project.id);
  await removeKey(extrasOf(project.id)).catch(() => {});
  return {
    list: deleteProject(project.id),
    undo: async () => {
      if (before) await writeKey(extrasOf(project.id), before).catch(() => {});
      return restoreProject(project);
    },
  };
}

// Saved projects in this browser. What was saved in the classic design turns up here too, and stays there as it is.
import { fromClassic, readKey, removeKey, writeKey, writeKeys } from "@/kit";
import { classicProjects } from "@/lib/meta/classic";
import { coerceShelf, layIn, putBack, putIn, type SavedProject, takeOut } from "@/lib/meta/shelf";
import { extrasOf, kept } from "./keys";
import { coerceWork, type Work, workOf } from "./work";

type Extras = Pick<Work, "picture" | "design" | "logo" | "before">;
const extras = ({ picture, design, logo, before }: Work): Extras => ({ picture, design, logo, before });
const readExtras = (id: string) => readKey<Extras>(extrasOf(id)).catch(() => undefined);
const readList = async (): Promise<SavedProject[]> => coerceShelf(await readKey<unknown>(kept.projects));

let turn: Promise<unknown> = Promise.resolve();
/** One after the other, so that a double click never works on a list that is already out of date. */
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const next = turn.then(work);
  turn = next.catch(() => undefined);
  return next;
}

export type Shelved = { list: SavedProject[]; undo: () => Promise<SavedProject[]> };

export const loadProjects = (): Promise<SavedProject[]> =>
  inTurn(async () => {
    const own = await readList().catch(() => null);
    // The classic design gives a project a new time whenever it saves it, and leaves the others as they are.
    const { news, taken } = fromClassic("projects", classicProjects(), ({ id, savedAt }) => `${id} ${savedAt}`);
    if (!news.length) return own ?? [];
    const list = news.reduceRight(layIn, own ?? []);
    // A list that could not be read is never written over.
    if (own) await writeKey(kept.projects, list).then(taken, () => undefined);
    return list;
  });

/** Rejects when this browser stores nothing. */
export const saveWork = (name: string, work: Work, now: number): Promise<Shelved & { replaced: boolean }> =>
  inTurn(async () => {
    const { list, entry, replaced } = putIn(await readList(), name, work.project, now);
    const before = replaced ? await readExtras(entry.id) : undefined;
    await writeKeys([[kept.projects, list], [extrasOf(entry.id), extras(work)]]);
    return {
      list,
      replaced: Boolean(replaced),
      undo: () =>
        inTurn(async () => {
          const now = await readList();
          const back = replaced ? putBack(now, replaced) : takeOut(now, entry.id);
          await writeKeys([[kept.projects, back], [extrasOf(entry.id), before]]);
          return back;
        }),
    };
  });

export async function openWork(project: SavedProject): Promise<Work> {
  return coerceWork({ ...workOf(project.project), ...(await readExtras(project.id)), project: project.project, name: project.name });
}

export const deleteWork = (project: SavedProject): Promise<Shelved> =>
  inTurn(async () => {
    const before = await readExtras(project.id);
    const list = takeOut(await readList(), project.id);
    await writeKeys([[kept.projects, list], [extrasOf(project.id), undefined]]);
    return {
      list,
      undo: () =>
        inTurn(async () => {
          const back = putBack(await readList(), project);
          await writeKeys([[kept.projects, back], [extrasOf(project.id), before]]);
          return back;
        }),
    };
  });

/** Forgets the whole list with everything that belongs to it. */
export const deleteProjects = (): Promise<void> =>
  inTurn(async () => {
    for (const { id } of await readList()) await removeKey(extrasOf(id));
    await removeKey(kept.projects);
  });

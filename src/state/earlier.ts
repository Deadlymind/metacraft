// Pages that were replaced by another one. Undo brings them back at once, this list also tomorrow.
import { readKey, writeKey } from "@/kit";
import { kept } from "./keys";
import { coerceWork, type Work } from "./work";

export type Earlier = { at: number; work: Work };
const most = 5;

export async function loadEarlier(): Promise<Earlier[]> {
  const raw = await readKey<unknown>(kept.earlier).catch(() => undefined);
  if (!Array.isArray(raw)) return [];
  return raw.filter((one): one is { at: number; work: unknown } => typeof (one as Earlier | null)?.at === "number").map(({ at, work }) => ({ at, work: coerceWork(work) }));
}

let turn: Promise<void> = Promise.resolve();
/** Nobody waits longer than this for a store that does not answer, in milliseconds. */
const patience = 500;

/** Done as soon as the page is safe, or when this browser stores nothing. One after the other, so that none is written over. */
export function keepEarlier(work: Work, now: number): Promise<void> {
  turn = turn
    .then(async () => {
      const text = JSON.stringify(work.project);
      const others = (await loadEarlier()).filter((one) => JSON.stringify(one.work.project) !== text);
      // Pictures are large, so only the newest page keeps its own.
      const list = [{ at: now, work }, ...others.map((one) => ({ ...one, work: { ...one.work, picture: null, logo: null } }))].slice(0, most);
      await writeKey(kept.earlier, list);
    })
    .catch(() => undefined);
  return Promise.race([turn, new Promise<void>((done) => setTimeout(done, patience))]);
}

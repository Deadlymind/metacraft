// Carries a page from one part of the app into the generator. Never through the address: pages belong to their writers.
import { readKey, removeKey, writeKey } from "@/kit";
import { coerceProject, type Project } from "@/lib/meta/types";
import { kept } from "./keys";
import type { LocalPicture } from "./picture";

export type Handover = {
  project: Project;
  picture: LocalPicture | null;
  /** The head it came from, to compare it with later. */
  before?: string;
};

/** Longer than any page takes to load, short enough that nothing old turns up another day. */
const fresh = 60_000;
let waiting: Handover | null = null;

export function hand(work: Handover): void {
  waiting = work;
  // Only needed when the generator opens in a new tab or the page is loaded anew.
  writeKey(kept.handover, { at: Date.now(), ...work }).catch(() => {});
}

export async function take(): Promise<Handover | null> {
  const now = waiting;
  waiting = null;
  const stored = await readKey<Handover & { at: number }>(kept.handover).catch(() => undefined);
  if (stored) await removeKey(kept.handover).catch(() => {});
  if (now) return now;
  if (!stored || typeof stored.at !== "number" || Date.now() - stored.at > fresh) return null;
  const picture = stored.picture && stored.picture.file instanceof Blob ? stored.picture : null;
  return { project: coerceProject(stored.project), picture, before: typeof stored.before === "string" ? stored.before : undefined };
}

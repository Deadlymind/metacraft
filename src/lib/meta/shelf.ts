// The list of saved projects. Pure functions: state/projects.ts keeps the list in the browser.
import type { ClassicProject } from "./classic";
import { coerceProject, type Project } from "./types";

export type SavedProject = {
  id: string;
  name: string;
  savedAt: number;
  project: Project;
  /** The version of the classic design it came from. While both times are the same, nobody has changed it here. */
  classic?: { id: string; savedAt: number };
};

const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object";
const sameName = (one: string, other: string): boolean => one.trim().toLowerCase() === other.trim().toLowerCase();
const newId = (now: number): string => `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const newestFirst = (list: SavedProject[]): SavedProject[] => list.sort((a, b) => b.savedAt - a.savedAt);

export function coerceShelf(value: unknown): SavedProject[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isObject).flatMap(({ id, name, savedAt, project, classic }) =>
    typeof id === "string" && typeof name === "string" && typeof savedAt === "number"
      ? [{ id, name, savedAt, project: coerceProject(project), ...(isObject(classic) && typeof classic.id === "string" && typeof classic.savedAt === "number" ? { classic: { id: classic.id, savedAt: classic.savedAt } } : {}) }]
      : [],
  );
}

/** The name itself, or with the next free number behind it. */
export function freeName(name: string, list: readonly SavedProject[]): string {
  let free = name;
  for (let count = 2; list.some((one) => sameName(one.name, free)); count += 1) free = `${name} ${count}`;
  return free;
}

/**
 * Puts a project of the classic design into the list, in place of the version that came from there before. One that
 * was changed here in the meantime stays, and the new version lies beside it under a name of its own.
 */
export function layIn(list: readonly SavedProject[], { id, name, savedAt, project }: ClassicProject): SavedProject[] {
  const before = list.find((one) => one.classic?.id === id && one.classic.savedAt === one.savedAt);
  const others = list.filter((one) => one !== before);
  return newestFirst([{ id: before?.id ?? newId(savedAt), name: freeName(name, others), savedAt, project, classic: { id, savedAt } }, ...others]);
}

/** Saves under this name. A project with the same name gives way and is handed back, so that it can return. */
export function putIn(list: readonly SavedProject[], name: string, project: Project, now: number): { list: SavedProject[]; entry: SavedProject; replaced: SavedProject | null } {
  const replaced = list.find((one) => sameName(one.name, name)) ?? null;
  const entry: SavedProject = { ...replaced, id: replaced?.id ?? newId(now), name: name.trim().slice(0, 80), savedAt: now, project };
  return { list: newestFirst([entry, ...list.filter((one) => one !== replaced)]), entry, replaced };
}

/** Puts one project back as it was, for Undo after it was deleted or replaced. */
export const putBack = (list: readonly SavedProject[], project: SavedProject): SavedProject[] => newestFirst([project, ...list.filter((one) => one.id !== project.id)]);
export const takeOut = (list: readonly SavedProject[], id: string): SavedProject[] => list.filter((one) => one.id !== id);

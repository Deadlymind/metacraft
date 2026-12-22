// What the first version of MetaCraft has left in the browser, and the list of saved projects, which keeps its old form.
import { exampleProject, presets } from "./presets";
import { coerceProject, type Project } from "./types";

export const oldDraftKey = "metacraft:draft:v1";
export const projectsKey = "metacraft:projects:v1";
export const mostProjects = 50;

export type SavedProject = { id: string; name: string; savedAt: number; data: Project };

function read(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** The draft of the first version, or null. */
export function oldDraft(): Project | null {
  const raw = read(oldDraftKey);
  if (!raw || typeof raw !== "object") return null;
  const project = coerceProject(raw);
  if (project.exampleFields) return project;
  // The very first releases saved the English example without saying so. It only counts as
  // untouched when every field matches, never because some of them do.
  const plain = (one: Project) => JSON.stringify(one, (key, value) => (key.startsWith("example") ? undefined : value));
  const preset = presets.find((one) => plain(coerceProject(one.build())) === plain(project));
  return preset ? exampleProject(preset.build()) : project;
}

/** Called once the draft is safe in its new place. */
export function forgetOldDraft(): void {
  try {
    window.localStorage.removeItem(oldDraftKey);
  } catch {
    // Without access to the storage there was nothing to forget.
  }
}

export function loadProjects(): SavedProject[] {
  const raw = read(projectsKey);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((one): one is Record<string, unknown> => Boolean(one) && typeof one === "object")
    .map((one, index) => ({
      id: typeof one.id === "string" ? one.id : `old-${index}`,
      name: typeof one.name === "string" && one.name.trim() ? one.name.slice(0, 80) : "Untitled",
      savedAt: typeof one.savedAt === "number" ? one.savedAt : 0,
      data: coerceProject(one.data),
    }))
    .slice(0, mostProjects);
}

export type Saved = { list: SavedProject[]; replaced: SavedProject | null } | { refused: "full" | "storage" };

/** Saves under this name. A project of the same name is replaced and handed back, so that it can be brought back. */
export function saveProject(name: string, data: Project, now: number): Saved {
  const clean = name.trim().slice(0, 80) || "Untitled";
  const existing = loadProjects();
  const replaced = existing.find((one) => one.name.toLowerCase() === clean.toLowerCase()) ?? null;
  if (!replaced && existing.length >= mostProjects) return { refused: "full" };
  const entry: SavedProject = { id: replaced?.id ?? `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`, name: clean, savedAt: now, data };
  const list = [entry, ...existing.filter((one) => one.id !== entry.id)];
  return write(projectsKey, list) ? { list, replaced } : { refused: "storage" };
}

/** Puts one project back as it was, for Undo after deleting or replacing it. */
export function restoreProject(project: SavedProject): SavedProject[] {
  const list = [project, ...loadProjects().filter((one) => one.id !== project.id)].slice(0, mostProjects);
  write(projectsKey, list);
  return list;
}

export function deleteProject(id: string): SavedProject[] {
  const list = loadProjects().filter((one) => one.id !== id);
  write(projectsKey, list);
  return list;
}

/** Everything the first version and the list of projects keep in this browser. */
export function clearProjects(): void {
  forgetOldDraft();
  try {
    window.localStorage.removeItem(projectsKey);
  } catch {
    // Nothing is stored when the storage is closed.
  }
}

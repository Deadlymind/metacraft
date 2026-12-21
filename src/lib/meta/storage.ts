import { exampleProject, presets } from "./presets";
import { coerceProject, type Project } from "./types";

const DRAFT_KEY = "metacraft:draft:v1";
const PROJECTS_KEY = "metacraft:projects:v1";
const MAX_PROJECTS = 50;

export interface SavedProject {
  id: string;
  name: string;
  savedAt: number;
  data: Project;
}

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

export function loadDraft(): Project | null {
  const raw = read(DRAFT_KEY);
  if (!raw) return null;
  const project = coerceProject(raw);
  // Older installations auto-saved the initial English preset. Only recognize a
  // legacy draft if every field matches, never infer individual strings from a partial match.
  if (!project.exampleFields) {
    const fields = (p: Project) => JSON.stringify(p, (key, value) => key.startsWith("example") ? undefined : value);
    const preset = presets.find((candidate) => {
      const sample = candidate.build();
      return project.meta.title === sample.meta.title &&
        fields(project) === fields(coerceProject(sample));
    });
    if (preset) return exampleProject(preset.build());
  }
  return project;
}

export function saveDraft(project: Project): void {
  write(DRAFT_KEY, project);
}

export function loadProjects(): SavedProject[] {
  const raw = read(PROJECTS_KEY);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((p): p is Record<string, unknown> => !!p && typeof p === "object")
    .map((p) => ({
      id: typeof p.id === "string" ? p.id : Math.random().toString(36).slice(2),
      name: typeof p.name === "string" && p.name.trim() ? p.name.slice(0, 80) : "Untitled",
      savedAt: typeof p.savedAt === "number" ? p.savedAt : 0,
      data: coerceProject(p.data),
    }))
    .slice(0, MAX_PROJECTS);
}

/** Saves under `name`, replacing a project with the same name. Returns the new list, or null if storage is full or blocked. */
export function saveProject(name: string, data: Project, now: number): SavedProject[] | null {
  const clean = name.trim().slice(0, 80) || "Untitled";
  const existing = loadProjects();
  const match = existing.find((p) => p.name.toLowerCase() === clean.toLowerCase());
  // A full list used to drop its oldest project without a word while reporting "Saved".
  if (!match && existing.length >= MAX_PROJECTS) return null;
  const entry: SavedProject = {
    id: match?.id ?? `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name: clean,
    savedAt: now,
    data,
  };
  const next = [entry, ...existing.filter((p) => p.id !== entry.id)].slice(0, MAX_PROJECTS);
  return write(PROJECTS_KEY, next) ? next : null;
}

export function deleteProject(id: string): SavedProject[] {
  const next = loadProjects().filter((p) => p.id !== id);
  write(PROJECTS_KEY, next);
  return next;
}

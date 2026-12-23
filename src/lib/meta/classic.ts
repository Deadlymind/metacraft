// What the classic design of MetaCraft keeps in this browser. It belongs to that design, so it is only read here.
// `clearClassic` is for "Clear saved work" on the privacy page, which says that it deletes the work of both designs.
import { presets } from "./presets";
import { coerceProject, emptyProject, type Project } from "./types";

const pageKey = "metacraft:draft:v1";
const projectsKey = "metacraft:projects:v1";

export type ClassicProject = { id: string; name: string; savedAt: number; project: Project };

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

/** Without the marks of the examples, and without a switch that was on for everybody there. */
const plain = (project: Project): string => JSON.stringify(coerceProject(project), (key, value: unknown) => (key.startsWith("example") || key === "lastmod" ? undefined : value));

/** An example or an empty form as it was opened. The classic design stores those too. */
export function isUntouched(project: Project): boolean {
  const text = plain(project);
  return text === plain(emptyProject()) || presets.some(({ build }) => plain(build()) === text);
}

/** The page that is open in the classic design, or null when nobody has written anything there. */
export function classicPage(): Project | null {
  const raw = read(pageKey);
  if (!raw || typeof raw !== "object") return null;
  const project = coerceProject(raw);
  return isUntouched(project) ? null : project;
}

export function classicProjects(): ClassicProject[] {
  const raw = read(projectsKey);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((one): one is Record<string, unknown> => Boolean(one) && typeof one === "object")
    .map((one) => {
      const name = typeof one.name === "string" && one.name.trim() ? one.name.trim().slice(0, 80) : "Untitled";
      return { id: typeof one.id === "string" ? one.id : name, name, savedAt: typeof one.savedAt === "number" ? one.savedAt : 0, project: coerceProject(one.data) };
    });
}

export function clearClassic(): void {
  for (const key of [pageKey, projectsKey]) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Nothing is kept where the storage is closed.
    }
  }
}

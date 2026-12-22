// The work that is open in the generator, and how it comes back from a draft.
import { buildPreset, sampleId } from "@/lib/meta/presets";
import { coerceProject, emptyProject, type Project } from "@/lib/meta/types";
import { coerceDesign, type Design, defaultDesign } from "@/lib/picture/design";
import type { LocalPicture } from "./picture";

export type Work = {
  project: Project;
  picture: LocalPicture | null;
  design: Design;
  /** The logo of the picture maker. */
  logo: Blob | null;
  /** The head that was imported, to compare it with the new one. "" when there is none. */
  before: string;
  /** The name under which it was saved, or "". */
  name: string;
};

export const firstWork: Work = { project: buildPreset(sampleId) as Project, picture: null, design: defaultDesign, logo: null, before: "", name: "" };

export const workOf = (project: Project, more: Partial<Work> = {}): Work => ({ ...firstWork, project, ...more });
export const blankWork = (): Work => workOf({ ...emptyProject(), exampleFields: ["lang", "locale"] });

export function coerceWork(value: unknown): Work {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const picture = raw.picture as Partial<LocalPicture> | null | undefined;
  return {
    project: coerceProject(raw.project),
    picture: picture?.file instanceof Blob && Number(picture.width) > 0 && Number(picture.height) > 0 ? (picture as LocalPicture) : null,
    design: coerceDesign(raw.design),
    logo: raw.logo instanceof Blob ? raw.logo : null,
    before: typeof raw.before === "string" ? raw.before : "",
    name: typeof raw.name === "string" ? raw.name : "",
  };
}

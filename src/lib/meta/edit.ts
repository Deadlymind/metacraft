// Every change to a project goes through here, so that an example text stops being one as soon as somebody edits it.
import type { FilesState, FlatKind, LanguagesState, MetaState, Project, SchemaState } from "./types";

const edited = (project: Project, paths: readonly string[]): Pick<Project, "exampleFields"> => (project.exampleFields ? { exampleFields: project.exampleFields.filter((one) => !paths.includes(one)) } : {});

export const withMeta = (project: Project, patch: Partial<MetaState>): Project => ({ ...project, ...edited(project, Object.keys(patch)), meta: { ...project.meta, ...patch } });

export const withFiles = (project: Project, patch: Partial<FilesState>): Project => ({ ...project, files: { ...project.files, ...patch } });

export const withLanguages = (project: Project, patch: Partial<LanguagesState>): Project => ({ ...project, languages: { ...project.languages, ...patch } });

export function withSchema<K extends FlatKind>(project: Project, kind: K, patch: Partial<SchemaState[K]>): Project {
  const own = { ...project.schema[kind], ...patch };
  // The first version kept this mark beside the field itself.
  if (kind === "product" && "name" in patch) Object.assign(own, { exampleName: false });
  return { ...project, ...edited(project, Object.keys(patch).map((key) => `schema.${kind}.${key}`)), schema: { ...project.schema, [kind]: own } };
}

export const withQuestions = (project: Project, patch: Partial<SchemaState["faq"]>): Project => ({ ...project, schema: { ...project.schema, faq: { ...project.schema.faq, ...patch } } });
export const withCrumbs = (project: Project, patch: Partial<SchemaState["breadcrumbs"]>): Project => ({ ...project, schema: { ...project.schema, breadcrumbs: { ...project.schema.breadcrumbs, ...patch } } });
export const withSchemaInHead = (project: Project, inHead: boolean): Project => ({ ...project, schema: { ...project.schema, inHead } });

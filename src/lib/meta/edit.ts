// Every change to a project goes through here, so that an example text stops being one as soon as somebody edits it.
import { emptyProject, type FilesState, type FlatKind, flatKinds, type LanguagesState, type MetaKey, type MetaState, type Project, type SchemaState } from "./types";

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

/** What a field says, by its name in the form: "title", "schema.event.name" or "schema.faq.0.q". */
export function valueAt({ meta, schema }: Project, path: string): string {
  const [first, kind, ...rest] = path.split(".");
  if (first !== "schema") return String(meta[path as MetaKey]);
  const form = (schema as unknown as Record<string, Record<string, unknown>>)[kind];
  const value = rest.length > 1 ? (form.items as Record<string, unknown>[])[Number(rest[0])]?.[rest[1]] : form[rest[0]];
  return typeof value === "string" ? value : "";
}

/** Empties these fields. A question, or a step of the path, goes as a whole when nothing else stands in it. */
export function emptied(project: Project, paths: readonly string[]): Project {
  const gone = new Set(paths);
  const within = (kind: string) => paths.some((path) => path.startsWith(`schema.${kind}.`));
  const { faq, breadcrumbs } = project.schema;
  const blank = emptyProject().schema;
  let next = withMeta(project, Object.fromEntries(paths.filter((path) => !path.startsWith("schema.")).map((path) => [path, ""])));
  for (const kind of flatKinds) {
    if (within(kind)) next = withSchema(next, kind, Object.fromEntries(Object.keys(project.schema[kind]).filter((key) => gone.has(`schema.${kind}.${key}`)).map((key) => [key, ""])));
  }
  if (within("faq")) {
    const items = faq.items
      .map((item, index) => ({ ...item, ...(gone.has(`schema.faq.${index}.q`) ? { q: "", exampleQ: false } : {}), ...(gone.has(`schema.faq.${index}.a`) ? { a: "", exampleA: false } : {}) }))
      .filter(({ q, a }) => q || a);
    next = withQuestions(next, { items: items.length ? items : blank.faq.items });
  }
  if (within("breadcrumbs")) {
    const items = breadcrumbs.items
      .map((item, index) => ({ ...item, ...(gone.has(`schema.breadcrumbs.${index}.name`) ? { name: "", exampleName: false } : {}), ...(gone.has(`schema.breadcrumbs.${index}.url`) ? { url: "" } : {}) }))
      .filter(({ name, url }) => name || url);
    next = withCrumbs(next, { items: items.length ? items : blank.breadcrumbs.items });
  }
  return next;
}

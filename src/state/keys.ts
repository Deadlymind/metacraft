/** Names under which this browser keeps the visitor's work. The classic design has its own, see lib/meta/classic.ts. */
export const kept = { page: "metacraft-page", pages: "metacraft-pages", projects: "metacraft-projects", earlier: "metacraft-earlier", handover: "metacraft-handover" } as const;
/** The picture and the design of a saved project. They are large, so they lie beside the list. */
export const extrasOf = (id: string): string => `metacraft-project-${id}`;

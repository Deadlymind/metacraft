/** Names under which this browser keeps the visitor's work. */
export const kept = { page: "metacraft-page", pages: "metacraft-pages", earlier: "metacraft-earlier", handover: "metacraft-handover" } as const;
/** The picture and the design of a saved project. Its form stays in the list where the first version put it. */
export const extrasOf = (id: string): string => `metacraft-project-${id}`;

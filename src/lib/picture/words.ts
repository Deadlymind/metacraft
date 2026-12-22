import type { Project } from "@/lib/meta/types";
import { displayHost } from "@/lib/meta/url";
import type { Design } from "./design";
import type { Words } from "./draw";

/** What a drawn picture says: the words of the design, or those of the page while nobody has written others. */
export function wordsFor({ meta }: Project, design?: Design): Words {
  const title = meta.ogTitle.trim() || meta.title;
  // Cards show the name of the site beside the picture, so it does not need to be in the title.
  const [first] = title.split(/\s+[|–—]\s+/);
  return {
    title: (design?.title ?? (first || title)).trim(),
    subtitle: (design?.subtitle ?? "").trim(),
    label: (design?.label ?? (meta.siteName.trim() || displayHost(meta.canonical))).trim(),
  };
}

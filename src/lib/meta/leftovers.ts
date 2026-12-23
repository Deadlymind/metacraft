// What a page still says in the words of the example it began with. On somebody's own page the name, the picture or the
// rating of a stranger is worse than an empty field, and easy to overlook.
import { flawedHead } from "@/lib/essay/sample";
import { readHead } from "@/lib/head/read";
import { fromHead } from "./import";
import { claimsOf, presets } from "./presets";
import type { Project } from "./types";

/** A date or a price can be the same by chance. In a page that was stored without its list of example fields they say nothing by themselves. */
const chance = /(Published|Modified|Section|Tags|Price|Date|city|postalCode|country|price|From|Minutes|servings|category|cuisine|calories|ratingValue|reviewCount|breadcrumbs\.\d+\.name)$/;

type Example = { size: number; says: (path: string, value: string) => boolean };
let examples: Example[] | undefined;
function everyExample(): Example[] {
  examples ??= [...presets.map(({ build }) => build()), fromHead(readHead(flawedHead)).project].map((project) => {
    const claims = claimsOf(project);
    // The same question stays the same when another one was taken away before it.
    const bare = (path: string) => path.replace(/\.\d+\./, ".");
    return {
      size: claims.length,
      // A title without its last words, as a check offers it, is still the title of the example.
      says: (path, value) => claims.some(([at, text]) => bare(at) === bare(path) && (text === value.trim() || (value.trim().length > 12 && text.startsWith(value.trim())))),
    };
  });
  return examples;
}

/** The fields that still hold what an example says, as soon as somebody has begun to make the page their own. */
export function leftovers(project: Project): string[] {
  const claims = claimsOf(project);
  const { exampleFields = [] } = project;
  let found: string[] = [];
  for (const { size, says } of everyExample()) {
    const kept = claims.filter(([path, value]) => says(path, value)).map(([path]) => path);
    // All of it is still there: this is the example itself.
    if (kept.length === size) return [];
    if (kept.length > found.length && kept.some((path) => exampleFields.includes(path) || !chance.test(path))) found = kept;
  }
  return found;
}

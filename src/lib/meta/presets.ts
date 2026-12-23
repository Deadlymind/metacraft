import { t } from "@/i18n";
import { localeFor } from "./audit";
import { emptyProject, flatKinds, type MetaKey, type MetaState, type Project } from "./types";

export interface Preset {
  id: string;
  name: string;
  blurb: string;
  build: () => Project;
}

/** All preset content is invented and uses the reserved example.com domain. */
export const presets: Preset[] = [
  {
    id: "blog",
    name: "Blog post",
    blurb: "Article tags, author and Article structured data",
    build: () => {
      const p = emptyProject();
      Object.assign(p.meta, {
        title: "How to Proof Sourdough in a Cold Kitchen | Crumb Notes",
        description:
          "A cold kitchen slows sourdough down, but it need not ruin the loaf. How to time the bulk rise, read the dough, and when to use the oven light.",
        canonical: "https://www.example.com/blog/proof-sourdough-cold-kitchen/",
        siteName: "Crumb Notes",
        author: "Imogen Vale",
        themeColor: "#a8501e",
        maxSnippet: "-1",
        maxImagePreview: "large",
        maxVideoPreview: "-1",
        ogType: "article",
        ogTitle: "How to Proof Sourdough in a Cold Kitchen",
        ogImage: "https://www.example.com/images/proof-sourdough-cold-kitchen.png",
        ogImageAlt: "A round sourdough loaf cooling on a wire rack beside a kitchen thermometer",
        ogImageWidth: "1200",
        ogImageHeight: "630",
        articlePublished: "2026-11-02T08:00:00Z",
        articleModified: "2026-12-04T10:30:00Z",
        articleAuthor: "https://www.example.com/authors/imogen-vale/",
        articleSection: "Bread",
        articleTags: "sourdough, proofing, winter baking",
        twitterSite: "@crumbnotes",
        twitterCreator: "@imogenvale",
        iconIco: "/favicon.ico",
        iconSvg: "/icon.svg",
        iconApple: "/apple-touch-icon.png",
      });
      p.schema.article = {
        ...p.schema.article,
        on: true,
        type: "BlogPosting",
        authorUrl: "https://www.example.com/authors/imogen-vale/",
        publisherLogo: "https://www.example.com/images/logo.png",
      };
      p.schema.breadcrumbs = {
        on: true,
        items: [
          { name: "Home", url: "https://www.example.com/" },
          { name: "Blog", url: "https://www.example.com/blog/" },
          { name: "How to Proof Sourdough in a Cold Kitchen", url: "" },
        ],
      };
      p.files.changefreq = "monthly";
      return p;
    },
  },
  {
    id: "product",
    name: "Product page",
    blurb: "Price tags, Product structured data and a rating",
    build: () => {
      const p = emptyProject();
      Object.assign(p.meta, {
        title: "Fernwick Trail Bottle, 750 ml Insulated Steel | Fernwick",
        description:
          "Keeps water cold for 24 hours and tea hot for 12. Leakproof lid, fits a bike cage, and comes in six colours. Free delivery on orders over $40.",
        canonical: "https://shop.example.com/products/trail-bottle-750/",
        siteName: "Fernwick",
        themeColor: "#1f6f5c",
        maxImagePreview: "large",
        ogType: "product",
        ogTitle: "Fernwick Trail Bottle, 750 ml",
        ogImage: "https://shop.example.com/images/trail-bottle-750.png",
        ogImageAlt: "A green insulated steel bottle standing on a mossy rock",
        ogImageWidth: "1200",
        ogImageHeight: "630",
        productPrice: "34.00",
        productCurrency: "USD",
        productAvailability: "in stock",
        productBrand: "Fernwick",
        twitterSite: "@fernwick",
        iconIco: "/favicon.ico",
        iconApple: "/apple-touch-icon.png",
      });
      p.schema.product = {
        ...p.schema.product,
        on: true,
        name: "Fernwick Trail Bottle, 750 ml",
        sku: "FW-TB-750",
        availability: "InStock",
        ratingValue: "4.7",
        reviewCount: "212",
      };
      p.schema.breadcrumbs = {
        on: true,
        items: [
          { name: "Shop", url: "https://shop.example.com/" },
          { name: "Bottles", url: "https://shop.example.com/collections/bottles/" },
          { name: "Trail Bottle 750 ml", url: "" },
        ],
      };
      p.files.disallow = "/cart/\n/checkout/";
      p.files.changefreq = "weekly";
      return p;
    },
  },
  {
    id: "landing",
    name: "Landing page",
    blurb: "Website tags, WebSite, Organization and FAQ data",
    build: () => {
      const p = emptyProject();
      Object.assign(p.meta, {
        title: "Tallybook: Shared Expense Tracking for Small Teams",
        description:
          "Snap a receipt, split it with the team, and export clean reports at month end. Tallybook is free for teams of up to five people.",
        canonical: "https://www.example.com/",
        siteName: "Tallybook",
        themeColor: "#3b3fd8",
        maxSnippet: "-1",
        maxImagePreview: "large",
        ogType: "website",
        ogImage: "https://www.example.com/og.png",
        ogImageAlt: "The Tallybook dashboard showing this month's shared expenses",
        ogImageWidth: "1200",
        ogImageHeight: "630",
        twitterSite: "@tallybook",
        iconIco: "/favicon.ico",
        iconSvg: "/icon.svg",
        iconApple: "/apple-touch-icon.png",
        manifest: "/site.webmanifest",
      });
      p.schema.website = { on: true, name: "", url: "", searchUrl: "" };
      p.schema.organization = {
        on: true,
        name: "",
        url: "",
        logo: "https://www.example.com/images/logo.png",
        sameAs: "https://www.linkedin.com/company/example\nhttps://github.com/example",
      };
      p.schema.faq = {
        on: true,
        items: [
          { q: "Is Tallybook free?", a: "Yes, for teams of up to five people. Larger teams pay a flat monthly price." },
          { q: "Can I export my data?", a: "Yes. Every report can be exported as CSV or PDF at any time." },
        ],
      };
      p.files.disallow = "/app/\n/api/";
      p.files.sitemapUrls = "/\n/pricing/\n/features/\n/blog/";
      p.files.changefreq = "weekly";
      return p;
    },
  },
  {
    id: "portfolio",
    name: "Portfolio",
    blurb: "Profile tags with a compact card",
    build: () => {
      const p = emptyProject();
      Object.assign(p.meta, {
        title: "Rowan Achterberg, Product Designer in Rotterdam",
        description:
          "Portfolio of Rowan Achterberg, a product designer working on transport and mapping apps. Case studies, writing, and how to get in touch.",
        canonical: "https://rowan.example.com/",
        siteName: "Rowan Achterberg",
        lang: "en-GB",
        locale: "en_GB",
        author: "Rowan Achterberg",
        themeColor: "#111827",
        ogType: "profile",
        ogImage: "https://rowan.example.com/images/portrait-square.png",
        ogImageAlt: "Portrait of Rowan Achterberg",
        ogImageWidth: "800",
        ogImageHeight: "800",
        profileFirstName: "Rowan",
        profileLastName: "Achterberg",
        profileUsername: "rowanachterberg",
        twitterCard: "summary",
        twitterCreator: "@rowanachterberg",
        iconSvg: "/icon.svg",
        iconApple: "/apple-touch-icon.png",
      });
      p.schema.website = { on: true, name: "", url: "", searchUrl: "" };
      p.files.sitemapUrls = "/\n/work/\n/writing/\n/contact/";
      p.files.changefreq = "monthly";
      return p;
    },
  },
  {
    id: "event",
    name: "Event",
    blurb: "Date, place and tickets as structured data",
    build: () => {
      const p = emptyProject();
      Object.assign(p.meta, {
        title: "Night of Unfinished Songs | Halfway Hall",
        description: "Nine songwriters play the songs they never finished. Bring an ending, leave with a chorus. One evening in Halfway Hall, Leeds, soup included.",
        canonical: "https://halfway.example.com/unfinished-songs/",
        siteName: "Halfway Hall",
        lang: "en-GB",
        locale: "en_GB",
        themeColor: "#5a1024",
        maxImagePreview: "large",
        ogTitle: "Night of Unfinished Songs",
        ogImage: "https://halfway.example.com/images/unfinished-songs.png",
        ogImageAlt: "A microphone on an empty stage, its cable tied in a bow",
        ogImageWidth: "1200",
        ogImageHeight: "630",
        iconIco: "/favicon.ico",
        iconApple: "/apple-touch-icon.png",
      });
      p.schema.event = {
        ...p.schema.event,
        on: true,
        name: "Night of Unfinished Songs",
        startDate: "2027-05-21T19:30:00+01:00",
        endDate: "2027-05-21T22:30:00+01:00",
        placeName: "Halfway Hall",
        street: "50 Middle Lane",
        city: "Leeds",
        postalCode: "LS1 0AA",
        country: "GB",
        organizerName: "Halfway Hall",
        organizerUrl: "https://halfway.example.com/",
        performer: "The Almosts",
        price: "9.50",
        currency: "GBP",
        ticketUrl: "https://halfway.example.com/tickets/",
        ticketsFrom: "2027-02-01T10:00",
      };
      return p;
    },
  },
  {
    id: "recipe",
    name: "Recipe",
    blurb: "Times, ingredients and steps as structured data",
    build: () => {
      const p = emptyProject();
      Object.assign(p.meta, {
        title: "Soup for Someone Who Is Not Hungry | The Second Spoon",
        description: "Tomato soup in 35 minutes, always one portion too small. For the person who wants nothing and then eats half of yours. With bread, just in case.",
        canonical: "https://spoon.example.com/soup-for-someone-who-is-not-hungry/",
        siteName: "The Second Spoon",
        author: "Petra Lind",
        themeColor: "#b4532a",
        maxImagePreview: "large",
        ogType: "article",
        ogTitle: "Soup for Someone Who Is Not Hungry",
        ogImage: "https://spoon.example.com/images/second-spoon.png",
        ogImageAlt: "A bowl of tomato soup with two spoons in it",
        ogImageWidth: "1200",
        ogImageHeight: "630",
        articlePublished: "2026-10-09",
        iconIco: "/favicon.ico",
        iconApple: "/apple-touch-icon.png",
      });
      p.schema.recipe = {
        ...p.schema.recipe,
        on: true,
        name: "Soup for someone who is not hungry",
        author: "Petra Lind",
        datePublished: "2026-10-09",
        prepMinutes: "10",
        cookMinutes: "25",
        servings: "3",
        category: "Soup",
        cuisine: "Italian",
        calories: "240",
        ingredients: "1 kg ripe tomatoes\n1 onion\n2 cloves of garlic\n3 tablespoons of olive oil\nBread",
        steps: "Chop the onion and the garlic and soften them in the oil.\nAdd the tomatoes and let them simmer for 20 minutes.\nBlend, season, and put two spoons on the table.",
      };
      return p;
    },
  },
  {
    id: "advice",
    name: "Advice column",
    blurb: "The page from the start page, with its cat",
    build: () => {
      const p = emptyProject();
      Object.assign(p.meta, {
        title: "How to Apologise to a Cat You Have Just Stepped On | Small Regrets",
        description: "Sit down on the floor, look somewhere else and blink slowly. Why that works, what never does, and how long a cat really holds a grudge.",
        canonical: "https://www.example.com/advice/apologise-to-a-cat/",
        siteName: "Small Regrets",
        author: "Nell Quill",
        themeColor: "#0b24d6",
        maxImagePreview: "large",
        ogType: "article",
        ogImage: "https://www.example.com/images/offended-cat.png",
        ogImageAlt: "A grey cat seen from behind, refusing to turn around",
        ogImageWidth: "1200",
        ogImageHeight: "630",
        articlePublished: "2026-12-01",
        articleSection: "Apologies",
        iconIco: "/favicon.ico",
        iconSvg: "/icon.svg",
        iconApple: "/apple-touch-icon.png",
      });
      p.schema.article = { ...p.schema.article, on: true, datePublished: "2026-12-01" };
      return p;
    },
  },
];

/** The page that is open on a first visit, and the one on the start page. */
export const sampleId = "advice";

const examples = ["title", "description", "ogTitle", "ogDescription", "ogImageAlt", "articleSection", "articleTags"] as const;
const inSchema = ["schema.event.name", "schema.recipe.name", "schema.recipe.category", "schema.recipe.cuisine", "schema.recipe.ingredients", "schema.recipe.steps"] as const;

type Forms = Record<string, Record<string, unknown>>;
const at = (project: Project, path: string): unknown => {
  const [, kind, key] = path.split(".");
  return (project.schema as unknown as Forms)[kind]?.[key];
};

/** Fields in which an example speaks about somebody. Sizes, colours, icons and rules may stay as they are. */
const always = ["title", "description", "canonical", "siteName", "author", "ogTitle", "ogDescription", "ogImage", "ogImageAlt", "twitterSite", "twitterCreator"] as const satisfies readonly MetaKey[];
const byType = {
  website: [],
  article: ["articlePublished", "articleModified", "articleAuthor", "articleSection", "articleTags"],
  product: ["productPrice", "productBrand"],
  profile: ["profileFirstName", "profileLastName", "profileUsername"],
} as const satisfies Record<MetaState["ogType"], readonly MetaKey[]>;
const rules = /^(type|status|availability|currency)$/;

/** Every such field that is filled in and written into the code, by its name in the form. */
export function claimsOf({ meta, schema }: Project): [path: string, value: string][] {
  const claims: [string, string][] = [...always, ...byType[meta.ogType]].map((key) => [key, meta[key]]);
  for (const kind of flatKinds) {
    if (!schema[kind].on) continue;
    for (const [key, value] of Object.entries(schema[kind])) if (typeof value === "string" && !rules.test(key)) claims.push([`schema.${kind}.${key}`, value]);
  }
  if (schema.faq.on) schema.faq.items.forEach(({ q, a }, index) => claims.push([`schema.faq.${index}.q`, q], [`schema.faq.${index}.a`, a]));
  if (schema.breadcrumbs.on) schema.breadcrumbs.items.forEach(({ name, url }, index) => claims.push([`schema.breadcrumbs.${index}.name`, name], [`schema.breadcrumbs.${index}.url`, url]));
  return claims.filter(([, value]) => value.trim());
}

/** Only called for a new blank form, a built-in preset, or the untouched sample of a head. */
export function exampleProject(project: Project): Project {
  const { meta, schema } = project;
  project.exampleFields = [...new Set([...examples.filter((key) => meta[key]), "lang", "locale", ...inSchema.filter((path) => at(project, path)), ...claimsOf(project).map(([path]) => path).filter((path) => !/\.\d+\./.test(path))])];
  if (schema.product.name) schema.product.exampleName = true;
  for (const item of schema.breadcrumbs.items) if (item.name) item.exampleName = true;
  for (const item of schema.faq.items) {
    if (item.q) item.exampleQ = true;
    if (item.a) item.exampleA = true;
  }
  return project;
}

/** A ready project of a preset, or null when there is none with this name. */
export function buildPreset(id: string): Project | null {
  const preset = presets.find((one) => one.id === id);
  return preset ? exampleProject(preset.build()) : null;
}

/** Example texts in the language of the visitor. Whatever somebody has edited stays as it is. */
export function localizedProject(source: Project, lang: string): Project {
  const fields = source.exampleFields;
  if (lang === "en" || !fields) return source;
  const meta = { ...source.meta };
  const schema = { ...source.schema };
  for (const key of examples) if (fields.includes(key)) meta[key] = t(meta[key]);
  if (fields.includes("lang") && meta.lang) meta.lang = lang;
  if (fields.includes("locale") && meta.locale && localeFor(lang)) meta.locale = localeFor(lang);
  for (const path of inSchema) {
    if (!fields.includes(path)) continue;
    const [, kind, key] = path.split(".") as [string, "event" | "recipe", string];
    const value = at(source, path);
    if (typeof value === "string") Object.assign(schema, { [kind]: { ...schema[kind], [key]: value.split("\n").map((line) => t(line)).join("\n") } });
  }
  if (schema.product.exampleName) schema.product = { ...schema.product, name: t(schema.product.name) };
  schema.breadcrumbs = { ...schema.breadcrumbs, items: schema.breadcrumbs.items.map((item) => (item.exampleName ? { ...item, name: t(item.name) } : item)) };
  schema.faq = { ...schema.faq, items: schema.faq.items.map((item) => ({ ...item, q: item.exampleQ ? t(item.q) : item.q, a: item.exampleA ? t(item.a) : item.a })) };
  return { ...source, meta, schema };
}

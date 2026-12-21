import { t } from "@/i18n";
import { emptyProject, type Project } from "./types";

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
];

const regions: Record<string, string> = {
  fr: "FR", ar: "SA", tr: "TR", es: "ES", de: "DE", it: "IT", pt: "BR", nl: "NL", pl: "PL", ru: "RU",
  uk: "UA", hi: "IN", bn: "BD", id: "ID", vi: "VN", ja: "JP", ko: "KR", zh: "CN", ur: "PK",
};

const exampleText = ["title", "description", "ogTitle", "ogDescription", "ogImageAlt", "articleSection", "articleTags"] as const;

/** Only called for a new blank form, a built-in preset, or the untouched sample HTML. */
export function exampleProject(project: Project): Project {
  const { meta, schema } = project;
  project.exampleFields = [...exampleText.filter((key) => meta[key]), "lang", "locale"];
  if (schema.product.name) schema.product.exampleName = true;
  for (const item of schema.breadcrumbs.items) if (item.name) item.exampleName = true;
  for (const item of schema.faq.items) {
    if (item.q) item.exampleQ = true;
    if (item.a) item.exampleA = true;
  }
  return project;
}

/** Edits remove the corresponding flag. Flags on list items follow the item when rows are deleted. */
export function localizedProject(source: Project, lang: string): Project {
  const fields = source.exampleFields;
  const meta = { ...source.meta };
  const schema = { ...source.schema };
  if (lang !== "en") {
    for (const key of exampleText) {
      if (fields?.includes(key)) meta[key] = t(meta[key]);
    }
    if (fields?.includes("lang") && meta.lang) meta.lang = lang;
    if (fields?.includes("locale") && meta.locale && regions[lang]) meta.locale = `${lang}_${regions[lang]}`;
    if (schema.product.exampleName) schema.product = { ...schema.product, name: t(schema.product.name) };
    schema.breadcrumbs = {
      ...schema.breadcrumbs,
      items: schema.breadcrumbs.items.map((item) => item.exampleName ? { ...item, name: t(item.name) } : item),
    };
    schema.faq = {
      ...schema.faq,
      items: schema.faq.items.map((item) => ({
        ...item,
        q: item.exampleQ ? t(item.q) : item.q,
        a: item.exampleA ? t(item.a) : item.a,
      })),
    };
  }
  return { ...source, meta, schema };
}

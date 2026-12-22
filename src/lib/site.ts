export const site = {
  name: "MetaCraft",
  title: "MetaCraft: see your page as its readers do",
  description:
    "Free meta tag and Open Graph generator. See what a search result, a browser tab, a chat, a feed and a screen reader make of one page, check any head line by line, and copy the tags for HTML, Next.js, Nuxt, Astro, SvelteKit or PHP. Nothing is uploaded.",
  /** Set NEXT_PUBLIC_SITE_URL at build time to the address the site is served from. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  source: "https://github.com/Deadlymind/metacraft",
  loadout: "https://deadlymind.com/loadout",
};

export const pages = [
  { href: "/generator/", title: "Generator" },
  { href: "/check/", title: "Check a page" },
  { href: "/pages/", title: "Many pages" },
  { href: "/faq/", title: "FAQ" },
  { href: "/privacy/", title: "Privacy" },
];

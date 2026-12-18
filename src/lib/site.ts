export const siteConfig = {
  name: "MetaCraft",
  tagline: "Free meta tag, Open Graph and social preview generator",
  description:
    "Write your page's meta tags, Open Graph and Twitter card tags, and JSON-LD in one form, check title and description length, and preview how the link looks in search results and when shared. Free, with nothing uploaded: everything runs in your browser.",
  /** Set NEXT_PUBLIC_SITE_URL at build time to your production URL. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  keywords: [
    "meta tag generator",
    "open graph generator",
    "social preview generator",
    "og image maker",
    "twitter card generator",
    "json-ld generator",
    "next.js metadata generator",
    "meta tag checker",
    "seo title length checker",
    "robots.txt generator",
  ],
};

export const toolPath = "/generator/";

export const navLinks = [
  { href: "/#features", label: "Features" },
  { href: "/faq/", label: "FAQ" },
  { href: "/privacy/", label: "Privacy" },
];

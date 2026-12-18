export const faqs: { q: string; a: string }[] = [
  {
    q: "Is MetaCraft really free?",
    a: "Yes. MetaCraft is free to use with no account, no watermark and no limit on how many pages or projects you work on. There are no paid tiers and no ads.",
  },
  {
    q: "Is anything I type or upload sent to a server?",
    a: "No. The form, the previews, the code and the image maker all run in your browser. The site has no backend to send anything to. The social image you add for the preview stays in the tab's memory, and saved projects live in your browser's local storage.",
  },
  {
    q: "Which tags does MetaCraft generate?",
    a: "The basics (charset, viewport, title, description, canonical, robots, author, theme colour), Open Graph tags for website, article, product and profile pages, Twitter / X card tags, favicon and manifest links, and JSON-LD structured data for WebSite, Organization, Article, Product, FAQPage and BreadcrumbList. It can also write a starting robots.txt and a minimal sitemap.xml.",
  },
  {
    q: "How long should a title and a meta description be?",
    a: "Search engines cut titles and descriptions by width, not by character count. As a guide, a title of up to about 580 pixels (roughly 50 to 60 characters) fits on one line of a desktop result, and a description of up to about 920 pixels (roughly 150 to 160 characters) fits on desktop, with mobile results cutting a little earlier at around 120 characters. MetaCraft shows both the character count and the approximate pixel width as you type.",
  },
  {
    q: "How accurate are the previews?",
    a: "They are generic mock-ups that follow the common shapes of a search result, a large link card, a compact link card and a chat unfurl. They are good for checking length, wording and how your image is cropped. They are not screenshots of any particular product, and every app uses its own fonts, spacing and cut-off points, which also change over time. Search engines may also rewrite your title or description.",
  },
  {
    q: "What size should a social image be?",
    a: "1200 × 630 pixels (a 1.91:1 ratio) is the size large link cards are designed around, and it stays sharp on high-density screens. Keep the important content near the centre, because compact cards and some chat apps crop the picture to a square. The crop check shows exactly what is lost at 1.91:1 and at 1:1.",
  },
  {
    q: "Can MetaCraft create the social image for me?",
    a: "Yes. The built-in image maker draws a 1200 × 630 PNG from a title, a subtitle, a site label and an optional logo, with four layouts, a solid or gradient background and a choice of typefaces. You download the PNG and upload it to your own site; the image URL field in the form should then point at it.",
  },
  {
    q: "Why does the preview not show the image from my URL?",
    a: "Loading a picture from a URL would make your browser contact that server, so MetaCraft does not do it unless you press \"Load the image from its URL\". Adding the file from your device shows it in the previews without any request leaving your machine.",
  },
  {
    q: "What does the HTML import check?",
    a: "Paste a full page or just its head and MetaCraft reads the tags into the form, then audits them: which important tags are missing, which single-use tags appear more than once, whether the canonical and image URLs are absolute, whether lengths are sensible and whether any JSON-LD fails to parse. The result is a score out of 100 with a list of what to fix. The HTML is parsed without running its scripts or loading its resources.",
  },
  {
    q: "How do I use the Next.js output?",
    a: "The Next.js tab gives you a typed metadata export (and a viewport export when a theme colour is set) for the App Router. Paste it into app/layout.tsx for site-wide values or into a page.tsx for one page. JSON-LD is not part of the Metadata API, so add those script elements from the JSON-LD tab to the page itself.",
  },
  {
    q: "Where are my projects saved?",
    a: "In your browser's local storage, on this device only. The form you are working on is saved automatically, and named projects are saved when you press Save. Clearing site data, or using a different browser or device, means they are not there. To move a project, copy its generated HTML and import it on the other device.",
  },
  {
    q: "Does adding these tags guarantee better rankings or rich results?",
    a: "No. Good titles and descriptions help people decide to click, Open Graph tags control how links look when shared, and valid structured data makes a page eligible for rich results. Whether a search engine shows them, and where the page ranks, depends on much more than the tags.",
  },
];

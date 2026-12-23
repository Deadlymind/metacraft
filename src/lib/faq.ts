/** Checked against the public pages of Google, Microsoft, Meta and LinkedIn in December 2026. */
export const faqs: { q: string; a: string }[] = [
  {
    q: "Is anything I type or add sent to a server?",
    a: "No. The form, the drawings, the code and the picture maker run in your browser, and there is no server that could receive a page. A picture from your device stays on it. Only if you press “Load the image from its URL” does your browser fetch that picture, straight from the address you gave.",
  },
  {
    q: "How long should a title and a description be?",
    a: "Google publishes no limit. It says that it shortens both as needed to fit the width of the device. Measured on a computer, a title has room for about 580 pixels, often 50 to 60 letters, and a description for about 920. MetaCraft measures your text with the widths of the letters themselves, because an M takes nearly four times the room of an i.",
  },
  {
    q: "How close are the drawings to the real thing?",
    a: "Close, not exact. They are neutral drawings and not copies of a certain network. Every app has its own letters, sizes and cuts, and changes them when it likes. A search engine may also write its own title or pick a sentence from the page. Use the drawings to see what comes first, what gets lost and how a picture is cut.",
  },
  {
    q: "What size should the picture be?",
    a: "1200 by 630 pixels. Facebook recommends it, LinkedIn asks for nearly the same with 1200 by 627, and large cards elsewhere have that shape too. Keep the file small: WhatsApp asks for less than 600 KB, X and LinkedIn take up to 5 MB and Facebook up to 8. Put what matters in the middle, because small cards cut a square from it.",
  },
  {
    q: "Which tags does MetaCraft write?",
    a: "Title, description, canonical address, robots rules, author, theme colour, Open Graph for websites, articles, products and profiles, the card for X, icons, links to other languages, and structured data for articles, products, events, recipes, questions, breadcrumbs, organisations and websites. It also writes robots.txt and sitemap.xml.",
  },
  {
    q: "Which frameworks can I copy for?",
    a: "Plain HTML, Next.js with the App Router, Nuxt, Astro, SvelteKit and PHP. All of them are written from the same list of tags, so they say the same. Next.js keeps structured data apart from its metadata, so it comes with a line that you put into the page.",
  },
  {
    q: "Does structured data guarantee a rich result?",
    a: "No. It makes a page eligible for one, and the search engine decides. Google has also taken some away: results with questions and answers are gone since May 2026, and the search box of a site since November 2024. Other search engines and assistants may still read both, so MetaCraft can write them and says what to expect.",
  },
  {
    q: "What do the points under “Check a page” mean?",
    a: "They are our own marking, weighted by how much each tag matters. No search engine and no network gives such a mark. A page with 100 points has a complete and tidy head, which is not a promise of a better place in the results.",
  },
  {
    q: "How do links to other languages work?",
    a: "Each version names itself and all the others with hreflang, and all of them have to link back, or Google ignores the links. MetaCraft writes the same block for every version. You can paste the head of another version to see whether it returns the link.",
  },
  {
    q: "Can I keep my page out of AI training?",
    a: "Partly. Google’s nosnippet and max-snippet also limit what its AI answers show. For Bing, Microsoft has announced rules of its own, which count from February 2027, and MetaCraft writes them under “Robots”. Other companies read robots.txt or nothing at all. All of these are requests, not locks.",
  },
  {
    q: "Where is my work kept?",
    a: "In this browser, on this device: the page you are working on with its picture, your list of pages, and the projects you save. Nothing is there on another device or after you clear the data of this site. To move a page, copy its tags and import them on the other side.",
  },
  {
    q: "Is MetaCraft free?",
    a: "Yes. There is no account, no paid tier and no advertising, and the source code is public.",
  },
];

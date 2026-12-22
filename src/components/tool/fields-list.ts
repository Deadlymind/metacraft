// Every field of the form in one list: what it is called, what helps to fill it, and which reader it feeds.
import type { Strand } from "@/components/form/fields";
import type { FilesState, FlatKind, MetaState, SchemaKind, SchemaState } from "@/lib/meta/types";

type KeysOf<T, V> = { [K in keyof T]: T[K] extends V ? K : never }[keyof T] & string;

export type Choice = readonly [value: string, name: string];
export type Spec<K extends string = string> = {
  key: K;
  name: string;
  hint?: string;
  strand?: Strand;
  /** Default is one line of text. */
  type?: "area" | "grow" | "check" | "choice" | "colour" | "address";
  choices?: readonly Choice[];
  /** What stands in the empty field: the value it falls back to, or an example. */
  placeholder?: string;
  digits?: boolean;
  half?: boolean;
};
type MetaSpec = Spec<KeysOf<MetaState, string | boolean>>;
type FileSpec = Spec<KeysOf<FilesState, string | boolean>>;

export const pageFields: readonly MetaSpec[] = [
  { key: "title", name: "Title", type: "grow", strand: "title", placeholder: "What the page is, then the site name" },
  { key: "description", name: "Description", type: "grow", strand: "text", placeholder: "One or two sentences that make someone want to click" },
  { key: "canonical", name: "Address", type: "address", strand: "address", hint: "The preferred URL for this page. Also used for og:url.", placeholder: "https://" },
  { key: "siteName", name: "Site name", placeholder: "Example Co." },
  { key: "lang", name: "Language", hint: "Such as en or pt-BR.", half: true },
  { key: "locale", name: "Locale for Open Graph", hint: "With an underscore, as in en_GB.", half: true },
  { key: "author", name: "Author", half: true },
  { key: "themeColor", name: "Theme colour", type: "colour", half: true, hint: "Tints the browser toolbar on phones. Leave empty to skip the tag." },
  { key: "includeBasics", name: "Include charset and viewport", type: "check", hint: "The two tags every page needs. Switch off if your framework already adds them." },
];

const kindsOfPage: readonly Choice[] = [["website", "Website"], ["article", "Article"], ["product", "Product"], ["profile", "Profile"]];
export const socialFields: readonly MetaSpec[] = [
  { key: "ogTitle", name: "Social title", type: "grow", strand: "title", placeholder: "Uses the page title when empty" },
  { key: "ogDescription", name: "Social description", type: "grow", strand: "text", placeholder: "Uses the meta description when empty" },
  { key: "twitterCard", name: "Size of the picture", type: "choice", choices: [["summary_large_image", "Large"], ["summary", "Small and square"]], hint: "The card X (Twitter) shows. Other tags fall back to Open Graph." },
  { key: "ogType", name: "Kind of page", type: "choice", choices: kindsOfPage },
  { key: "twitterSite", name: "Site handle", half: true, hint: "The account of the website.", placeholder: "@yoursite" },
  { key: "twitterCreator", name: "Creator handle", half: true, hint: "The account of the author.", placeholder: "@author" },
];
export const typeFields: Record<Exclude<MetaState["ogType"], "website">, { name: string; fields: readonly MetaSpec[] }> = {
  article: {
    name: "Article details",
    fields: [
      { key: "articlePublished", name: "Published", half: true, placeholder: "2026-03-14" },
      { key: "articleModified", name: "Modified", half: true, placeholder: "2026-03-14T09:30:00Z" },
      { key: "articleAuthor", name: "Author profile URL", type: "address" },
      { key: "articleSection", name: "Section" },
      { key: "articleTags", name: "Tags", hint: "Comma separated. Each becomes its own article:tag." },
    ],
  },
  product: {
    name: "Product details",
    fields: [
      { key: "productPrice", name: "Price", half: true, placeholder: "49.00" },
      { key: "productCurrency", name: "Currency", half: true, placeholder: "EUR" },
      { key: "productAvailability", name: "Availability", type: "choice", choices: [["", "Not set"], ["in stock", "In stock"], ["out of stock", "Out of stock"], ["preorder", "Preorder"], ["backorder", "Backorder"], ["discontinued", "Discontinued"]] },
      { key: "productBrand", name: "Brand" },
    ],
  },
  profile: {
    name: "Profile details",
    fields: [
      { key: "profileFirstName", name: "First name", half: true },
      { key: "profileLastName", name: "Last name", half: true },
      { key: "profileUsername", name: "Username" },
    ],
  },
};

export const pictureFields: readonly MetaSpec[] = [
  { key: "ogImage", name: "Picture address", type: "address", strand: "picture", hint: "The address of the picture that link cards show. It must be a full https:// URL that anyone can reach.", placeholder: "https://" },
  { key: "ogImageAlt", name: "The picture in words", type: "grow", strand: "picture", placeholder: "What the picture shows, in a sentence" },
  { key: "ogImageWidth", name: "Width (px)", half: true, digits: true, placeholder: "1200" },
  { key: "ogImageHeight", name: "Height (px)", half: true, digits: true, placeholder: "630" },
];

export const robotsFields: readonly MetaSpec[] = [
  { key: "robotsIndex", name: "May appear in search results", type: "check", hint: "Off writes noindex: the page is dropped from search results." },
  { key: "robotsFollow", name: "Follow links", type: "check", hint: "Off writes nofollow: links on the page pass no signals." },
  { key: "nosnippet", name: "No text from the page", type: "check", hint: "Writes nosnippet. Google also keeps the text out of its AI answers." },
  { key: "noimageindex", name: "No pictures", type: "check", hint: "Images on the page are not indexed." },
  { key: "notranslate", name: "No translation", type: "check", hint: "No offer to translate the page in results." },
  { key: "maxSnippet", name: "Longest text (max-snippet)", hint: "Characters of text. -1 for no limit, 0 for none.", half: true, digits: true },
  { key: "maxVideoPreview", name: "Longest video (max-video-preview)", hint: "Seconds of video. -1 for no limit.", half: true, digits: true },
  { key: "maxImagePreview", name: "Largest picture (max-image-preview)", type: "choice", choices: [["", "Not set"], ["none", "None"], ["standard", "Standard"], ["large", "Large"]] },
  { key: "unavailableAfter", name: "Last day in search results", placeholder: "2027-12-31" },
  { key: "bingTraining", name: "Training of AI models at Bing", type: "choice", choices: [["", "Not set"], ["disallow", "Not allowed"]], hint: "Microsoft follows these two rules from 1 February 2027, in its own products only." },
  { key: "bingGrounding", name: "AI answers at Bing", type: "choice", choices: [["", "Not set"], ["disallow", "Not allowed"], ["disallowextended", "Not allowed, wide"]] },
  { key: "noarchive", name: "No cached copy (noarchive)", type: "check", hint: "Google ignores it since it stopped keeping copies." },
];

export const iconFields: readonly MetaSpec[] = [
  { key: "iconIco", name: "Favicon (.ico or .png)", type: "address", hint: "Square and at least 48 × 48 pixels. This is the one Google shows beside a result.", placeholder: "/favicon.ico" },
  { key: "iconSvg", name: "SVG icon", type: "address", hint: "Sharp at any size, and can adapt to dark mode.", placeholder: "/icon.svg" },
  { key: "iconApple", name: "Apple touch icon", type: "address", hint: "180 × 180 PNG, used when the page is added to a home screen.", placeholder: "/apple-touch-icon.png" },
  { key: "manifest", name: "Web app manifest", type: "address", hint: "Optional. Lists the larger icons for installed apps.", placeholder: "/site.webmanifest" },
];

export const fileFields: { robots: readonly FileSpec[]; sitemap: readonly FileSpec[] } = {
  robots: [
    { key: "robotsMode", name: "Crawlers", type: "choice", choices: [["allow", "Allow everything, except the paths below"], ["block", "Block the whole site"]] },
    { key: "disallow", name: "Disallowed paths", type: "area", hint: "One path per line.", placeholder: "/admin/" },
    { key: "includeSitemapLine", name: "Add the Sitemap line", type: "check", hint: "Needs a canonical URL or a sitemap address." },
    { key: "sitemapUrl", name: "Sitemap address", type: "address", hint: "Leave empty for /sitemap.xml on the canonical URL's domain." },
  ],
  sitemap: [
    { key: "sitemapUrls", name: "Pages", type: "area", hint: "Paths or full URLs. Paths are joined to the canonical URL's domain. Empty means just this page.", placeholder: "/\n/about/" },
    { key: "changefreq", name: "Change frequency", type: "choice", choices: [["", "Leave out"], ["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"], ["yearly", "Yearly"]], hint: "Google ignores it. Other search engines may read it." },
    { key: "lastmod", name: "Date every page as changed today", type: "check", hint: "Only when it is true. Search engines stop believing dates that are not." },
  ],
};

type DataSpec<K extends FlatKind> = Spec<Exclude<KeysOf<SchemaState[K], string | boolean>, "on" | "exampleName">>;
const stock: readonly Choice[] = [["InStock", "In stock"], ["LimitedAvailability", "Few left"], ["OutOfStock", "Out of stock"], ["SoldOut", "Sold out"], ["PreOrder", "Preorder"], ["BackOrder", "Backorder"], ["OnlineOnly", "Online only"], ["InStoreOnly", "In the shop only"], ["Discontinued", "Discontinued"]];
const from = { name: "Uses the page title when empty", text: "Uses the meta description when empty", image: "Uses the social image when empty", author: "Uses the author when empty", site: "Uses the site name when empty", home: "Uses the canonical domain when empty" };

export const dataFields: { [K in FlatKind]: readonly DataSpec<K>[] } = {
  article: [
    { key: "type", name: "Type", type: "choice", choices: [["Article", "Article"], ["BlogPosting", "Blog post"], ["NewsArticle", "News"]] },
    { key: "headline", name: "Headline", placeholder: "Uses the social title when empty" },
    { key: "image", name: "Image URL", type: "address", placeholder: from.image },
    { key: "datePublished", name: "Published", half: true, placeholder: "2026-03-14" },
    { key: "dateModified", name: "Modified", half: true, placeholder: "2026-03-14" },
    { key: "authorName", name: "Author name", half: true, placeholder: from.author },
    { key: "authorUrl", name: "Author URL", type: "address", half: true },
    { key: "publisherName", name: "Publisher name", half: true, placeholder: from.site },
    { key: "publisherLogo", name: "Publisher logo URL", type: "address", half: true },
  ],
  product: [
    { key: "name", name: "Name", placeholder: "Uses the social title when empty" },
    { key: "description", name: "Description", type: "grow", placeholder: from.text },
    { key: "image", name: "Image URL", type: "address", placeholder: from.image },
    { key: "price", name: "Price", half: true, hint: "A plain number, no symbol.", placeholder: "49.00" },
    { key: "currency", name: "Currency", half: true, placeholder: "EUR" },
    { key: "availability", name: "Availability", type: "choice", choices: stock },
    { key: "brand", name: "Brand", half: true },
    { key: "sku", name: "SKU", half: true },
    { key: "ratingValue", name: "Rating value", half: true, placeholder: "4.7" },
    { key: "reviewCount", name: "Review count", half: true, digits: true, placeholder: "212", hint: "Only add ratings that are shown on the page." },
  ],
  event: [
    { key: "name", name: "Name", placeholder: from.name },
    { key: "startDate", name: "Starts", half: true, placeholder: "2027-05-21T19:30" },
    { key: "endDate", name: "Ends", half: true, placeholder: "2027-05-21T22:30" },
    { key: "status", name: "Status", type: "choice", choices: [["EventScheduled", "As planned"], ["EventRescheduled", "Moved to a new date"], ["EventPostponed", "Postponed, no new date yet"], ["EventCancelled", "Cancelled"]] },
    { key: "previousStartDate", name: "Date before it was moved", placeholder: "2027-05-14T19:30" },
    { key: "placeName", name: "Place" },
    { key: "street", name: "Street and number", half: true },
    { key: "city", name: "City", half: true },
    { key: "postalCode", name: "Postcode", half: true },
    { key: "country", name: "Country", half: true, placeholder: "GB" },
    { key: "price", name: "Price", half: true, hint: "0 when it is free.", placeholder: "9.50" },
    { key: "currency", name: "Currency", half: true, placeholder: "GBP" },
    { key: "ticketUrl", name: "Where to get tickets", type: "address", placeholder: "https://" },
    { key: "ticketsFrom", name: "Tickets from", half: true, placeholder: "2027-02-01T10:00" },
    { key: "availability", name: "Availability", type: "choice", choices: stock, half: true },
    { key: "performer", name: "Who performs", half: true },
    { key: "organizerName", name: "Organiser", half: true, placeholder: from.site },
    { key: "organizerUrl", name: "Organiser's address", type: "address", placeholder: "https://" },
    { key: "description", name: "Description", type: "grow", placeholder: from.text },
    { key: "image", name: "Image URL", type: "address", placeholder: from.image },
  ],
  recipe: [
    { key: "name", name: "Name", placeholder: from.name },
    { key: "image", name: "Image URL", type: "address", placeholder: from.image },
    { key: "prepMinutes", name: "Minutes to prepare", half: true, digits: true },
    { key: "cookMinutes", name: "Minutes to cook", half: true, digits: true },
    { key: "servings", name: "Servings", half: true },
    { key: "calories", name: "Calories per serving", half: true, digits: true },
    { key: "ingredients", name: "Ingredients", type: "area", hint: "One per line." },
    { key: "steps", name: "Steps", type: "area", hint: "One per line." },
    { key: "category", name: "Category", half: true, placeholder: "Dessert" },
    { key: "cuisine", name: "Cuisine", half: true, placeholder: "Italian" },
    { key: "author", name: "Author", half: true, placeholder: from.author },
    { key: "datePublished", name: "Published", half: true, placeholder: "2026-03-14" },
    { key: "ratingValue", name: "Rating value", half: true, placeholder: "4.7" },
    { key: "reviewCount", name: "Review count", half: true, digits: true, hint: "Only add ratings that are shown on the page." },
    { key: "description", name: "Description", type: "grow", placeholder: from.text },
  ],
  organization: [
    { key: "name", name: "Name", placeholder: from.site },
    { key: "url", name: "Address", type: "address", placeholder: from.home },
    { key: "logo", name: "Logo URL", type: "address", hint: "At least 112 × 112 pixels." },
    { key: "sameAs", name: "Profiles", type: "area", hint: "Social and directory profile URLs, one per line." },
  ],
  website: [
    { key: "name", name: "Name", placeholder: from.site },
    { key: "url", name: "Address", type: "address", placeholder: from.home },
    { key: "searchUrl", name: "Search URL template", type: "address", hint: "Google no longer shows the search box. Keep {search_term_string} where the query goes." },
  ],
};

export const dataKinds: readonly { id: SchemaKind; name: string; text: string }[] = [
  { id: "article", name: "Article", text: "For posts, news and guides." },
  { id: "product", name: "Product", text: "Price, availability and rating for one product." },
  { id: "event", name: "Event", text: "Something with a date and a place that people can go to." },
  { id: "recipe", name: "Recipe", text: "Times, ingredients and steps of a dish." },
  { id: "breadcrumbs", name: "Breadcrumb trail", text: "The trail from the home page to this page." },
  { id: "faq", name: "Questions and answers", text: "Google stopped showing these results in May 2026. Other readers may still use them." },
  { id: "organization", name: "Organisation", text: "Who is behind the site: name, logo and profiles. For the home or about page." },
  { id: "website", name: "Website", text: "The name of the site, for its home page." },
];

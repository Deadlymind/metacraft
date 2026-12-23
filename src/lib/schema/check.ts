// Checks structured data against what Google asks for, as its pages said in December 2026.
// The same rules look at the data MetaCraft builds and at data somebody pastes.
import { t } from "@/i18n";
import { isAbsoluteUrl } from "@/lib/meta/url";
import { isCurrency, isIsoDate, isRealDate } from "@/lib/meta/values";

export type Family = "article" | "product" | "event" | "recipe" | "organization" | "website" | "breadcrumbs" | "faq" | "localbusiness";

export type SchemaFinding = {
  /** error: the result cannot be shown. warn: something is wrong. tip: worth adding. */
  level: "error" | "warn" | "tip";
  /** Where it is, such as `offers.price`. */
  path: string;
  text: string;
};

type Node = Record<string, unknown>;
const isNode = (value: unknown): value is Node => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]);
const first = (value: unknown): unknown => list(value)[0];

export function typesOf(node: unknown): string[] {
  return isNode(node) ? list(node["@type"]).filter((one): one is string => typeof one === "string").map((one) => one.replace(/^(https?:\/\/)?schema\.org\//i, "")) : [];
}

/** Subtypes count as their parent: a MusicEvent is an event, a Bakery a local business. */
const families: readonly (readonly [Family, RegExp])[] = [
  ["article", /^(Article|NewsArticle|BlogPosting|TechArticle|Report|ScholarlyArticle|LiveBlogPosting|(Analysis|Background|Opinion|Reportage|Review)NewsArticle)$/],
  ["product", /^(Product|ProductGroup|IndividualProduct|ProductModel|Vehicle|Car)$/],
  ["event", /^(\w*Event|Festival|Hackathon|EventSeries|ConferenceEvent)$/],
  ["recipe", /^Recipe$/],
  ["localbusiness", /^(LocalBusiness|\w*(Store|Shop|Business|Salon|Agent|Clinic|Repair)|Restaurant|Bakery|BarOrPub|CafeOrCoffeeShop|FoodEstablishment|IceCreamShop|Winery|Brewery|Hotel|Hostel|Motel|BedAndBreakfast|LodgingBusiness|Dentist|Physician|Pharmacy|Hospital|Library|Attorney|Notary|Plumber|Electrician|Locksmith|HousePainter|RoofingContractor|GeneralContractor|AutoRepair|AutoDealer|GasStation|ChildCare|AnimalShelter|EmploymentAgency|SelfStorage|TravelAgency|ShoppingCenter|HealthClub|DaySpa|Florist)$/],
  ["organization", /^(Organization|Corporation|OnlineStore|OnlineBusiness|NGO|EducationalOrganization|School|HighSchool|CollegeOrUniversity|NewsMediaOrganization|GovernmentOrganization|SportsTeam|SportsOrganization|MusicGroup|PerformingGroup|ResearchOrganization|MedicalOrganization|Airline|Consortium|Project)$/],
  ["website", /^WebSite$/],
  ["breadcrumbs", /^BreadcrumbList$/],
  ["faq", /^FAQPage$/],
];
/** An online shop is an organisation without a door, although its name ends like that of a local one. */
export function familyOf(node: unknown): Family | null {
  for (const type of typesOf(node)) {
    if (/^Online(Store|Business)$/.test(type)) return "organization";
    const found = families.find(([, pattern]) => pattern.test(type));
    if (found) return found[0];
  }
  return null;
}

/** All values at a path, looking into every entry of a list on the way. */
function valuesAt(node: unknown, path: string): unknown[] {
  return path.split(".").reduce<unknown[]>((nodes, key) => nodes.flatMap((one) => (isNode(one) ? list(one[key]) : [])), [node]);
}
const has = (node: unknown, path: string): boolean => valuesAt(node, path).some((one) => (typeof one === "string" ? one.trim() !== "" : one !== undefined && one !== null));

/** Required first, then what Google recommends. `a|b` means one of them is enough. */
export const wishes: Record<Family, { required: readonly string[]; recommended: readonly string[] }> = {
  article: { required: [], recommended: ["headline", "image", "datePublished", "dateModified", "author.name", "author.url|author.sameAs"] },
  product: { required: ["name", "offers|review|aggregateRating"], recommended: ["image", "description", "brand", "offers.priceCurrency", "offers.availability", "sku|gtin|mpn", "aggregateRating"] },
  event: { required: ["name", "startDate", "location.address"], recommended: ["location.name", "endDate", "description", "image", "eventStatus", "organizer.name", "performer", "offers.price", "offers.url"] },
  recipe: { required: ["name", "image"], recommended: ["author", "datePublished", "description", "prepTime", "cookTime", "recipeYield", "recipeIngredient", "recipeInstructions", "recipeCategory", "recipeCuisine", "nutrition.calories", "aggregateRating"] },
  organization: { required: [], recommended: ["name", "url", "logo", "sameAs"] },
  localbusiness: { required: ["name", "address"], recommended: ["telephone", "url", "openingHoursSpecification", "geo"] },
  website: { required: ["name", "url"], recommended: [] },
  breadcrumbs: { required: ["itemListElement"], recommended: [] },
  faq: { required: ["mainEntity"], recommended: [] },
};

export const missing = (node: unknown, paths: readonly string[]): string[] => paths.filter((path) => !path.split("|").some((one) => has(node, one)));

const dates = ["startDate", "endDate", "previousStartDate", "datePublished", "dateModified", "offers.validFrom", "offers.priceValidUntil"];
const addresses = ["url", "image", "logo", "sameAs", "author.url", "offers.url", "organizer.url", "mainEntityOfPage"];
const stock = ["BackOrder", "Discontinued", "InStock", "InStoreOnly", "LimitedAvailability", "OnlineOnly", "OutOfStock", "PreOrder", "PreSale", "SoldOut", "MadeToOrder", "Reserved"];
const period = /^P(?!$)(\d+([.,]\d+)?Y)?(\d+([.,]\d+)?M)?(\d+([.,]\d+)?W)?(\d+([.,]\d+)?D)?(T(?=\d)(\d+([.,]\d+)?H)?(\d+([.,]\d+)?M)?(\d+([.,]\d+)?S)?)?$/;

const shorten = (value: unknown): string => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 60 ? `${text.slice(0, 58)}…` : text;
};

/** Everything that is wrong or missing in one piece of structured data. */
export function checkNode(node: unknown): SchemaFinding[] {
  const family = familyOf(node);
  if (!family || !isNode(node)) return [];
  const found: SchemaFinding[] = [];
  const add = (level: SchemaFinding["level"], path: string, text: string) => found.push({ level, path, text });
  const name = typesOf(node)[0];
  const list_ = (path: string) => path.split("|").join(t(" or "));
  const needed = (type: string, field: string) =>
    family === "website" ? t("{type}: {field} is missing. Google needs it to show the name of the site.", { type, field }) : t("{type}: {field} is missing. Without it Google shows the page as a plain result.", { type, field });

  for (const path of missing(node, wishes[family].required)) {
    if (path === "itemListElement" || path === "mainEntity") continue;
    add("error", path.split("|")[0], needed(name, list_(path)));
  }

  for (const path of dates) {
    for (const value of valuesAt(node, path)) {
      if (typeof value === "string" && value.trim() && !isIsoDate(value.trim())) add(wishes[family].required.includes(path) ? "error" : "warn", path, t("{type}: {field} must be written like 2026-03-14 or 2026-03-14T19:30, not “{value}”.", { type: name, field: path, value: shorten(value) }));
    }
  }
  for (const path of addresses) {
    for (const value of valuesAt(node, path)) {
      const address = isNode(value) ? (value.url ?? value.contentUrl ?? value["@id"]) : value;
      if (typeof address === "string" && address.trim() && !isAbsoluteUrl(address)) add("warn", path, t("{type}: {field} needs a full address that starts with https://, not “{value}”.", { type: name, field: path, value: shorten(address) }));
    }
  }

  for (const offer of valuesAt(node, "offers")) {
    if (!isNode(offer)) continue;
    const price = first(offer.price ?? (isNode(offer.priceSpecification) ? offer.priceSpecification.price : undefined) ?? offer.lowPrice);
    if (price === undefined || price === "") {
      if (family === "product") add("error", "offers.price", needed(name, "offers.price"));
    } else {
      if (!/^\d+(\.\d+)?$/.test(String(price).trim())) add("error", "offers.price", t("{type}: the price must be a plain number with a point, such as 49.00, not “{value}”.", { type: name, value: shorten(price) }));
      const currency = first(offer.priceCurrency ?? (isNode(offer.priceSpecification) ? offer.priceSpecification.priceCurrency : undefined));
      if (!currency) add("warn", "offers.priceCurrency", t("{type}: a price needs a currency code, for example USD.", { type: name }));
      else if (!isCurrency(String(currency))) add("error", "offers.priceCurrency", t("{type}: “{value}” is not a currency code. Use three letters, such as USD or EUR.", { type: name, value: shorten(currency) }));
    }
    const availability = first(offer.availability);
    if (typeof availability === "string" && !stock.includes(availability.replace(/^(https?:\/\/)?schema\.org\//i, ""))) add("warn", "offers.availability", t("{type}: “{value}” is not one of the words for availability, such as InStock or SoldOut.", { type: name, value: shorten(availability) }));
  }

  for (const rating of valuesAt(node, "aggregateRating")) {
    if (!isNode(rating)) continue;
    const value = String(first(rating.ratingValue) ?? "").trim();
    if (!value) add("error", "aggregateRating.ratingValue", needed(name, "aggregateRating.ratingValue"));
    else if (!/^\d+(\.\d+)?%?$|^\d+(\.\d+)?\s*\/\s*\d+$/.test(value)) add("error", "aggregateRating.ratingValue", t("{type}: write the rating with a point, such as 4.4, not “{value}”.", { type: name, value: shorten(value) }));
    else {
      const best = Number(first(rating.bestRating) ?? 5);
      if (/^[\d.]+$/.test(value) && Number(value) > best) add("error", "aggregateRating.ratingValue", t("{type}: a rating of {value} is above the highest one, {best}. Add bestRating if the scale is longer.", { type: name, value, best }));
    }
    if (!has(rating, "reviewCount") && !has(rating, "ratingCount")) add("error", "aggregateRating.reviewCount", t("{type}: a rating needs the number of reviews or ratings behind it.", { type: name }));
  }

  if (family === "event") {
    if (valuesAt(node, "location").some((place) => typesOf(place).includes("VirtualLocation")) && !has(node, "location.address")) add("warn", "location", t("Google lists events that people can go to. One that is only online does not qualify."));
    const [start, end] = ["startDate", "endDate"].map((path) => String(first(valuesAt(node, path)) ?? ""));
    if (isRealDate(start) && isRealDate(end) && (start.length === 10 || end.length === 10 ? end.slice(0, 10) < start.slice(0, 10) : Date.parse(end) < Date.parse(start))) add("error", "endDate", t("The event ends before it starts."));
  }
  if (family === "recipe") {
    for (const path of ["prepTime", "cookTime", "totalTime"]) {
      for (const value of valuesAt(node, path)) if (typeof value === "string" && value.trim() && !period.test(value.trim())) add("error", path, t("{type}: {field} must be written like PT1H30M, not “{value}”.", { type: name, field: path, value: shorten(value) }));
    }
    if (has(node, "prepTime") !== has(node, "cookTime")) add("warn", has(node, "prepTime") ? "cookTime" : "prepTime", t("Give both the time to prepare and the time to cook. Google uses them only together."));
    if (has(node, "nutrition.calories") && !has(node, "recipeYield")) add("warn", "recipeYield", t("Calories count per serving, so the recipe has to say how many servings it makes."));
  }
  if (family === "breadcrumbs") {
    const steps = list(node.itemListElement).filter(isNode);
    if (steps.length < 2) add("error", "itemListElement", t("A breadcrumb trail needs at least two steps."));
    steps.forEach((step, index) => {
      const item = step.item;
      if (!has(step, "name") && !has(step, "item.name")) add("error", `itemListElement.${index}.name`, t("Step {number} of the breadcrumb trail has no name.", { number: index + 1 }));
      if (!has(step, "position")) add("error", `itemListElement.${index}.position`, t("Step {number} of the breadcrumb trail has no position.", { number: index + 1 }));
      const address = isNode(item) ? (item["@id"] ?? item.url) : item;
      if (!address && index < steps.length - 1) add("error", `itemListElement.${index}.item`, t("Step {number} of the breadcrumb trail has no address. Only the last one may go without.", { number: index + 1 }));
      else if (typeof address === "string" && address && !isAbsoluteUrl(address)) add("warn", `itemListElement.${index}.item`, t("Step {number} of the breadcrumb trail needs a full address that starts with https://.", { number: index + 1 }));
    });
  }
  if (family === "faq") {
    const questions = list(node.mainEntity).filter(isNode);
    if (!questions.length) add("error", "mainEntity", t("There is no question with an answer yet."));
    questions.forEach((question, index) => {
      if (!has(question, "name")) add("error", `mainEntity.${index}.name`, t("Question {number} has no text.", { number: index + 1 }));
      if (!has(question, "acceptedAnswer.text")) add("error", `mainEntity.${index}.acceptedAnswer`, t("Question {number} has no answer.", { number: index + 1 }));
    });
  }
  return found;
}

/** What Google would like to have as well, as names of fields. */
export const recommended = (node: unknown): string[] => {
  const family = familyOf(node);
  return family ? missing(node, wishes[family].recommended) : [];
};

/** Every piece of structured data in a block: the entries of a list and of a @graph one by one. */
export function nodesOf(data: unknown): Node[] {
  if (Array.isArray(data)) return data.flatMap(nodesOf);
  if (!isNode(data)) return [];
  return Array.isArray(data["@graph"]) ? data["@graph"].flatMap(nodesOf) : [data];
}

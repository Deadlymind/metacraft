"use client";

import { plural } from "@/i18n";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { sitemapEntries, sitemapLocation } from "@/lib/meta/generate";
import { descriptionReport, limits, titleReport } from "@/lib/meta/measure";
import { robotsContent } from "@/lib/meta/tags";
import type { FilesState, ImagePreview, MetaKey, MetaState, OgType, Project, TwitterCard } from "@/lib/meta/types";
import { AreaField, Field, LengthMeter, SectionTitle, TextField, ToggleRow } from "./fields";

export type SetMeta = <K extends MetaKey>(key: K, value: MetaState[K]) => void;

interface TabProps {
  meta: MetaState;
  set: SetMeta;
}

export function PageTab({ meta, set }: TabProps) {
  const title = titleReport(meta.title);
  const description = descriptionReport(meta.description);
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <TextField
          id="f-title"
          label="Title"
          value={meta.title}
          onChange={(v) => set("title", v)}
          placeholder="What the page is, then the site name"
          maxLength={300}
        />
        <LengthMeter id="f-title-meter" report={title} charLimit={limits.title.chars} marks={[{ px: limits.title.px, label: "Desktop cut-off" }]} />
      </div>
      <div className="space-y-2">
        <AreaField
          id="f-description"
          label="Description"
          value={meta.description}
          onChange={(v) => set("description", v)}
          placeholder="One or two sentences that make someone want to click"
          rows={3}
          maxLength={1000}
        />
        <LengthMeter
          id="f-description-meter"
          report={description}
          charLimit={limits.description.chars}
          marks={[
            { px: limits.description.mobilePx, label: "Mobile" },
            { px: limits.description.px, label: "Desktop" },
          ]}
        />
      </div>
      <TextField
        id="f-canonical"
        label="Canonical URL"
        value={meta.canonical}
        onChange={(v) => set("canonical", v)}
        placeholder="https://www.example.com/page/"
        inputMode="url"
        mono
        hint="The preferred URL for this page. Also used for og:url."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id="f-site" label="Site name" value={meta.siteName} onChange={(v) => set("siteName", v)} placeholder="Example Co." maxLength={120} />
        <TextField id="f-author" label="Author" value={meta.author} onChange={(v) => set("author", v)} placeholder="Optional" maxLength={120} />
        <TextField
          id="f-lang"
          label="Language"
          value={meta.lang}
          onChange={(v) => set("lang", v)}
          placeholder="en"
          mono
          maxLength={20}
          hint="Language code for the lang attribute on <html>, such as en or pt-BR."
        />
        <TextField
          id="f-locale"
          label="Open Graph locale"
          value={meta.locale}
          onChange={(v) => set("locale", v)}
          placeholder="en_US"
          mono
          maxLength={20}
          hint="Separate the language and country codes with an underscore, as in en_GB."
        />
      </div>
      <Field id="f-theme" label="Theme colour" hint="Tints the browser toolbar on phones. Leave empty to skip the tag.">
        <div className="flex items-center gap-2">
          <input
            type="color"
            aria-label="Pick a theme colour"
            value={/^#[0-9a-f]{6}$/i.test(meta.themeColor) ? meta.themeColor : "#ffffff"}
            onChange={(e) => set("themeColor", e.target.value)}
            className="h-8 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
          />
          <input
            id="f-theme"
            value={meta.themeColor}
            onChange={(e) => set("themeColor", e.target.value)}
            placeholder="#0b72b9"
            maxLength={40}
            spellCheck={false}
            autoComplete="off"
            aria-describedby="f-theme-hint"
            className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 font-mono text-[13px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          />
        </div>
      </Field>
      <ToggleRow
        id="f-basics"
        label="Include charset and viewport"
        hint="The two tags every page needs. Switch off if your framework already adds them."
        checked={meta.includeBasics}
        onChange={(v) => set("includeBasics", v)}
      />
    </div>
  );
}

const UNSET = "unset";

export function SearchTab({ meta, set }: TabProps) {
  return (
    <div className="space-y-6">
      <SectionTitle hint="What search engines may do with this page.">Indexing</SectionTitle>
      <div className="space-y-4">
        <ToggleRow
          id="f-index"
          label="Allow indexing"
          hint="Off writes noindex: the page is dropped from search results."
          checked={meta.robotsIndex}
          onChange={(v) => set("robotsIndex", v)}
        />
        <ToggleRow
          id="f-follow"
          label="Follow links"
          hint="Off writes nofollow: links on the page pass no signals."
          checked={meta.robotsFollow}
          onChange={(v) => set("robotsFollow", v)}
        />
      </div>
      <SectionTitle hint="How much of the page a result may show.">Snippets and previews</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="f-max-snippet"
          label="max-snippet"
          value={meta.maxSnippet}
          onChange={(v) => set("maxSnippet", v)}
          placeholder="Not set"
          inputMode="numeric"
          mono
          maxLength={6}
          hint="Characters of text. -1 for no limit, 0 for none."
        />
        <TextField
          id="f-max-video"
          label="max-video-preview"
          value={meta.maxVideoPreview}
          onChange={(v) => set("maxVideoPreview", v)}
          placeholder="Not set"
          inputMode="numeric"
          mono
          maxLength={6}
          hint="Seconds of video. -1 for no limit."
        />
        <Field id="f-max-image" label="max-image-preview" hint="Choose “large” to allow large thumbnails.">
          <Select value={meta.maxImagePreview || UNSET} onValueChange={(v) => set("maxImagePreview", (v === UNSET ? "" : v) as ImagePreview)}>
            <SelectTrigger id="f-max-image" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={UNSET}>Not set</SelectItem>
              <SelectItem value="large">large</SelectItem>
              <SelectItem value="standard">standard</SelectItem>
              <SelectItem value="none">none</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <div className="space-y-4">
        <ToggleRow id="f-nosnippet" label="nosnippet" hint="No text snippet or video preview at all." checked={meta.nosnippet} onChange={(v) => set("nosnippet", v)} />
        <ToggleRow id="f-noarchive" label="noarchive" hint="No cached copy of the page." checked={meta.noarchive} onChange={(v) => set("noarchive", v)} />
        <ToggleRow id="f-noimageindex" label="noimageindex" hint="Images on the page are not indexed." checked={meta.noimageindex} onChange={(v) => set("noimageindex", v)} />
        <ToggleRow id="f-notranslate" label="notranslate" hint="No offer to translate the page in results." checked={meta.notranslate} onChange={(v) => set("notranslate", v)} />
      </div>
      <div className="rounded-lg border bg-muted/40 px-3 py-2.5">
        <div className="text-xs text-muted-foreground">Resulting robots value</div>
        <code dir="ltr" className="mt-1 block font-mono text-[13px] break-words">{robotsContent(meta)}</code>
      </div>
    </div>
  );
}

const ogTypes: { value: OgType; label: string }[] = [
  { value: "website", label: "website" },
  { value: "article", label: "article" },
  { value: "product", label: "product" },
  { value: "profile", label: "profile" },
];

export function SocialTab({ meta, set }: TabProps) {
  return (
    <div className="space-y-6">
      <SectionTitle hint="Used by chat apps, social networks and anything else that unfurls a link.">Open Graph</SectionTitle>
      <Field id="f-og-type" label="Type">
        <Select value={meta.ogType} onValueChange={(v) => set("ogType", v as OgType)}>
          <SelectTrigger id="f-og-type" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ogTypes.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <TextField
        id="f-og-title"
        label="Social title"
        value={meta.ogTitle}
        onChange={(v) => set("ogTitle", v)}
        rawPlaceholder={!!meta.title}
        placeholder={meta.title || "Uses the page title when empty"}
        maxLength={300}
        hint="Leave empty to reuse the page title. Cards have their own site label, so the title can drop the site name."
      />
      <AreaField
        id="f-og-description"
        label="Social description"
        value={meta.ogDescription}
        onChange={(v) => set("ogDescription", v)}
        rawPlaceholder={!!meta.description}
        placeholder={meta.description || "Uses the meta description when empty"}
        rows={2}
        maxLength={1000}
        hint="Leave empty to reuse the meta description."
      />

      {meta.ogType === "article" ? (
        <div className="space-y-4 rounded-xl border p-4">
          <SectionTitle>Article details</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField id="f-art-published" label="Published" value={meta.articlePublished} onChange={(v) => set("articlePublished", v)} placeholder="2026-03-14T09:30:00Z" mono maxLength={40} hint="ISO 8601 date or date and time." />
            <TextField id="f-art-modified" label="Modified" value={meta.articleModified} onChange={(v) => set("articleModified", v)} placeholder="Optional" mono maxLength={40} />
            <TextField id="f-art-author" label="Author profile URL" value={meta.articleAuthor} onChange={(v) => set("articleAuthor", v)} placeholder="https://www.example.com/authors/name/" mono inputMode="url" />
            <TextField id="f-art-section" label="Section" value={meta.articleSection} onChange={(v) => set("articleSection", v)} placeholder="Technology" maxLength={120} />
          </div>
          <TextField id="f-art-tags" label="Tags" value={meta.articleTags} onChange={(v) => set("articleTags", v)} placeholder="first tag, second tag" hint="Comma separated. Each becomes its own article:tag." />
        </div>
      ) : null}

      {meta.ogType === "product" ? (
        <div className="space-y-4 rounded-xl border p-4">
          <SectionTitle>Product details</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField id="f-prod-price" label="Price" value={meta.productPrice} onChange={(v) => set("productPrice", v)} placeholder="49.00" mono inputMode="decimal" maxLength={20} hint="A plain number, no symbol." />
            <TextField id="f-prod-currency" label="Currency" value={meta.productCurrency} onChange={(v) => set("productCurrency", v)} placeholder="USD" mono maxLength={3} hint="Three-letter ISO 4217 code." />
            <Field id="f-prod-availability" label="Availability">
              <Select value={meta.productAvailability || UNSET} onValueChange={(v) => set("productAvailability", v === UNSET ? "" : v)}>
                <SelectTrigger translate={meta.productAvailability && !["in stock", "out of stock", "preorder", "backorder", "discontinued"].includes(meta.productAvailability) ? "no" : undefined} id="f-prod-availability" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNSET}>Not set</SelectItem>
                  <SelectItem value="in stock">in stock</SelectItem>
                  <SelectItem value="out of stock">out of stock</SelectItem>
                  <SelectItem value="preorder">preorder</SelectItem>
                  <SelectItem value="backorder">backorder</SelectItem>
                  <SelectItem value="discontinued">discontinued</SelectItem>
                  {meta.productAvailability && !["in stock", "out of stock", "preorder", "backorder", "discontinued"].includes(meta.productAvailability) ? (
                    <SelectItem translate="no" value={meta.productAvailability}>{meta.productAvailability}</SelectItem>
                  ) : null}
                </SelectContent>
              </Select>
            </Field>
            <TextField id="f-prod-brand" label="Brand" value={meta.productBrand} onChange={(v) => set("productBrand", v)} placeholder="Optional" maxLength={120} />
          </div>
        </div>
      ) : null}

      {meta.ogType === "profile" ? (
        <div className="space-y-4 rounded-xl border p-4">
          <SectionTitle>Profile details</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField id="f-prof-first" label="First name" value={meta.profileFirstName} onChange={(v) => set("profileFirstName", v)} maxLength={80} />
            <TextField id="f-prof-last" label="Last name" value={meta.profileLastName} onChange={(v) => set("profileLastName", v)} maxLength={80} />
          </div>
          <TextField id="f-prof-username" label="Username" value={meta.profileUsername} onChange={(v) => set("profileUsername", v)} mono maxLength={80} />
        </div>
      ) : null}

      <SectionTitle hint="The card X (Twitter) shows. Other tags fall back to Open Graph.">Twitter / X card</SectionTitle>
      <Field id="f-tw-card" label="Card type">
        <Select value={meta.twitterCard} onValueChange={(v) => set("twitterCard", v as TwitterCard)}>
          <SelectTrigger id="f-tw-card" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="summary_large_image">summary_large_image (large picture)</SelectItem>
            <SelectItem value="summary">summary (small square picture)</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id="f-tw-site" label="Site handle" value={meta.twitterSite} onChange={(v) => set("twitterSite", v)} placeholder="@yoursite" mono maxLength={60} hint="The account of the website." />
        <TextField id="f-tw-creator" label="Creator handle" value={meta.twitterCreator} onChange={(v) => set("twitterCreator", v)} placeholder="@author" mono maxLength={60} hint="The account of the author." />
      </div>
    </div>
  );
}

export function IconsTab({ meta, set }: TabProps) {
  const fillDefaults = () => {
    if (!meta.iconIco) set("iconIco", "/favicon.ico");
    if (!meta.iconSvg) set("iconSvg", "/icon.svg");
    if (!meta.iconApple) set("iconApple", "/apple-touch-icon.png");
    if (!meta.manifest) set("manifest", "/site.webmanifest");
  };
  return (
    <div className="space-y-6">
      <SectionTitle hint="Paths to icon files on your site. MetaCraft writes the link tags; it does not create the files.">Icons</SectionTitle>
      <TextField id="f-ico" label="Favicon (.ico or .png)" value={meta.iconIco} onChange={(v) => set("iconIco", v)} placeholder="/favicon.ico" mono hint="The fallback every browser understands. 32 × 32 is enough." />
      <TextField id="f-svg" label="SVG icon" value={meta.iconSvg} onChange={(v) => set("iconSvg", v)} placeholder="/icon.svg" mono hint="Sharp at any size, and can adapt to dark mode." />
      <TextField id="f-apple" label="Apple touch icon" value={meta.iconApple} onChange={(v) => set("iconApple", v)} placeholder="/apple-touch-icon.png" mono hint="180 × 180 PNG, used when the page is added to a home screen." />
      <TextField id="f-manifest" label="Web app manifest" value={meta.manifest} onChange={(v) => set("manifest", v)} placeholder="/site.webmanifest" mono hint="Optional. Lists the larger icons for installed apps." />
      <button type="button" onClick={fillDefaults} className="text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none">
        Fill empty fields with the usual paths
      </button>
    </div>
  );
}

export function FilesTab({
  project,
  setFile,
}: {
  project: Project;
  setFile: <K extends keyof FilesState>(key: K, value: FilesState[K]) => void;
}) {
  const { files, meta } = project;
  const sitemap = sitemapLocation(files, meta);
  const count = sitemapEntries(project).length;
  return (
    <div className="space-y-6">
      <SectionTitle hint="A starting robots.txt for the whole site. It lives at the root of the domain.">robots.txt</SectionTitle>
      <Field id="f-robots-mode" label="Crawlers">
        <Select value={files.robotsMode} onValueChange={(v) => setFile("robotsMode", v as FilesState["robotsMode"])}>
          <SelectTrigger id="f-robots-mode" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="allow">Allow everything, except the paths below</SelectItem>
            <SelectItem value="block">Block the whole site</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      {files.robotsMode === "allow" ? (
        <AreaField id="f-disallow" label="Disallowed paths" value={files.disallow} onChange={(v) => setFile("disallow", v)} placeholder={"/admin/\n/cart/"} rows={3} mono hint="One path per line." />
      ) : null}
      <ToggleRow
        id="f-sitemap-line"
        label="Add the Sitemap line"
        hint={sitemap ? <>Points to <bdi translate="no" dir="ltr" className="font-mono break-all">{sitemap}</bdi></> : "Needs a canonical URL or a sitemap address."}
        checked={files.includeSitemapLine}
        onChange={(v) => setFile("includeSitemapLine", v)}
      />
      <TextField id="f-sitemap-url" label="Sitemap address" value={files.sitemapUrl} onChange={(v) => setFile("sitemapUrl", v)} placeholder="/sitemap.xml" mono hint="Leave empty for /sitemap.xml on the canonical URL's domain." />

      <SectionTitle hint="A minimal sitemap. Add the other pages of the site, one per line.">sitemap.xml</SectionTitle>
      <AreaField
        id="f-sitemap-urls"
        label="Pages"
        value={files.sitemapUrls}
        onChange={(v) => setFile("sitemapUrls", v)}
        placeholder={"/\n/about/\n/blog/"}
        rows={4}
        mono
        maxLength={20000}
        aside={plural(count, "{count} URL", "{count} URLs")}
        hint="Paths or full URLs. Paths are joined to the canonical URL's domain. Empty means just this page."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="f-changefreq">Change frequency</Label>
          <Select value={files.changefreq || UNSET} onValueChange={(v) => setFile("changefreq", (v === UNSET ? "" : v) as FilesState["changefreq"])}>
            <SelectTrigger id="f-changefreq" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={UNSET}>Leave out</SelectItem>
              <SelectItem value="daily">daily</SelectItem>
              <SelectItem value="weekly">weekly</SelectItem>
              <SelectItem value="monthly">monthly</SelectItem>
              <SelectItem value="yearly">yearly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <ToggleRow id="f-lastmod" label="Add lastmod" hint="Stamps every URL with today's date." checked={files.lastmod} onChange={(v) => setFile("lastmod", v)} />
    </div>
  );
}

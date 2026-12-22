"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Direction } from "radix-ui";
import { useSearchParams } from "next/navigation";
import { ChevronDown, CircleAlert, CircleCheck, CircleX, FilePlus2, FolderOpen, Lightbulb, Moon, ScanSearch, Sparkles, Sun } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { t } from "@/i18n";
import { useLocale } from "@/use-locale";
import { exampleProject, localizedProject, presets } from "@/lib/meta/presets";
import { deleteProject, loadDraft, loadProjects, saveDraft, saveProject, type SavedProject } from "@/lib/meta/storage";
import { effective } from "@/lib/meta/tags";
import { emptyProject, structuredCloneSafe, type FilesState, type MetaKey, type MetaState, type Project, type SchemaState } from "@/lib/meta/types";
import { breadcrumbPath, displayHost, isAbsoluteUrl } from "@/lib/meta/url";
import { validate, type Issue, type IssueLevel } from "@/lib/meta/validate";
import { cn } from "@/lib/utils";
import { FilesTab, IconsTab, PageTab, SearchTab, SocialTab } from "./form-tabs";
import { ImageTab, type LocalImage } from "./image-tab";
import { ImportDialog } from "./import-dialog";
import { OgMaker } from "./og-maker";
import { OutputPanel } from "./output-panel";
import { Previews, type PreviewModel, type Tone } from "./previews";
import { ProjectsDialog } from "./projects-dialog";
import { SchemaTab } from "./schema-tab";

type FormTab = Issue["tab"];

const formTabs: { id: FormTab; label: string }[] = [
  { id: "page", label: "Page" },
  { id: "search", label: "Robots" },
  { id: "social", label: "Social" },
  { id: "image", label: "Image" },
  { id: "icons", label: "Icons" },
  { id: "schema", label: "Schema" },
  { id: "files", label: "Files" },
];

const levelMeta: Record<IssueLevel, { icon: typeof CircleX; color: string; word: string }> = {
  error: { icon: CircleX, color: "text-destructive", word: "Problem" },
  warn: { icon: CircleAlert, color: "text-warn", word: "Warning" },
  tip: { icon: Lightbulb, color: "text-muted-foreground", word: "Tip" },
};

const noopSubscribe = () => () => {};

function Skeleton() {
  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6" aria-busy="true">
      <div className="h-9 w-72 animate-pulse rounded-lg bg-muted" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
        <div className="h-[640px] animate-pulse rounded-2xl bg-muted/60" />
        <div className="h-[640px] animate-pulse rounded-2xl bg-muted/60" />
      </div>
    </div>
  );
}

/** The generator is rendered on the client only: its state comes from localStorage and the URL. */
export function Workspace() {
  const lang = useLocale();
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!ready) return <Skeleton />;
  return (
    <Suspense fallback={<Skeleton />}>
      <Direction.Provider dir={lang === "ar" || lang === "ur" ? "rtl" : "ltr"}>
        <WorkspaceInner />
      </Direction.Provider>
    </Suspense>
  );
}

function WorkspaceInner() {
  const params = useSearchParams();
  const lang = useLocale();
  const [draft, setProject] = useState<Project>(() => {
    const wanted = presets.find((p) => p.id === params.get("preset"));
    if (wanted) return exampleProject(wanted.build());
    if (params.get("blank") === "1") return exampleProject(emptyProject());
    return loadDraft() ?? exampleProject(presets.find((p) => p.id === "landing")!.build());
  });
  // A preset or blank link replaces the saved draft as soon as the page opens: keep the draft so it can be put back.
  const [overwritten] = useState<Project | null>(() => (presets.some((p) => p.id === params.get("preset")) || params.get("blank") === "1" ? loadDraft() : null));
  const [formTab, setFormTab] = useState<FormTab>("page");
  const [rightTab, setRightTab] = useState("previews");
  const [tone, setTone] = useState<Tone>("light");
  const [image, setImage] = useState<LocalImage | null>(null);
  const [showRemote, setShowRemote] = useState(false);
  const [makerOpen, setMakerOpen] = useState(false);
  // Bumped when the whole project is replaced, so the image maker starts from the new project's text.
  const [makerRun, setMakerRun] = useState(0);
  const [importOpen, setImportOpen] = useState(() => params.get("import") === "1");
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [saved, setSaved] = useState<SavedProject[]>(() => loadProjects());
  // Today's date here, not in UTC: in the evening west of Greenwich the UTC date is already tomorrow.
  const [today] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const imageUrl = useRef<string | null>(null);

  const project = useMemo(() => localizedProject(draft, lang), [draft, lang]);
  const { meta, schema } = project;

  useEffect(() => {
    const timer = window.setTimeout(() => saveDraft(draft), 300);
    return () => window.clearTimeout(timer);
  }, [draft]);

  useEffect(
    () => () => {
      if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    },
    [],
  );

  // A preset or import link is a one-time instruction: drop it from the address so a reload
  // restores the saved draft instead of replacing it with the preset again.
  useEffect(() => {
    const url = new URL(window.location.href);
    for (const key of ["preset", "blank", "import"]) url.searchParams.delete(key);
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
  }, []);

  useEffect(() => {
    if (!overwritten) return;
    toast("This replaced the draft you were working on.", { duration: 15000, action: { label: "Restore draft", onClick: () => setProject(overwritten) } });
  }, [overwritten]);

  const setMeta = useCallback(<K extends MetaKey>(key: K, value: MetaState[K]) => {
    setProject((p) => ({ ...p, exampleFields: p.exampleFields?.filter((field) => field !== key), meta: { ...p.meta, [key]: value } }));
  }, []);
  const setFile = useCallback(<K extends keyof FilesState>(key: K, value: FilesState[K]) => {
    setProject((p) => ({ ...p, files: { ...p.files, [key]: value } }));
  }, []);
  const updateSchema = useCallback((updater: (s: SchemaState) => SchemaState) => {
    setProject((p) => ({ ...p, schema: updater(p.schema) }));
  }, []);

  /** Swaps the whole form and offers a way back, since that throws away what was there. */
  const replaceProject = (next: Project, message: string) => {
    const previous = draft;
    // Loading a picture from its address is agreed to per project, not once for everything opened later.
    setShowRemote(false);
    setMakerRun((n) => n + 1);
    setProject(structuredCloneSafe(next));
    toast.success(message, { action: { label: "Undo", onClick: () => setProject(previous) } });
  };

  const clearImage = () => {
    if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    imageUrl.current = null;
    setImage(null);
  };

  const adoptImage = (blob: Blob, name: string, adoptSize: boolean) => {
    if (!blob.type.startsWith("image/")) {
      toast.error("That file is not an image.");
      return;
    }
    if (blob.size > 40 * 1024 * 1024) {
      toast.error("That image is over 40 MB. Social images should be a few hundred kilobytes.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const probe = new Image();
    probe.onload = () => {
      if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
      imageUrl.current = url;
      setImage({ url, width: probe.naturalWidth, height: probe.naturalHeight, bytes: blob.size, name, type: blob.type });
      if (adoptSize) {
        setProject((p) => ({ ...p, meta: { ...p.meta, ogImageWidth: String(probe.naturalWidth), ogImageHeight: String(probe.naturalHeight) } }));
      }
    };
    probe.onerror = () => {
      URL.revokeObjectURL(url);
      toast.error("The image could not be read. Try a PNG or JPEG.");
    };
    probe.src = url;
  };

  const e = effective(meta);
  const model = useMemo<PreviewModel>(() => {
    const remote = showRemote && isAbsoluteUrl(e.image) ? e.image : null;
    return {
      title: e.title,
      description: e.description,
      socialTitle: e.ogTitle,
      socialDescription: e.ogDescription,
      url: e.url,
      host: displayHost(e.url),
      crumbs: breadcrumbPath(e.url),
      siteName: meta.siteName.trim(),
      image: image?.url ?? remote,
      imageAlt: e.imageAlt,
      themeColor: meta.themeColor.trim(),
      largeCard: meta.twitterCard === "summary_large_image",
      noindex: !meta.robotsIndex,
    };
  }, [e.title, e.description, e.ogTitle, e.ogDescription, e.url, e.image, e.imageAlt, meta.siteName, meta.themeColor, meta.twitterCard, meta.robotsIndex, image, showRemote]);

  const issues = useMemo(() => validate(project, image), [project, image]);
  const counts = useMemo(() => {
    const byTab = new Map<FormTab, IssueLevel>();
    let errors = 0;
    let warnings = 0;
    for (const issue of issues) {
      if (issue.level === "error") errors += 1;
      if (issue.level === "warn") warnings += 1;
      const current = byTab.get(issue.tab);
      if (issue.level === "error" || (issue.level === "warn" && current !== "error")) byTab.set(issue.tab, issue.level);
    }
    return { byTab, errors, warnings };
  }, [issues]);

  const suggestedName = meta.siteName.trim() || (isAbsoluteUrl(meta.canonical) ? displayHost(meta.canonical) : "") || t("Untitled project");

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Meta tag generator</h1>
          <p className="mt-1 text-sm text-muted-foreground">Fill in the form, watch the previews, copy the code. Your work is kept in this browser only.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Sparkles /> Presets <ChevronDown className="opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel>Start from an example</DropdownMenuLabel>
              {presets.map((p) => (
                <DropdownMenuItem key={p.id} onSelect={() => replaceProject(exampleProject(p.build()), `Loaded the ${p.name.toLowerCase()} preset.`)} className="flex-col items-start gap-0">
                  <span className="font-medium" translate="no">{t(p.name)}</span>
                  <span className="text-xs text-muted-foreground">{p.blurb}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" onClick={() => replaceProject(exampleProject(emptyProject()), "Started a blank form.")}>
            <FilePlus2 /> New
          </Button>
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <ScanSearch /> Import HTML
          </Button>
          <Button variant="outline" onClick={() => setProjectsOpen(true)}>
            <FolderOpen /> Projects
            {saved.length > 0 ? <span className="tabular rounded-full bg-muted px-1.5 text-xs text-muted-foreground">{saved.length}</span> : null}
          </Button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
        <section aria-label="Page details" className="min-w-0 rounded-2xl border bg-card">
          <Tabs value={formTab} onValueChange={(v) => setFormTab(v as FormTab)} className="min-w-0 gap-0">
            <div className="overflow-x-auto overflow-y-hidden border-b px-2 pt-2 pb-[5px] [scrollbar-width:none]">
              <TabsList variant="line" aria-label="Form sections" className="h-9 min-w-full justify-start">
                {formTabs.map((t) => {
                  const level = counts.byTab.get(t.id);
                  return (
                    <TabsTrigger key={t.id} value={t.id} className="flex-none px-2">
                      {t.label}
                      {level ? (
                        <span className={cn("size-1.5 rounded-full", level === "error" ? "bg-destructive" : "bg-warn")}>
                          <span className="sr-only">{level === "error" ? " has problems" : " has warnings"}</span>
                        </span>
                      ) : null}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </div>
            <div className="p-4 sm:p-5">
              <TabsContent value="page">
                <PageTab meta={meta} set={setMeta} />
              </TabsContent>
              <TabsContent value="search">
                <SearchTab meta={meta} set={setMeta} />
              </TabsContent>
              <TabsContent value="social">
                <SocialTab meta={meta} set={setMeta} />
              </TabsContent>
              <TabsContent value="image">
                <ImageTab
                  meta={meta}
                  set={setMeta}
                  image={image}
                  onFile={(file) => adoptImage(file, file.name, false)}
                  onRemove={clearImage}
                  showRemote={showRemote}
                  onShowRemote={setShowRemote}
                  onOpenMaker={() => setMakerOpen(true)}
                />
              </TabsContent>
              <TabsContent value="icons">
                <IconsTab meta={meta} set={setMeta} />
              </TabsContent>
              <TabsContent value="schema">
                <SchemaTab schema={schema} meta={meta} update={updateSchema} />
              </TabsContent>
              <TabsContent value="files">
                <FilesTab project={project} setFile={setFile} />
              </TabsContent>
            </div>
          </Tabs>
        </section>

        <section aria-label="Previews and output" className="min-w-0 rounded-2xl border bg-card p-4 sm:p-5 lg:sticky lg:top-[4.5rem] lg:max-h-[calc(100dvh-5.5rem)] lg:overflow-y-auto">
          <Tabs value={rightTab} onValueChange={setRightTab} className="gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <TabsList aria-label="Result views" className="max-w-full justify-start overflow-x-auto">
                <TabsTrigger value="previews" className="flex-none px-3">
                  Previews
                </TabsTrigger>
                <TabsTrigger value="output" className="flex-none px-3">
                  Code
                </TabsTrigger>
                <TabsTrigger value="checks" className="flex-none px-3">
                  Checks
                  <span
                    className={cn(
                      "tabular rounded-full px-1.5 text-xs",
                      counts.errors ? "bg-destructive/15 text-destructive" : counts.warnings ? "bg-warn/15 text-warn" : "bg-ok/15 text-ok",
                    )}
                  >
                    {counts.errors + counts.warnings}
                  </span>
                </TabsTrigger>
              </TabsList>
              {rightTab === "previews" ? (
                <div role="group" aria-label="Preview colour scheme" className="flex rounded-lg border p-0.5">
                  {(["light", "dark"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={tone === t}
                      onClick={() => setTone(t)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                        tone === t ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {t === "light" ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
                      {t === "light" ? "Light" : "Dark"}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <TabsContent value="previews" className="space-y-3">
              <Previews model={model} tone={tone} />
              <p translate="no" className="text-xs leading-relaxed text-muted-foreground">
                {model.image
                  ? t("These previews are examples. Each app uses its own fonts and may cut off text at a different point.")
                  : t("These previews are examples. Each app uses its own fonts and may cut off text at a different point. Add an image on the Image tab to see it here.")}
              </p>
            </TabsContent>

            <TabsContent value="output">
              <OutputPanel project={project} today={today} />
            </TabsContent>

            <TabsContent value="checks">
              {issues.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center">
                  <CircleCheck className="size-7 text-ok" aria-hidden="true" />
                  <div className="font-medium">Nothing missing, nothing in conflict.</div>
                </div>
              ) : (
                <ul className="divide-y rounded-xl border" aria-label="Checks">
                  {issues.map((issue, index) => {
                    const m = levelMeta[issue.level];
                    return (
                      <li key={index} className="flex items-start gap-3 px-3.5 py-2.5" data-level={issue.level}>
                        <m.icon className={cn("mt-0.5 size-4 shrink-0", m.color)} aria-hidden="true" />
                        <p className="min-w-0 flex-1 text-sm">
                          <span className="sr-only">{m.word}: </span>
                          <span translate="no">{issue.message}</span>
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          className="shrink-0 text-muted-foreground"
                          onClick={() => setFormTab(issue.tab)}
                          aria-label={`Open the ${formTabs.find((t) => t.id === issue.tab)?.label} tab`}
                        >
                          {formTabs.find((t) => t.id === issue.tab)?.label}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </TabsContent>
          </Tabs>
        </section>
      </div>

      <OgMaker
        key={makerRun}
        open={makerOpen}
        onOpenChange={setMakerOpen}
        defaults={{
          title: e.ogTitle,
          subtitle: e.ogDescription.length > 110 ? "" : e.ogDescription,
          label: meta.siteName.trim() || (isAbsoluteUrl(e.url) ? displayHost(e.url) : ""),
        }}
        onUse={(blob) => {
          adoptImage(blob, "og-image.png", true);
          toast.success("The image is now in the previews. Download it and upload it to your site to use it.");
        }}
      />
      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onApply={(next, score) => {
          clearImage();
          replaceProject(next, t("Imported the tags (audit score {score}).", { score }));
          setFormTab("page");
          setRightTab("checks");
        }}
      />
      <ProjectsDialog
        open={projectsOpen}
        onOpenChange={setProjectsOpen}
        projects={saved}
        suggestedName={suggestedName}
        onSave={(name) => {
          const next = saveProject(name, draft, Date.now());
          if (next) {
            setSaved(next);
            toast.success(t('Saved "{name}" in this browser.', { name }));
          } else {
            toast.error("Could not save. The list holds 50 projects at most (delete one first), or the browser's storage is full or switched off.");
          }
        }}
        onLoad={(p) => {
          clearImage();
          replaceProject(p.data, t('Opened "{name}".', { name: p.name }));
          setProjectsOpen(false);
        }}
        onDelete={(p) => {
          setSaved(deleteProject(p.id));
          toast.success(t('Deleted "{name}".', { name: p.name }));
        }}
      />
    </div>
  );
}

"use client";
import { ArrowDownToLine, Braces, ClipboardCopy, Ellipsis, Eye, FileInput, FilePlus2, FolderOpen, GitCompare, ListChecks, PencilLine, Redo2, Undo2 } from "lucide-react";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { plural, t } from "@/i18n";
import { copy, fromClassic, SendMenu, save, toast, useClassicWork, useCommands, useDraft, useHistory, useIntake } from "@/kit";
import { type DeskState, emptyDesk, readDesk } from "@/components/essay/essay";
import { flawedHead } from "@/lib/essay/sample";
import { readHead } from "@/lib/head/read";
import { audit, fixAll, type Issue, type Section } from "@/lib/meta/audit";
import { classicPage } from "@/lib/meta/classic";
import { withMeta } from "@/lib/meta/edit";
import { fromHead, hasTags } from "@/lib/meta/import";
import { type OutputId, outputOf, outputs, renderPage } from "@/lib/meta/outputs";
import { leftovers } from "@/lib/meta/leftovers";
import { buildPreset, exampleProject, localizedProject, presets } from "@/lib/meta/presets";
import { coerceProject, type Project, type SchemaKind } from "@/lib/meta/types";
import { type ReaderId, readingOf, remarks } from "@/lib/readers/model";
import { buildJsonLd } from "@/lib/schema/build";
import { keepEarlier } from "@/state/earlier";
import { take } from "@/state/handover";
import { kept } from "@/state/keys";
import { openPicture, useFileUrl } from "@/state/picture";
import { blankWork, coerceWork, firstWork, type Work, workOf } from "@/state/work";
import { useLocale } from "@/use-locale";
import { dataKinds } from "./fields-list";
import { DataForm, FilesForm, IconsForm, LanguagesForm, PageForm, PictureForm, RobotsForm, sections, SocialForm } from "./form";
import { MakerWindow } from "./maker-window";
import { type Device, OneReader, ReadersPane, type Tone } from "./readers-pane";
import { ChecksPane, CodePane, ComparePane } from "./side";
import { Tabs } from "./tabs";
import { ImportWindow, LinksWindow, NewWindow, ProjectsWindow } from "./windows";

type Side = "code" | "checks" | "compare";
type View = "page" | "readers" | "side";
type Open = "new" | "import" | "projects" | "maker" | "links" | null;
type Remote = { address: string; width: number; height: number };

const formatKey = "metacraft-format";
const dayOf = (date: Date): string => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

const widths = { medium: "(min-width: 860px)", wide: "(min-width: 1240px)" };
const watchWidth = (tell: () => void) => {
  const queries = Object.values(widths).map((query) => matchMedia(query));
  for (const query of queries) query.addEventListener("change", tell);
  return () => {
    for (const query of queries) query.removeEventListener("change", tell);
  };
};
const widthNow = (): "small" | "medium" | "wide" => (matchMedia(widths.wide).matches ? "wide" : matchMedia(widths.medium).matches ? "medium" : "small");

const loadedText = (before: string | undefined, notes: number): string =>
  !before ? t("Your earlier page is open again.") : notes ? plural(notes, "Loaded the tags. {count} remark is under “Compare”.", "Loaded the tags. {count} remarks are under “Compare”.") : t("Loaded the tags. “Compare” shows what changes.");

/** Which reader stays in sight on a phone while a section is being filled in. */
const besides: Partial<Record<Section, ReaderId>> = { page: "search", robots: "search", icons: "tab", data: "search" };
/** The field and the section a part of a drawing comes from. */
function sourceOf(part: string, reader: ReaderId, { meta }: Project): [Section, string] {
  const social = reader === "chat" || reader === "feed";
  if (part === "picture") return ["picture", reader === "voice" ? "ogImageAlt" : "ogImage"];
  if (part === "address") return ["page", "canonical"];
  if (part === "description") return social && meta.ogDescription ? ["social", "ogDescription"] : ["page", "description"];
  return social && meta.ogTitle ? ["social", "ogTitle"] : ["page", "title"];
}

export function Workspace() {
  const lang = useLocale();
  const doc = useHistory<Work>(firstWork);
  const work = doc.value;
  // The untouched example is not work, so it neither fills the storage nor hides a draft.
  const [opened, setOpened] = useState(false);
  const started = opened || doc.canUndo || doc.canRedo;
  const draft = useDraft<Work>(kept.page, started ? work : null, (stored) => {
    doc.reset(coerceWork(stored));
    setOpened(true);
  });

  const [section, setSection] = useState<Section>("page");
  /** The type of structured data that is unfolded. Until somebody chooses, it is the first that is on. */
  const [kind, setKind] = useState<SchemaKind | null | undefined>();
  const [view, setView] = useState<View>("page");
  const [side, setSide] = useState<Side>("code");
  const [format, setFormat] = useState<OutputId>("html");
  const [chosenDevice, setDevice] = useState<Device | null>(null);
  const [tone, setTone] = useState<Tone | null>(null);
  const [open, setOpen] = useState<Open>(null);
  const [desk, setDesk] = useState<DeskState>(emptyDesk);
  const [remote, setRemote] = useState<Remote | null>(null);
  const [jump, setJump] = useState<{ field: string; count: number } | null>(null);
  const [today] = useState(() => dayOf(new Date()));
  /** Set once everything is open that the address or another page asked for. "same" is the page of the classic design as it came. */
  const [begun, setBegun] = useState<"same" | "own" | null>(null);
  const width = useSyncExternalStore(watchWidth, widthNow, () => "wide" as const);
  // A result for a computer is too small to read on a phone, so there the drawing for phones comes first.
  const device = chosenDevice ?? (width === "small" ? "phone" : "computer");

  const project = useMemo(() => localizedProject(work.project, lang), [work.project, lang]);
  const reading = useMemo(() => readingOf(project, lang), [project, lang]);
  const url = useFileUrl(work.picture?.file ?? null);
  const loaded = !work.picture && remote?.address === project.meta.ogImage.trim() ? remote : null;
  const shown = { url: url ?? loaded?.address ?? null, address: project.meta.ogImage, alt: project.meta.ogImageAlt };
  // The code and the checks may follow a moment later while somebody types.
  const source = useDeferredValue(work.project);
  const later = useMemo(() => localizedProject(source, lang), [source, lang]);
  const left = useMemo(() => leftovers(source), [source]);
  const { picture } = work;
  const facts = useMemo(() => ({ today, left, picture: picture ? { width: picture.width, height: picture.height, bytes: picture.file.size } : loaded ? { width: loaded.width, height: loaded.height } : null }), [today, left, picture, loaded]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the sentences are in the language of the visitor
  const issues = useMemo(() => audit(later, facts), [later, facts, lang]);
  const output = outputOf(format);
  const code = useMemo(() => output.render(later, today), [output, later, today]);
  const head = useMemo(() => (work.before ? renderPage(later) : ""), [work.before, later]);
  const wrong = issues.filter(({ level }) => level === "error").length;

  const change = (next: (now: Project) => Project, label?: string) => doc.set((now) => ({ ...now, project: next(now.project) }), label);

  /** Another page takes the place of this one. The old one can be brought back at once, or later from the list of projects. */
  const replace = async (next: Work, text: string, was: Work | null = started ? work : null): Promise<void> => {
    // First the old page is safe, then the new one takes its place. So neither is lost when the window is closed right now.
    if (was) await keepEarlier(was, Date.now());
    doc.set(next);
    setOpened(true);
    setOpen(null);
    setKind(undefined);
    toast.success(text, { id: "replaced", description: was ? t("This replaced the draft you were working on.") : undefined, action: { label: "Undo", onClick: doc.undo } });
  };
  const openPreset = async (id: string, was?: Work | null): Promise<void> => {
    const example = buildPreset(id);
    const name = presets.find((one) => one.id === id)?.name;
    if (example && name) await replace(workOf(example), t("Opened the example “{name}”.", { name: t(name) }), was);
  };
  const openBlank = async (was?: Work | null): Promise<void> => {
    await replace(blankWork(), t("Started a blank form."), was);
    setSection("page");
    setView("page");
    setJump((now) => ({ field: "title", count: (now?.count ?? 0) + 1 }));
  };
  const importHead = (html: string) => {
    const found = readHead(html);
    if (!hasTags(found)) {
      toast.error(t("There are no tags in this text yet. It should have a <title> or a <meta>."));
      return;
    }
    const { project: next, notes } = fromHead(found);
    void replace(workOf(html === flawedHead ? exampleProject(next) : next, { before: html }), loadedText(html, notes.length));
    if (notes.length) setSide("compare");
  };
  const addPicture = async (file: File) => {
    try {
      const next = await openPicture(file);
      doc.set((now) => ({
        ...now,
        picture: next,
        // The words of the example describe another picture.
        project: withMeta(now.project, { ogImageWidth: String(next.width), ogImageHeight: String(next.height), ...(now.project.exampleFields?.includes("ogImageAlt") ? { ogImageAlt: "" } : {}) }),
      }));
      toast.success(t("The picture is in the previews, and its size is in the tags."), { id: "picture", action: { label: "Undo", onClick: doc.undo } });
    } catch (error) {
      toast.error((error as Error).message);
    }
  };
  const loadRemote = (on: boolean) => {
    if (!on) return setRemote(null);
    const address = project.meta.ogImage.trim();
    const image = new Image();
    image.referrerPolicy = "no-referrer";
    image.src = address;
    image.decode().then(
      () => setRemote({ address, width: image.naturalWidth, height: image.naturalHeight }),
      () => toast.error(t("The picture could not be loaded from this address."), { description: t("It may not exist, or its server does not let other sites show it.") }),
    );
  };

  // Files that arrive while the stored draft is still being read wait for it.
  const early = useRef<File[]>([]);
  const receive = (file: File) => {
    if (!draft.ready) early.current.push(file);
    else if (!file.type.startsWith("image/")) readDesk(file).then(({ text }) => (open === "import" ? setDesk({ text, writing: false }) : importHead(text)), () => toast.error(t("The file could not be read.")));
    else if (open === "maker") doc.set((now) => ({ ...now, logo: file }));
    else void addPicture(file);
  };
  const intake = useIntake({
    accept: ".png,.jpg,.jpeg,.webp,.gif,.avif,.svg,image/*,.html,.htm,.xhtml,text/html",
    dropText: open === "maker" ? t("Drop your logo") : open === "import" ? t("Drop the HTML file of a page") : t("Drop a picture, or the HTML file of a page"),
    onFiles: ([file]) => receive(file),
  });
  const pickPicture = useRef<HTMLInputElement>(null);
  const pickHtml = useRef<HTMLInputElement>(null);

  // Once the draft is there: a page from the home page, or an example from a link.
  const begin = useRef<() => void>(() => undefined);
  useEffect(() => {
    begin.current = () => {
      const address = new URL(location.href);
      const [preset, blank, load] = ["preset", "blank", "import"].map((name) => address.searchParams.get(name));
      if (preset !== null || blank !== null || load !== null) {
        for (const name of ["preset", "blank", "import"]) address.searchParams.delete(name);
        history.replaceState(history.state, "", address);
      }
      const chosen = localStorage.getItem(formatKey);
      if (outputs.some(({ id }) => id === chosen)) setFormat(chosen as OutputId);
      const before = draft.savedAt === null ? null : work;
      void take().then(async (found) => {
        if (found) {
          const next = workOf(found.project, { picture: found.picture, before: found.before ?? "" });
          const notes = found.before ? fromHead(readHead(found.before)).notes.length : 0;
          if (before || found.before) await replace(next, loadedText(found.before, notes), before);
          else {
            doc.reset(next);
            setOpened(true);
          }
          if (notes) setSide("compare");
        } else if (preset) await openPreset(preset, before);
        else if (blank !== null) await openBlank(before);
        else if (load !== null) setOpen("import");
        for (const file of early.current.splice(0)) receive(file);
        const same = before && !before.picture && !fromClassic("page", [JSON.stringify(before.project)], String).news.length;
        setBegun(same && !found && !preset && blank === null ? "same" : "own");
      });
    };
  });
  useEffect(() => {
    if (draft.ready) begin.current();
  }, [draft.ready]);
  // With nothing of its own open, this design goes on with the page of the classic one. Otherwise it offers that page.
  useClassicWork("page", {
    ready: begun !== null,
    empty: !started || begun === "same",
    read: () => {
      const page = classicPage();
      return page && JSON.stringify(page);
    },
    open: (text) => {
      const next = workOf(coerceProject(JSON.parse(text)));
      if (started) return void replace(next, t("The page from the classic design is open."));
      doc.reset(next);
      setOpened(true);
    },
  });

  const go = (to: Section, field: string) => {
    setSection(to);
    if (field.startsWith("schema.")) setKind(field.split(".")[1] as SchemaKind);
    setView("page");
    setJump((now) => ({ field, count: (now?.count ?? 0) + 1 }));
  };
  useEffect(() => {
    if (!jump) return;
    const box = document.querySelector<HTMLElement>(`.pane-form [data-field="${CSS.escape(jump.field)}"]`);
    const target = box?.querySelector<HTMLElement>("textarea, input, select") ?? box?.querySelector<HTMLElement>("button");
    target?.focus({ preventScroll: true });
    const pane = document.querySelector<HTMLElement>(".pane-form");
    if (!pane) return;
    // On wide screens the column scrolls and the page around it stays where it is.
    if (box && getComputedStyle(pane).overflowY === "auto") {
      const field = box.getBoundingClientRect();
      const room = pane.getBoundingClientRect();
      pane.scrollBy(0, field.top + field.height / 2 - room.top - room.height / 2);
    } else (box ?? pane).scrollIntoView({ block: "center" });
  }, [jump]);

  const fix = (issue: Issue) => {
    const { fix: way } = issue;
    if (way) change(way.apply);
  };
  const fixEverything = () => {
    const { project: next, count } = fixAll(work.project, facts, (one) => localizedProject(one, lang));
    change(() => next);
    toast.success(plural(count, "Fixed {count} thing.", "Fixed {count} things."), { id: "fixed", action: { label: "Undo", onClick: doc.undo } });
  };
  // What is shown may be a moment behind while somebody types. What is taken is the page as it stands now.
  const codeNow = () => output.render(project, today);
  const copyCode = () => {
    const left = leftovers(work.project);
    const wrong = audit(project, { ...facts, left }).filter(({ level }) => level === "error").length;
    void copy(codeNow(), wrong ? plural(wrong, "Copied, with {count} mistake. It is under “Checks”.", "Copied, with {count} mistakes. They are under “Checks”.") : left.length ? t("Copied {name}. Some of it is still from the example, see “Checks”.", { name: output.name }) : t("Copied {name}.", { name: output.name }));
  };
  const download = () => save(new Blob([codeNow()], { type: `${output.type};charset=utf-8` }), output.file);
  const choose = (id: View | Side) => {
    if (id === "page" || id === "readers" || id === "side") return setView(id);
    setSide(id);
    setView("side");
  };
  const chooseFormat = (id: OutputId) => {
    setFormat(id);
    setSide("code");
    try {
      localStorage.setItem(formatKey, id);
    } catch {
      // The choice then only lasts as long as the page.
    }
  };
  const empty = !code.trim();

  const file = "Page";
  useCommands([
    { id: "undo", title: "Undo", group: file, keys: "mod+z", run: doc.undo, when: doc.canUndo },
    { id: "redo", title: "Redo", group: file, keys: ["mod+shift+z", "mod+y"], run: doc.redo, when: doc.canRedo },
    { id: "copy", title: "Copy the code", group: file, keys: "mod+enter", run: copyCode, when: !open && !empty },
    { id: "download", title: "Download the code", group: file, keys: "mod+s", run: download, when: !open && !empty },
    { id: "import", title: "Import HTML", group: file, keys: "mod+o", run: () => setOpen("import"), when: !open },
    { id: "projects", title: "Projects", group: file, keys: "mod+shift+s", run: () => setOpen("projects"), when: !open, also: "save open" },
    { id: "new", title: "New blank form", group: file, run: () => openBlank(), when: !open },
    ...presets.map(({ id, name }) => ({ id: `preset-${id}`, title: t("Example: {name}", { name: t(name) }), group: file, run: () => openPreset(id), when: !open })),
    { id: "picture", title: "Choose a picture", group: "Picture", run: () => pickPicture.current?.click(), when: !open },
    { id: "maker", title: "Make a picture", group: "Picture", run: () => setOpen("maker"), when: !open },
    { id: "fix-all", title: "Fix what can be fixed", group: "Checks", run: fixEverything, when: !open && issues.some((issue) => issue.fix) },
    { id: "device", title: device === "phone" ? "Show the result on a computer" : "Show the result on a phone", group: "View", keys: "p", run: () => setDevice(device === "phone" ? "computer" : "phone"), when: !open },
    ...(["code", "checks", "compare"] as const).map((id) => ({ id: `side-${id}`, title: { code: "Code", checks: "Checks", compare: "Compare" }[id], group: "View", run: () => choose(id), when: !open })),
    ...sections.map(({ id, name }, index) => ({ id: `section-${id}`, title: name, group: "Sections", keys: String(index + 1), run: () => (setSection(id), setView("page")), when: !open })),
  ]);

  const form = { source: work.project, project, issues, left, onChange: change, onFix: fix };
  const beside = besides[section];
  const words = beside ? remarks(reading) : null;
  const current: "page" | "readers" | Side = width === "wide" || view === "side" ? side : view === "page" && width === "medium" ? "readers" : view;
  // On a phone the views follow each other in the same window. Each one opens at its top, and later where it was left.
  const sheet = useRef<HTMLElement>(null);
  const places = useRef<{ at: string; of: Record<string, number> }>({ at: "", of: {} });
  useLayoutEffect(() => {
    if (width !== "small" || !sheet.current) return;
    const { at, of } = places.current;
    if (at && at !== current) scrollTo(0, of[current] ?? Math.min(scrollY, sheet.current.offsetTop));
    places.current.at = current;
    const note = () => {
      of[current] = scrollY;
    };
    addEventListener("scroll", note, { passive: true });
    return () => removeEventListener("scroll", note);
  }, [current, width]);
  const saved = draft.refused ? "Not saved" : draft.pending ? "Saving…" : draft.savedAt !== null && started ? "Saved" : started ? "" : "This is an example";

  return (
    <main id="content" ref={sheet} className="work" data-view={view} data-side={side}>
      <h1 className="hidden-text">Generator</h1>
      {intake.field}
      <input
        ref={pickPicture}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const [chosen] = event.currentTarget.files ?? [];
          if (chosen) void addPicture(chosen);
          event.currentTarget.value = "";
        }}
      />
      <input
        ref={pickHtml}
        type="file"
        accept=".html,.htm,.xhtml,.txt,text/html,text/plain"
        hidden
        onChange={(event) => {
          const [chosen] = event.currentTarget.files ?? [];
          if (chosen) readDesk(chosen).then(setDesk, () => toast.error(t("The file could not be read.")));
          event.currentTarget.value = "";
        }}
      />

      <div className="bar">
        <button type="button" className="icon-btn" data-again="" disabled={!doc.canUndo} onClick={doc.undo} aria-label="Undo" title="Undo">
          <Undo2 size={21} aria-hidden="true" />
        </button>
        <button type="button" className="icon-btn" data-again="" disabled={!doc.canRedo} onClick={doc.redo} aria-label="Redo" title="Redo">
          <Redo2 size={21} aria-hidden="true" />
        </button>
        <button type="button" className="icon-btn bar-more" popoverTarget="bar-menu" aria-label="New, import and projects" title="New, import and projects">
          <Ellipsis size={22} aria-hidden="true" />
        </button>
        <div id="bar-menu" popover="auto" className="bar-menu" onClick={(event) => event.currentTarget.matches(":popover-open") && event.currentTarget.hidePopover()}>
          <button type="button" className="bar-btn" onClick={() => setOpen("new")}>
            <FilePlus2 size={18} aria-hidden="true" />
            New page
          </button>
          <button type="button" className="bar-btn" onClick={() => setOpen("import")}>
            <FileInput size={18} aria-hidden="true" />
            Import HTML
          </button>
          <button type="button" className="bar-btn" onClick={() => setOpen("projects")}>
            <FolderOpen size={18} aria-hidden="true" />
            Projects
          </button>
        </div>
        <p className="saved" title={draft.refused ? t("This browser does not allow storing anything, so the page is gone when you close the tab.") : undefined} data-refused={draft.refused || undefined}>
          {work.name ? (
            <b dir="auto" data-user-content="" translate="no">
              {work.name}
            </b>
          ) : null}
          {saved ? <span>{saved}</span> : null}
        </p>
        <div className="bar-out">
          <label className="hidden-text" htmlFor="format">
            Code for
          </label>
          <select id="format" value={format} translate="no" onChange={(event) => chooseFormat(event.target.value as OutputId)}>
            {outputs.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <button type="button" className="icon-btn bar-download" disabled={empty} onClick={download} aria-label={t("Download {name}", { name: output.file })} title={t("Download {name}", { name: output.file })}>
            <ArrowDownToLine size={21} aria-hidden="true" />
          </button>
          <button type="button" className="btn main" disabled={empty} title={empty ? t("There is no code to copy yet.") : undefined} onClick={copyCode}>
            <ClipboardCopy size={18} aria-hidden="true" />
            Copy
          </button>
        </div>
      </div>

      <section className="pane pane-form" aria-label={t("The page")}>
        <Tabs label={t("Sections")} className="sections" value={section} controls="section" onChange={setSection} tabs={sections.map(({ id, name }) => ({ id, name, ...countOf(issues, id) }))} />
        {beside && words ? (
          <div className="peek" data-tone={tone ?? undefined}>
            <OneReader id={beside} reading={reading} picture={shown} colour={project.meta.themeColor} device="phone" remark={beside === "search" ? words.phone : words[beside]} />
          </div>
        ) : null}
        <div id="section" role="tabpanel" aria-label={sections.find(({ id }) => id === section)?.name} className="section" data-section={section}>
          {section === "page" ? <PageForm {...form} /> : null}
          {section === "social" ? <SocialForm {...form} /> : null}
          {section === "picture" ? (
            <PictureForm {...form} picture={picture} url={shown.url} loaded={Boolean(loaded)} onPick={() => pickPicture.current?.click()} onRemove={() => doc.set((now) => ({ ...now, picture: null }))} onMake={() => setOpen("maker")} onLoad={loadRemote} />
          ) : null}
          {section === "robots" ? <RobotsForm {...form} /> : null}
          {section === "icons" ? <IconsForm {...form} /> : null}
          {section === "languages" ? <LanguagesForm {...form} onCheck={() => setOpen("links")} /> : null}
          {section === "data" ? <DataForm {...form} open={kind === undefined ? (dataKinds.find(({ id }) => project.schema[id].on)?.id ?? null) : kind} onOpen={setKind} /> : null}
          {section === "files" ? <FilesForm {...form} /> : null}
        </div>
      </section>

      <ReadersPane project={project} reading={reading} picture={shown} device={device} onDevice={setDevice} tone={tone} onTone={setTone} onPart={(part, reader) => go(...sourceOf(part, reader, work.project))} />

      <Tabs
        label={t("View")}
        className="work-tabs"
        value={current}
        controls="side"
        onChange={choose}
        tabs={[
          { id: "page", name: "Page", Icon: PencilLine },
          { id: "readers", name: "Readers", Icon: Eye },
          { id: "code", name: "Code", Icon: Braces },
          { id: "checks", name: "Checks", Icon: ListChecks, count: issues.length, tone: wrong ? "error" : "warn" },
          { id: "compare", name: "Compare", Icon: GitCompare },
        ]}
      />
      <section id="side" role="tabpanel" aria-label={{ code: "Code", checks: "Checks", compare: "Compare" }[side]} className="pane pane-side">
        {side === "code" ? (
          <>
            <CodePane output={output} code={code} project={later} />
            {format === "jsonld" && !empty ? <SendMenu like={{ name: "structured-data.json", type: "application/json" }} make={() => [new File([JSON.stringify(buildJsonLd(project).map(({ data }) => data), null, 2)], "structured-data.json", { type: "application/json" })]} className="act" /> : null}
          </>
        ) : null}
        {side === "checks" ? <ChecksPane issues={issues} onGo={(issue) => go(issue.section, issue.field)} onFix={fix} onFixAll={fixEverything} /> : null}
        {side === "compare" ? <ComparePane before={work.before} after={head} onImport={() => setOpen("import")} onForget={() => doc.set((now) => ({ ...now, before: "" }))} /> : null}
      </section>

      {open === "new" ? <NewWindow onBlank={() => openBlank()} onPreset={(id) => openPreset(id)} onClose={() => setOpen(null)} /> : null}
      {open === "import" ? <ImportWindow desk={desk} onDesk={setDesk} onPick={() => pickHtml.current?.click()} onLoad={importHead} onClose={() => setOpen(null)} /> : null}
      {open === "projects" ? (
        <ProjectsWindow
          work={work}
          onOpen={(next, name) => replace(next, name ? t("Opened “{name}”.", { name }) : t("Your earlier page is open again."))}
          onNamed={(name) => doc.amend((now) => ({ ...now, name }))}
          onClose={() => setOpen(null)}
        />
      ) : null}
      {open === "maker" ? (
        <MakerWindow
          project={project}
          design={work.design}
          logo={work.logo}
          onDesign={(patch, label) => doc.set((now) => ({ ...now, design: { ...now.design, ...patch } }), `design-${label}`)}
          onLogo={(logo) => doc.set((now) => ({ ...now, logo }))}
          onUse={(made) => {
            setOpen(null);
            void addPicture(made);
          }}
          onClose={() => setOpen(null)}
        />
      ) : null}
      {open === "links" ? <LinksWindow project={project} onClose={() => setOpen(null)} /> : null}
    </main>
  );
}

function countOf(issues: readonly Issue[], section: Section): { count?: number; tone?: "error" | "warn" } {
  const own = issues.filter((issue) => issue.section === section && issue.level !== "tip");
  return own.length ? { count: own.length, tone: own.some(({ level }) => level === "error") ? "error" : "warn" } : {};
}

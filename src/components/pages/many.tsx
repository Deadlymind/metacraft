"use client";
import { ArrowDownToLine, ClipboardPaste, FileSpreadsheet, Pencil, Plus, Redo2, Search, Trash2, Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { locale, plural, t } from "@/i18n";
import { fileName, find, save, SendMenu, toast, useCommands, useDraft, useHistory, useIntake } from "@/kit";
import { Choose } from "@/components/form/controls";
import { Field, Grow } from "@/components/form/fields";
import { Window } from "@/components/tool/window";
import { textOf } from "@/lib/files/csv";
import { zip } from "@/lib/files/zip";
import { type OutputId, outputs } from "@/lib/meta/outputs";
import { checkPages, type Column, columns, mostPages, pageFiles, pagesCount, pagesCsv, pagesJson, type PageRow, projectOf, readSheet, rowsFrom, type Sheet } from "@/lib/pages/table";
import { hand } from "@/state/handover";
import { kept } from "@/state/keys";
import { baseOf, coerceList, firstList, leftOf, type PageList, siteFor, withoutLeft } from "@/state/pages";
import { useLocale } from "@/use-locale";
import { Ledger, type LedgerLine } from "./ledger";

type Format = Exclude<OutputId, "jsonld" | "robots" | "sitemap"> | "json" | "csv";
const perPage = outputs.filter(({ id, site }) => !site && id !== "jsonld") as { id: Format; name: string }[];
/** So many stand on the page at once. The rest follows on request, or a phone would stutter. */
const batch = 60;

export function ManyPages() {
  const lang = useLocale();
  const router = useRouter();
  const doc = useHistory<PageList>(firstList);
  const list = doc.value;
  const [opened, setOpened] = useState(false);
  const started = opened || doc.canUndo || doc.canRedo;
  const draft = useDraft<PageList>(kept.pages, started ? list : null, (stored) => {
    doc.reset(coerceList(stored));
    setOpened(true);
  });
  const [pasting, setPasting] = useState<{ text: string } | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [added, setAdded] = useState(0);
  const [only, setOnly] = useState<"all" | "remarks">("all");
  const [query, setQuery] = useState("");
  const [most, setMost] = useState(batch);
  const [format, setFormat] = useState<Format>("html");
  const later = useDeferredValue(list);
  const base = useMemo(() => baseOf(later.site), [later.site]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the sentences are in the language of the visitor
  const reports = useMemo(() => checkPages(later.rows, base), [later.rows, base, lang]);
  const lines = useMemo((): LedgerLine[] => later.rows.map((row, index) => ({ row, report: reports[index], number: index + 1 })), [later.rows, reports]);
  const wrong = lines.filter(({ report }) => report.findings.length).length;
  // The page that is being edited stays in sight, even when its last mistake is gone.
  const chosen = useMemo(() => find(only === "all" ? lines : lines.filter(({ row, report }) => report.findings.length || row.id === editing), query, ({ row }) => [row.title, row.url, row.description]), [lines, only, query, editing]);

  const intake = useIntake({
    accept: ".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain",
    dropText: t("Drop a table as CSV"),
    onFiles: ([file]) => {
      file.arrayBuffer().then((bytes) => setPasting({ text: textOf(bytes) }), () => toast.error(t("The file could not be read.")));
    },
  });

  const setRows = (rows: PageRow[], label?: string) => doc.set((now) => ({ ...now, rows }), label);
  const edit = (id: number, patch: Partial<PageRow>) => setRows(list.rows.map((row) => (row.id === id ? { ...row, ...patch } : row)), `${id}-${Object.keys(patch)[0]}`);
  const remove = (row: PageRow) => {
    setRows(list.rows.filter(({ id }) => id !== row.id));
    toast.success(t("Removed “{name}”.", { name: row.title || row.url || t("Untitled") }), { action: { label: "Undo", onClick: doc.undo } });
  };
  const add = () => {
    // A page that is still empty at the top is the one that was just added.
    const [first] = list.rows;
    const empty = first && columns.every(({ id }) => !first[id].trim());
    if (!empty) doc.set((now) => ({ ...now, rows: [{ id: now.next, title: "", description: "", url: "", image: "", alt: "" }, ...now.rows], next: now.next + 1 }));
    setQuery("");
    setOnly("all");
    setEditing(empty ? first.id : list.next);
    setAdded((count) => count + 1);
  };
  const takeOver = (sheet: Sheet, how: "replace" | "add") => {
    const found = rowsFrom(sheet, how === "add" ? list.next : 1);
    const rows = how === "add" ? [...list.rows, ...found.rows] : found.rows;
    const kept = rows.slice(0, mostPages);
    doc.set((now) => ({ rows: kept, next: found.next, site: how === "replace" ? siteFor(now.site, found.rows, lang) : now.site }));
    setPasting(null);
    setEditing(null);
    setMost(batch);
    toast.success(t("Loaded {pages}.", { pages: pagesCount(found.rows.length) }), {
      description: rows.length > kept.length ? t("Only the first {count} were kept.", { count: mostPages }) : undefined,
      action: { label: "Undo", onClick: doc.undo },
    });
  };
  const nameOf = (ending: string) => fileName(list.site.name.trim() || "pages", ending);
  const download = () => {
    const own = baseOf(list.site);
    const now = new Date();
    if (format === "json") return save(new Blob([pagesJson(list.rows, own)], { type: "application/json" }), nameOf("json"), { next: ["jsonlens"] });
    if (format === "csv") return save(new Blob([pagesCsv(list.rows)], { type: "text/csv;charset=utf-8" }), nameOf("csv"), { next: ["cleansheet"] });
    const encoder = new TextEncoder();
    const files = pageFiles(list.rows, own, format, now.toISOString().slice(0, 10)).map(({ name, text }) => ({ name, bytes: encoder.encode(text) }));
    save(zip(files, now), nameOf("zip"));
  };
  const none = !list.rows.length;
  const left = started ? leftOf(list) : [];
  useCommands([
    { id: "undo", title: "Undo", group: "Pages", keys: "mod+z", run: doc.undo, when: doc.canUndo },
    { id: "redo", title: "Redo", group: "Pages", keys: ["mod+shift+z", "mod+y"], run: doc.redo, when: doc.canRedo },
    { id: "download", title: "Download", group: "Pages", keys: "mod+s", run: download, when: !none && !pasting },
    { id: "open", title: "Open a CSV file", group: "Pages", keys: "mod+o", run: intake.pick, when: !pasting },
    { id: "paste", title: "Paste a table", group: "Pages", run: () => setPasting({ text: "" }), when: !pasting },
    { id: "add", title: "Add a page", group: "Pages", run: add, when: !pasting },
  ]);

  const saved = draft.refused ? "Not saved" : draft.pending ? "Saving…" : draft.savedAt !== null && started ? "Saved" : started ? "" : "This is an example";
  return (
    <main id="content" className="many">
      {intake.field}
      <div className="many-top">
        <h1>Many pages</h1>
        <p>{started ? "Every title and description is measured and compared with all the others." : "An example with the usual mistakes. Paste your own list from a spreadsheet, or open a CSV file."}</p>
      </div>
      <div className="bar">
        <button type="button" className="icon-btn" data-again="" disabled={!doc.canUndo} onClick={doc.undo} aria-label="Undo" title="Undo">
          <Undo2 size={21} aria-hidden="true" />
        </button>
        <button type="button" className="icon-btn" data-again="" disabled={!doc.canRedo} onClick={doc.redo} aria-label="Redo" title="Redo">
          <Redo2 size={21} aria-hidden="true" />
        </button>
        <button type="button" className="bar-btn" onClick={() => setPasting({ text: "" })}>
          <ClipboardPaste size={18} aria-hidden="true" />
          <span>Paste a table</span>
        </button>
        <button type="button" className="bar-btn" onClick={intake.pick}>
          <FileSpreadsheet size={18} aria-hidden="true" />
          <span>Open a CSV file</span>
        </button>
        <button type="button" className="bar-btn" onClick={add} disabled={list.rows.length >= mostPages}>
          <Plus size={18} aria-hidden="true" />
          <span>Add a page</span>
        </button>
        <p className="saved" data-refused={draft.refused || undefined}>
          {saved ? <span>{saved}</span> : null}
        </p>
        <div className="bar-out">
          <label className="hidden-text" htmlFor="many-format">
            What to download
          </label>
          <select id="many-format" value={format} onChange={(event) => setFormat(event.target.value as Format)}>
            {perPage.map(({ id, name }) => (
              <option key={id} value={id} translate="no">
                {`${name} (ZIP)`}
              </option>
            ))}
            <option value="json" translate="no">
              JSON
            </option>
            <option value="csv">The table (CSV)</option>
          </select>
          <button type="button" className="btn main" disabled={none} title={none ? t("There is no page in the list yet.") : undefined} onClick={download}>
            <ArrowDownToLine size={18} aria-hidden="true" />
            Download
          </button>
        </div>
      </div>

      <div className="many-set section">
        <SiteField name="Address of the site" value={list.site.address} address placeholder="https://" onChange={(address) => doc.set((now) => ({ ...now, site: { ...now.site, address } }), "address")} />
        <SiteField name="Site name" value={list.site.name} onChange={(name) => doc.set((now) => ({ ...now, site: { ...now.site, name } }), "name")} />
        <SiteField name="Language" value={list.site.lang} address onChange={(next) => doc.set((now) => ({ ...now, site: { ...now.site, lang: next } }), "lang")} />
        {left.length ? (
          <p className="many-left">
            {t("Still from the example: {values}.", { values: new Intl.ListFormat(locale(), { type: "conjunction" }).format(left.map((value) => `“${value}”`)) })}{" "}
            <button type="button" className="act" onClick={() => doc.set(withoutLeft)}>
              {left.length > 1 ? "Empty these fields" : "Empty this field"}
            </button>
          </p>
        ) : null}
      </div>

      {none ? (
        <div className="many-none">
          <p>No pages yet. Paste a list from a spreadsheet: one line for each page, with its title, description and address.</p>
          <button type="button" className="btn main" onClick={() => setPasting({ text: "" })}>
            Paste a table
          </button>
        </div>
      ) : (
        <>
          <div className="many-find">
            <p role="status" translate="no">
              <b>{pagesCount(list.rows.length)}</b> <span>{wrong ? plural(wrong, "{count} needs a look.", "{count} need a look.") : t("Nothing to correct.")}</span>
            </p>
            <Choose label={t("Show")} value={only} options={[["all", "All pages"], ["remarks", "With remarks"]]} onChange={(next) => (setOnly(next), setMost(batch))} />
            <span className="many-search">
              <Search size={18} aria-hidden="true" />
              <input type="search" data-search-field="" aria-label={t("Search the pages")} placeholder={t("Search the pages")} value={query} onChange={(event) => (setQuery(event.target.value), setMost(batch))} />
            </span>
            <SendMenu like={{ name: "pages.csv", type: "text/csv" }} make={() => [new File([pagesCsv(list.rows)], nameOf("csv"), { type: "text/csv" })]} className="act" />
          </div>
          {chosen.length ? (
            <Ledger
              lines={chosen.slice(0, most)}
              edit={({ row }) => (row.id === editing ? <RowForm key={row.id} added={added} row={list.rows.find(({ id }) => id === row.id) ?? row} onEdit={(patch) => edit(row.id, patch)} /> : null)}
              actions={({ row, number }) => (
                <span className="ledger-acts">
                  <button type="button" className="act" aria-expanded={row.id === editing} onClick={() => setEditing(row.id === editing ? null : row.id)}>
                    <Pencil size={16} aria-hidden="true" />
                    {row.id === editing ? "Done" : "Edit"}
                  </button>
                  <button
                    type="button"
                    className="act"
                    onClick={() => {
                      hand({ project: projectOf(list.rows.find(({ id }) => id === row.id) ?? row, baseOf(list.site)), picture: null });
                      router.push("/generator/");
                    }}
                  >
                    Open in the generator
                  </button>
                  <button type="button" className="icon-btn" onClick={() => remove(row)} aria-label={t("Remove page {number}", { number })} title={t("Remove")}>
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                </span>
              )}
            />
          ) : (
            <p className="many-none">{query.trim() ? "No page has these words." : "Nothing to correct. Every page has its own title and description, and they fit."}</p>
          )}
          {chosen.length > most ? (
            <button type="button" className="btn many-more" onClick={() => setMost(most + batch * 4)}>
              {plural(chosen.length - most, "Show {count} more", "Show {count} more")}
            </button>
          ) : null}
        </>
      )}
      {pasting ? <TableWindow start={pasting.text} fresh={!started || none} onPick={intake.pick} onTake={takeOver} onClose={() => setPasting(null)} /> : null}
    </main>
  );
}

function SiteField({ name, value, address, placeholder, onChange }: { name: string; value: string; address?: boolean; placeholder?: string; onChange: (value: string) => void }) {
  return <Field name={name}>{(ids) => <input {...ids} type="text" dir={address ? "ltr" : "auto"} spellCheck={false} autoComplete="off" data-user-content="" value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />}</Field>;
}

const strands: Record<Column, "title" | "text" | "address" | "picture"> = { title: "title", description: "text", url: "address", image: "picture", alt: "picture" };

function RowForm({ row, added, onEdit }: { row: PageRow; added: number; onEdit: (patch: Partial<PageRow>) => void }) {
  const box = useRef<HTMLDivElement>(null);
  // Once more when "Add a page" is pressed again while the empty page is open.
  useEffect(() => {
    box.current?.querySelector<HTMLElement>("textarea")?.focus();
  }, [added]);
  return (
    <div className="ledger-form section" ref={box}>
      {columns.map(({ id, name }) => (
        <Field key={id} name={name} strand={strands[id]}>
          {(ids) => <Grow {...ids} single dir={id === "url" || id === "image" ? "ltr" : "auto"} data-user-content="" value={row[id]} onChange={(value) => onEdit({ [id]: value })} />}
        </Field>
      ))}
    </div>
  );
}

/** Paste a table, say which column is what, and see the first pages before anything changes. */
function TableWindow({ start, fresh, onPick, onTake, onClose }: { start: string; fresh: boolean; onPick: () => void; onTake: (sheet: Sheet, how: "replace" | "add") => void; onClose: () => void }) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const [changed, setChanged] = useState<Partial<Record<Column, number>>>({});
  const source = text ?? start;
  const later = useDeferredValue(source);
  const found = useMemo(() => readSheet(later), [later]);
  const sheet: Sheet = { ...found, map: { ...found.map, ...changed } };
  const { rows } = later.trim() ? rowsFrom(sheet) : { rows: [] };
  const useful = rows.length > 0 && (sheet.map.title >= 0 || sheet.map.description >= 0);
  return (
    <Window title="Paste a table" onClose={onClose} wide>
      <label className="window-label" htmlFor={id}>
        Copy the cells in your spreadsheet and paste them here, with or without their headings
      </label>
      <textarea
        id={id}
        data-first=""
        className="desk-text low"
        dir="auto"
        spellCheck={false}
        autoComplete="off"
        value={source}
        onChange={(event) => {
          setText(event.target.value);
          setChanged({});
        }}
        placeholder={"Title\tDescription\tAddress"}
      />
      <button type="button" className="act" onClick={onPick}>
        <FileSpreadsheet size={17} aria-hidden="true" />
        Open a CSV file
      </button>
      {later.trim() ? (
        <>
          <div className="column-map">
            {columns.map(({ id: column, name }) => (
              <Field key={column} name={name} strand={strands[column]}>
                {(ids) => (
                  <select {...ids} value={sheet.map[column]} onChange={(event) => setChanged((now) => ({ ...now, [column]: Number(event.target.value) }))}>
                    <option value={-1}>Not in the table</option>
                    {sheet.head.map((head, index) => (
                      <option key={index} value={index} data-user-content="">
                        {head}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            ))}
          </div>
          <ul className="column-look" translate="no">
            {rows.slice(0, 3).map((row) => (
              <li key={row.id} data-user-content="">
                <span className="ledger-url" dir="ltr">
                  {row.url || "…"}
                </span>
                <b dir="auto">{row.title || "…"}</b>
                <span dir="auto">{row.description}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <div className="row window-acts">
        <button type="button" className="btn main" disabled={!useful} onClick={() => onTake(sheet, "replace")}>
          {!useful ? "Load the pages" : fresh ? plural(rows.length, "Load {count} page", "Load {count} pages") : plural(rows.length, "Replace the list with {count} page", "Replace the list with {count} pages")}
        </button>
        {fresh ? null : (
          <button type="button" className="btn" disabled={!useful} onClick={() => onTake(sheet, "add")}>
            Add to the list
          </button>
        )}
        {later.trim() && !useful ? <p>Say which column holds the title.</p> : null}
      </div>
    </Window>
  );
}

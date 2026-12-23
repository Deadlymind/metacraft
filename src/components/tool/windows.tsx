"use client";
import { ClipboardCopy, FilePlus2, Trash2 } from "lucide-react";
import { type FormEvent, useEffect, useId, useMemo, useState } from "react";
import { locale, plural, t } from "@/i18n";
import { copy, toast } from "@/kit";
import { drawingFor, Shown } from "@/components/readers/pictures";
import { EssayDesk, type DeskState } from "@/components/essay/essay";
import { escapeAttr } from "@/lib/meta/escape";
import { checkReturn, languageLinks } from "@/lib/meta/languages";
import { buildPreset, presets } from "@/lib/meta/presets";
import type { SavedProject } from "@/lib/meta/shelf";
import type { Project } from "@/lib/meta/types";
import { type Earlier, loadEarlier } from "@/state/earlier";
import { deleteWork, loadProjects, openWork, saveWork } from "@/state/projects";
import type { Work } from "@/state/work";
import { Window } from "./window";

/** An empty form, or one of the examples. */
export function NewWindow({ onBlank, onPreset, onClose }: { onBlank: () => void; onPreset: (id: string) => void; onClose: () => void }) {
  return (
    <Window title="New page" onClose={onClose} wide>
      <button type="button" className="btn main" onClick={onBlank}>
        <FilePlus2 size={18} aria-hidden="true" />
        New blank form
      </button>
      <p className="window-lead">Or start from an example that is like your page.</p>
      <ul className="examples">
        {presets.map(({ id, name, blurb }) => (
          <li key={id}>
            <button type="button" onClick={() => onPreset(id)} data-preset={id}>
              <Example id={id} />
              <b>{name}</b>
              <span>{blurb}</span>
            </button>
          </li>
        ))}
      </ul>
    </Window>
  );
}

function Example({ id }: { id: string }) {
  const address = useMemo(() => buildPreset(id)?.meta.ogImage ?? "", [id]);
  return <span className="example-picture">{drawingFor(address) ? <Shown url={null} address={address} alt="" className="shot" /> : null}</span>;
}

export function ImportWindow({ desk, onDesk, onPick, onLoad, onClose }: { desk: DeskState; onDesk: (next: DeskState) => void; onPick: () => void; onLoad: (html: string) => void; onClose: () => void }) {
  return (
    <Window title="Import HTML" onClose={onClose} wide>
      <EssayDesk state={desk} onState={onDesk} onPick={onPick} onLoad={onLoad} />
    </Window>
  );
}

const day = (time: number): string => (time ? new Intl.DateTimeFormat(locale(), { dateStyle: "medium", timeStyle: "short" }).format(time) : "");
const titleOf = (project: Project): string => project.meta.title.trim();

/** Save under a name, open, delete. Nothing here is lost with one press. */
export function ProjectsWindow({ work, onOpen, onNamed, onClose }: { work: Work; onOpen: (work: Work, name: string) => void; onNamed: (name: string) => void; onClose: () => void }) {
  const id = useId();
  const [name, setName] = useState(work.name || titleOf(work.project).slice(0, 80));
  const [filter, setFilter] = useState("");
  /** Null until it has been read. */
  const [list, setList] = useState<SavedProject[] | null>(null);
  const [earlier, setEarlier] = useState<Earlier[]>([]);
  useEffect(() => {
    let active = true;
    loadProjects().then((found) => active && setList(found));
    loadEarlier().then((found) => active && setEarlier(found));
    return () => {
      active = false;
    };
  }, []);
  const full = () => toast.error(t("The storage of this browser is full or switched off, so nothing was saved."));
  const store = (event: FormEvent) => {
    event.preventDefault();
    const own = name.trim() || t("Untitled project");
    saveWork(own, work, Date.now()).then(({ list: saved, replaced, undo }) => {
      setList(saved);
      onNamed(own);
      const action = { label: "Undo", onClick: () => void undo().then(setList, full) };
      if (replaced) toast.success(t("Saved in place of the older “{name}”.", { name: own }), { action });
      // Nothing was lost by this one, so the next may take its place.
      else toast.success(t("Saved “{name}” in this browser.", { name: own }), { id: "project-saved", action });
    }, full);
  };
  const known = list?.some((one) => one.name.toLowerCase() === name.trim().toLowerCase());
  const shown = list && filter.trim() ? list.filter((one) => one.name.toLowerCase().includes(filter.trim().toLowerCase())) : list;
  return (
    <Window title="Projects" onClose={onClose}>
      <form className="save-form" onSubmit={store}>
        <label htmlFor={id}>Save the current form as</label>
        <span>
          <input id={id} data-first="" type="text" dir="auto" maxLength={80} value={name} data-user-content="" placeholder={t("Project name")} onChange={(event) => setName(event.target.value)} />
          <button type="submit" className="btn main" data-once="">
            {known ? "Replace" : "Save"}
          </button>
        </span>
        {known ? <p>There is a project with this name. Saving replaces it.</p> : null}
      </form>
      {list && list.length > 7 ? (
        <span className="project-search">
          <label htmlFor={`${id}-search`}>Find a project</label>
          <input id={`${id}-search`} type="search" dir="auto" value={filter} onChange={(event) => setFilter(event.target.value)} />
        </span>
      ) : null}
      {shown?.length ? (
        <ul className="projects">
          {shown.map((project) => (
            <li key={project.id}>
              <button type="button" className="project-open" onClick={() => void openWork(project).then((opened) => onOpen(opened, project.name))}>
                <b dir="auto" data-user-content="" translate="no">
                  {project.name}
                </b>
                <span translate="no">{day(project.savedAt)}</span>
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={t("Delete {name}", { name: project.name })}
                title={t("Delete")}
                onClick={() =>
                  void deleteWork(project).then(({ list: left, undo }) => {
                    setList(left);
                    toast.success(t("Deleted “{name}”.", { name: project.name }), { action: { label: "Undo", onClick: () => void undo().then(setList, full) } });
                  }, full)
                }
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="window-lead">{!list ? "Reading the list…" : list.length ? "No project has this in its name." : "Nothing saved yet."}</p>
      )}
      {earlier.length ? (
        <>
          <h3>Replaced lately</h3>
          <p>Pages that made room for another one without being saved.</p>
          <ul className="projects">
            {earlier.map(({ at, work: old }) => (
              <li key={at}>
                <button type="button" className="project-open" onClick={() => onOpen(old, titleOf(old.project))}>
                  <b dir="auto" data-user-content="" translate="no">
                    {titleOf(old.project) || t("Untitled")}
                  </b>
                  <span translate="no">{day(at)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <p className="window-foot">Projects stay in this browser until the data of this site is cleared. Those that you save in the classic design turn up here too.</p>
    </Window>
  );
}

/** The links every version has to carry, and a look at whether another version really does. */
export function LinksWindow({ project, onClose }: { project: Project; onClose: () => void }) {
  const id = useId();
  const [html, setHtml] = useState("");
  const links = useMemo(() => languageLinks(project), [project]);
  const block = links.map(({ lang, url }) => `<link rel="alternate" hreflang="${escapeAttr(lang)}" href="${escapeAttr(url)}">`).join("\n");
  const found = useMemo(() => (html.trim() ? checkReturn(project, html) : null), [project, html]);
  const others = links.filter(({ self }) => !self).length;
  const good = found && !found.none && found.version && !found.missing.length && !found.other.length;
  if (!others)
    return (
      <Window title="Do they link back?" onClose={onClose}>
        <p>Write at least one other language and its address into the form first. The links for all versions then stand here, and you can check whether another version carries them.</p>
      </Window>
    );
  return (
    <Window title="Do they link back?" onClose={onClose}>
      <p>Google only counts these links when every version carries all of them. The block is the same for each version.</p>
      <pre className="code small" dir="ltr" tabIndex={0} aria-label={t("Code")}>
        <code>{block}</code>
      </pre>
      <button type="button" className="act" onClick={() => void copy(block, t("Copied the links for all versions."))}>
        <ClipboardCopy size={17} aria-hidden="true" />
        Copy the links
      </button>
      <label className="window-label" htmlFor={id}>
        Paste the head of another version
      </label>
      <textarea id={id} data-first="" className="desk-text low" dir="ltr" spellCheck={false} autoComplete="off" value={html} onChange={(event) => setHtml(event.target.value)} placeholder={'<html lang="de">\n<head>…'} />
      {found ? (
        <ul className="answers" role="status" translate="no" data-good={good || undefined}>
          {found.version ? <li>{t("This is the version for {lang}.", { lang: found.version.lang })}</li> : <li>{found.address ? t("Its address {address} is not in your list.", { address: found.address }) : t("It names neither an address nor a language from your list.")}</li>}
          {found.none ? <li>{t("It has no links to other languages, so Google ignores yours to it as well.")}</li> : null}
          {found.none ? null : found.missing.map(({ lang, url }) => <li key={lang}>{t("It does not link to {lang}: {address}", { lang, address: url })}</li>)}
          {found.other.map(({ lang, url, wanted }) => (
            <li key={`o${lang}`}>{t("For {lang} it points to {address} and not to {wanted}.", { lang, address: url, wanted })}</li>
          ))}
          {good ? <li>{plural(others, "It links back. {count} other version is in the set.", "It links back. {count} other versions are in the set.")}</li> : null}
        </ul>
      ) : null}
    </Window>
  );
}

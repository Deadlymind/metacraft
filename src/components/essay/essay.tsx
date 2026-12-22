"use client";
import { Check, ClipboardPaste, FileUp, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useDeferredValue, useId, useMemo, useRef, useState } from "react";
import { plural, t } from "@/i18n";
import { toast, useIntake } from "@/kit";
import { type Essay, gradeEssay, type Mark } from "@/lib/essay/grade";
import { flawedHead } from "@/lib/essay/sample";
import { sheetOf, toCorrect } from "@/lib/essay/sheet";
import { textOf } from "@/lib/files/csv";
import { readHead } from "@/lib/head/read";
import { fromHead, hasTags } from "@/lib/meta/import";
import { exampleProject } from "@/lib/meta/presets";
import { hand } from "@/state/handover";
import { useLocale } from "@/use-locale";

/** More text than any page has. Beyond it a browser starts to stutter. */
const mostLetters = 5_000_000;

const Remark = ({ mark }: { mark: Mark }) => (
  <li data-tone={mark.tone}>
    {mark.tone === "good" ? <Check size={18} strokeWidth={3} aria-label={t("Good")} role="img" /> : null}
    <span className={mark.tone === "good" ? "hidden-text" : undefined}>{mark.text}</span>
  </li>
);

/** The head on ruled paper with the marks of a teacher. */
export function EssaySheet({ essay }: { essay: Essay }) {
  const rows = useMemo(() => sheetOf(essay), [essay]);
  return (
    <div className="essay" translate="no">
      <ol className="essay-lines">
        {rows.map((row) =>
          "skipped" in row ? (
            <li key={`s${row.line}`} className="essay-skipped">
              <span />
              <span>{row.skipped}</span>
            </li>
          ) : (
            <li key={row.line} data-tone={row.marks.some(({ tone }) => tone !== "good") ? "wrong" : undefined}>
              <span className="essay-number">{row.line}</span>
              <code dir="ltr" data-user-content="">
                {row.pieces.map(({ text, tone, strand }, index) => (
                  <span key={index} data-tone={tone ?? undefined} data-strand={strand ?? undefined}>
                    {text}
                  </span>
                ))}
              </code>
              {row.marks.length ? (
                <ul className="essay-remarks">
                  {row.marks.map((mark) => (
                    <Remark key={mark.id} mark={mark} />
                  ))}
                </ul>
              ) : null}
            </li>
          ),
        )}
        {essay.gaps.map(({ id, tag, text, lost }) => (
          <li key={id} className="essay-gap">
            <span className="essay-number" aria-hidden="true">
              +
            </span>
            <code dir="ltr" data-user-content="">
              {tag}
            </code>
            <ul className="essay-remarks">
              <li data-tone="wrong">
                <span>
                  {text} <span className="essay-lost">{plural(lost, "Costs {count} point.", "Costs {count} points.")}</span>
                </span>
              </li>
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The mark at the end, ringed twice by hand. */
export function Grade({ essay }: { essay: Essay }) {
  const wrong = toCorrect(essay);
  return (
    <div className="grade" data-good={essay.score >= 85 || undefined} role="status" translate="no">
      <span className="grade-ring">
        <svg viewBox="0 0 220 132" aria-hidden="true">
          <path d="M121 13C62 6 12 28 11 67c-1 40 52 55 104 52 55-3 96-25 94-58C207 26 152 9 92 16" />
          <path d="M104 8C48 11 5 40 9 74c5 37 68 50 118 45 48-5 88-30 83-62" />
        </svg>
        <b>{essay.score}</b>
      </span>
      <span>
        <strong>{essay.verdict}</strong>
        <span>{t("{score} of 100 points.", { score: essay.score })} {wrong ? plural(wrong, "{count} thing to correct.", "{count} things to correct.") : null}</span>
      </span>
    </div>
  );
}

/** Paste a head, get it back corrected. */
export function EssayDesk({ files = false, start = "marked" }: { files?: boolean; start?: "marked" | "text" }) {
  useLocale();
  const router = useRouter();
  const id = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(start === "text" ? "" : flawedHead);
  const [writing, setWriting] = useState(start === "text");
  const later = useDeferredValue(text);
  const essay = useMemo(() => gradeEssay(later), [later]);
  const readable = useMemo(() => hasTags(readHead(later)), [later]);
  const intake = useIntake({
    enabled: files,
    accept: ".html,.htm,.xhtml,.txt,text/html,text/plain",
    dropText: t("Drop the HTML file of a page"),
    onFiles: ([file]) => {
      file.arrayBuffer().then(
        (bytes) => {
          setText(textOf(bytes).slice(0, mostLetters));
          setWriting(false);
        },
        () => toast.error(t("The file could not be read.")),
      );
    },
  });
  const load = () => {
    const { project, notes } = fromHead(essay.head);
    hand({ project: later === flawedHead ? exampleProject(project) : project, picture: null, before: later });
    router.push("/generator/");
    if (notes.length) toast.info(t("Taken over, with {count} remarks. They are under “Compare”.", { count: notes.length }));
  };
  const sample = later === flawedHead;
  return (
    <div className="desk">
      {intake.field}
      {writing ? (
        <div className="desk-write">
          <label htmlFor={id}>The head of your page, or the whole page</label>
          <textarea
            ref={area}
            id={id}
            className="desk-text"
            dir="ltr"
            spellCheck={false}
            autoComplete="off"
            value={text}
            maxLength={mostLetters}
            onChange={(event) => setText(event.target.value)}
            placeholder={'<head>\n  <title>…</title>\n  <meta name="description" content="…">\n</head>'}
          />
          <p className="desk-tip">Open the page, show its source with Ctrl+U, select everything and copy it. Nothing in it is run or loaded.</p>
        </div>
      ) : (
        <EssaySheet essay={essay} />
      )}
      <div className="desk-side">
        {writing && !readable ? (
          <p className="desk-empty">{text.trim() ? "There are no tags in this text yet. It should have a <title> or a <meta>." : "The mark appears here while you paste."}</p>
        ) : (
          <Grade essay={essay} />
        )}
        <div className="desk-acts">
          {writing ? (
            <button type="button" className="btn" disabled={!readable} onClick={() => setWriting(false)}>
              <Pencil size={18} aria-hidden="true" />
              Show the marks
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              onClick={() => {
                if (sample) setText("");
                setWriting(true);
                requestAnimationFrame(() => area.current?.focus());
              }}
            >
              <ClipboardPaste size={18} aria-hidden="true" />
              {sample ? "Mark your own page" : "Change the text"}
            </button>
          )}
          {files ? (
            <button type="button" className="act" onClick={intake.pick}>
              <FileUp size={17} aria-hidden="true" />
              Open an HTML file
            </button>
          ) : null}
          <button type="button" className="act" disabled={!readable} onClick={load}>
            Load these tags into the form
          </button>
          {sample || !writing ? null : (
            <button
              type="button"
              className="act"
              onClick={() => {
                const before = text;
                setText(flawedHead);
                setWriting(false);
                if (before.trim()) toast.success(t("The sample is back."), { action: { label: "Undo", onClick: () => (setText(before), setWriting(true)) } });
              }}
            >
              Use a sample with mistakes
            </button>
          )}
        </div>
        <p className="desk-note">The points are ours, weighted by how much each tag matters. No search engine gives marks.</p>
      </div>
    </div>
  );
}

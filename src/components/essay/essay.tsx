"use client";
import { Check, ClipboardPaste, FileUp, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { type Ref, useDeferredValue, useId, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { plural, t } from "@/i18n";
import { toast, useIntake } from "@/kit";
import { type Essay, gradeEssay, type Mark } from "@/lib/essay/grade";
import { flawedHead } from "@/lib/essay/sample";
import { sheetOf, toCorrect } from "@/lib/essay/sheet";
import { textOf } from "@/lib/files/csv";
import { readHead } from "@/lib/head/read";
import { fromHead, hasTags } from "@/lib/meta/import";
import { exampleProject } from "@/lib/meta/presets";
import { calendarDay } from "@/lib/meta/values";
import { hand } from "@/state/handover";
import { useLocale } from "@/use-locale";

/** More text than any page has. Beyond it a browser starts to stutter. */
const mostLetters = 5_000_000;

const Cost = ({ lost }: { lost: number }) => (lost ? <span className="essay-lost">{plural(lost, "Costs {count} point.", "Costs {count} points.")}</span> : null);
const Remark = ({ mark }: { mark: Mark }) => (
  <li data-tone={mark.tone}>
    {mark.tone === "good" ? <Check size={18} strokeWidth={3} aria-label={t("Good")} role="img" /> : null}
    <span className={mark.tone === "good" ? "hidden-text" : undefined}>
      {mark.text} <Cost lost={mark.lost} />
    </span>
  </li>
);

/** The head on ruled paper with the marks of a teacher. */
export function EssaySheet({ essay }: { essay: Essay }) {
  const rows = useMemo(() => sheetOf(essay), [essay]);
  const [open, setOpen] = useState(false);
  const count = rows.length + essay.gaps.length;
  return (
    <div className="essay" translate="no" data-open={open || count < 24 || undefined}>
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
                  {text} <Cost lost={lost} />
                </span>
              </li>
            </ul>
          </li>
        ))}
      </ol>
      <button type="button" className="act essay-more" onClick={() => setOpen(true)}>
        {plural(count, "Show all {count} lines", "Show all {count} lines")}
      </button>
    </div>
  );
}

/** The mark at the end, ringed twice by hand. */
function Grade({ essay, ref }: { essay: Essay; ref: Ref<HTMLDivElement> }) {
  const wrong = toCorrect(essay);
  return (
    <div ref={ref} tabIndex={-1} className="grade" data-good={essay.score >= 85 || undefined} role="status" translate="no">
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

export type DeskState = { text: string; writing: boolean };
export const markedSample: DeskState = { text: flawedHead, writing: false };
export const emptyDesk: DeskState = { text: "", writing: true };
/** Text for the desk out of a file. */
export const readDesk = async (file: File): Promise<DeskState> => ({ text: textOf(await file.arrayBuffer()).slice(0, mostLetters), writing: false });

/** Paste a head, get it back corrected. */
export function EssayDesk({ state, onState, onPick, onLoad }: { state: DeskState; onState: (next: DeskState) => void; onPick?: () => void; onLoad?: (html: string) => void }) {
  useLocale();
  const router = useRouter();
  const id = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const { text, writing } = state;
  const later = useDeferredValue(text);
  const [today] = useState(() => calendarDay(new Date()));
  const essay = useMemo(() => gradeEssay(later, today), [later, today]);
  const readable = useMemo(() => hasTags(readHead(later)), [later]);
  const sample = later === flawedHead;
  const load = () => {
    if (onLoad) return onLoad(text);
    const { project } = fromHead(readHead(text));
    hand({ project: sample ? exampleProject(project) : project, picture: null, before: text });
    router.push("/generator/");
  };
  /** The mark gets the focus, so that it is read out and the next Tab leads on from there. */
  const show = (words: string) => {
    flushSync(() => onState({ text: words, writing: false }));
    mark.current?.focus({ preventScroll: true });
  };
  return (
    <div className="desk">
      {writing ? (
        <div className="desk-write">
          <label htmlFor={id}>The head of your page, or the whole page</label>
          <textarea
            ref={area}
            id={id}
            data-first=""
            className="desk-text"
            dir="ltr"
            spellCheck={false}
            autoComplete="off"
            value={text}
            maxLength={mostLetters}
            onChange={(event) => onState({ text: event.target.value, writing: true })}
            // A whole page comes back corrected at once. A few words that are added stay in the text.
            onPaste={(event) => {
              const { selectionStart, selectionEnd } = event.currentTarget;
              const words = event.clipboardData.getData("text/plain").slice(0, mostLetters);
              if (selectionEnd - selectionStart < text.length || !hasTags(readHead(words))) return;
              event.preventDefault();
              show(words);
            }}
            placeholder={'<head>\n  <title>…</title>\n  <meta name="description" content="…">\n</head>'}
          />
          <p className="desk-tip">Open the page, show its source with Ctrl+U, select everything and copy it. Nothing in it is run or loaded.</p>
        </div>
      ) : null}
      {/* The mark comes before the sheet, which is long. Only beside each other does the eye start with the sheet. */}
      <div className="desk-side">
        {writing && !readable ? (
          <p className="desk-empty">{text.trim() ? "There are no tags in this text yet. It should have a <title> or a <meta>." : "The mark appears here while you paste."}</p>
        ) : (
          <Grade essay={essay} ref={mark} />
        )}
        <div className="desk-acts">
          {writing ? (
            <button type="button" className={onLoad ? "btn" : "btn main"} disabled={!readable} onClick={() => show(text)}>
              <Pencil size={17} aria-hidden="true" />
              Show the marks
            </button>
          ) : null}
          <button type="button" className={onLoad ? "btn main" : "btn"} disabled={!readable} onClick={load}>
            Load these tags into the form
          </button>
          {writing ? null : (
            <button
              type="button"
              className="act"
              onClick={() => {
                // At once, so that not one letter is lost that is typed right after it.
                flushSync(() => onState({ text: sample ? "" : text, writing: true }));
                area.current?.focus();
              }}
            >
              <ClipboardPaste size={17} aria-hidden="true" />
              {sample ? "Mark your own page" : "Change the text"}
            </button>
          )}
          {onPick ? (
            <button type="button" className="act" onClick={onPick}>
              <FileUp size={17} aria-hidden="true" />
              Open an HTML file
            </button>
          ) : null}
          {sample ? null : (
            <button
              type="button"
              className="act"
              onClick={() => {
                const before = state;
                onState(markedSample);
                if (before.text.trim()) toast.success(t("The sample is back."), { action: { label: "Undo", onClick: () => onState(before) } });
              }}
            >
              Use a sample with mistakes
            </button>
          )}
        </div>
        <p className="desk-note">The points are ours, weighted by how much each tag matters. No search engine gives marks.</p>
      </div>
      {writing ? null : <EssaySheet essay={essay} />}
    </div>
  );
}

/** The desk on a page of its own, which also takes files. */
export function CheckDesk() {
  const [state, setState] = useState<DeskState>(markedSample);
  const intake = useIntake({
    accept: ".html,.htm,.xhtml,.txt,text/html,text/plain",
    dropText: t("Drop the HTML file of a page"),
    onFiles: ([file]) => {
      readDesk(file).then(setState, () => toast.error(t("The file could not be read.")));
    },
  });
  return (
    <>
      {intake.field}
      <EssayDesk state={state} onState={setState} onPick={intake.pick} />
    </>
  );
}

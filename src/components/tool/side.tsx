"use client";
import { Check, FileInput, ListChecks } from "lucide-react";
import { useMemo } from "react";
import { plural, t } from "@/i18n";
import { readHead } from "@/lib/head/read";
import { type Issue, type IssueLevel, isSafe } from "@/lib/meta/audit";
import { type Change, compareHeads } from "@/lib/meta/compare";
import { fromHead } from "@/lib/meta/import";
import type { Output } from "@/lib/meta/outputs";
import { codePieces } from "@/lib/meta/strands";
import type { Project } from "@/lib/meta/types";
import { sections } from "./form";

const mostLines = 600;

/** The code as it will be copied. The words of the page keep the colours they have in the form. */
export function CodePane({ output, code, project }: { output: Output; code: string; project: Project }) {
  const { pieces, lines } = useMemo(() => {
    const all = code.trimEnd().split("\n");
    return { lines: all.length, pieces: codePieces(all.slice(0, mostLines).join("\n"), project) };
  }, [code, project]);
  return (
    <div className="code-pane">
      <p>{output.place}</p>
      {code.trim() ? (
        <pre className="code" tabIndex={0} dir="ltr" data-export="" aria-label={t("Code")}>
          <code>
            {pieces.map(({ text, strand }, index) => (
              <span key={index} data-strand={strand ?? undefined}>
                {text}
              </span>
            ))}
          </code>
        </pre>
      ) : (
        <p className="empty">Nothing to write yet. Switch on a type under “Structured data”.</p>
      )}
      {lines > mostLines ? <p translate="no">{t("The first {shown} of {count} lines. Copy and Download take all of them.", { shown: mostLines, count: lines })}</p> : null}
    </div>
  );
}

const levels: readonly { level: IssueLevel; name: string }[] = [
  { level: "error", name: "Wrong or missing" },
  { level: "warn", name: "Better to change" },
  { level: "tip", name: "Could be better" },
];

export function ChecksPane({ issues, onGo, onFix, onFixAll }: { issues: readonly Issue[]; onGo: (issue: Issue) => void; onFix: (issue: Issue) => void; onFixAll: () => void }) {
  const fixable = issues.filter((issue) => issue.fix && isSafe(issue)).length;
  if (!issues.length)
    return (
      <div className="empty all-good">
        <Check size={44} strokeWidth={3} aria-hidden="true" />
        <p>Nothing to correct. The head is complete and says the same everywhere.</p>
      </div>
    );
  return (
    <div className="checks">
      {fixable > 1 ? (
        <button type="button" className="btn" onClick={onFixAll}>
          <ListChecks size={18} aria-hidden="true" />
          {plural(fixable, "Fix {count} of them", "Fix {count} of them")}
        </button>
      ) : null}
      {levels.map(({ level, name }) => {
        const own = issues.filter((issue) => issue.level === level);
        return own.length ? (
          <section key={level} data-level={level}>
            <h2>{name}</h2>
            <ul>
              {own.map((issue) => (
                <li key={issue.id} data-check={issue.id}>
                  <button type="button" className="check-go" onClick={() => onGo(issue)}>
                    <b>{sections.find(({ id }) => id === issue.section)?.name}</b>
                    <span translate="no">{issue.text}</span>
                  </button>
                  {issue.fix ? (
                    <button type="button" className="act" translate="no" onClick={() => onFix(issue)}>
                      {issue.fix.label}
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
    </div>
  );
}

const states: Record<Change["state"], string> = { changed: "Changed", removed: "Gone", added: "New", same: "The same" };

/** The imported head beside the one that would take its place. */
export function ComparePane({ before, after, onImport, onForget }: { before: string; after: string; onImport: () => void; onForget: () => void }) {
  const changes = useMemo(() => (before ? compareHeads(before, after) : []), [before, after]);
  const notes = useMemo(() => (before ? fromHead(readHead(before)).notes : []), [before]);
  if (!before)
    return (
      <div className="empty">
        <p>Import the head a page has now. Then you see here which tags change, which are new and which would be gone.</p>
        <button type="button" className="btn" onClick={onImport}>
          <FileInput size={18} aria-hidden="true" />
          Import HTML
        </button>
      </div>
    );
  const same = changes.filter(({ state }) => state === "same");
  const other = changes.filter(({ state }) => state !== "same");
  return (
    <div className="compare">
      {notes.length ? (
        <details open>
          <summary>{plural(notes.length, "{count} remark about the import", "{count} remarks about the import")}</summary>
          <ul className="compare-notes" translate="no">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </details>
      ) : null}
      {other.length ? null : <p>Both heads say the same.</p>}
      <ul className="changes">
        {other.map(({ name, state, before: old, after: now }, index) => (
          <li key={`${name}${index}`} data-state={state}>
            <span className="change-name">
              <code data-user-content="" translate="no">
                {name}
              </code>
              <span>{states[state]}</span>
            </span>
            {state === "added" ? null : (
              <del dir="auto" data-user-content="" translate="no">
                {old || "…"}
              </del>
            )}
            {state === "removed" ? null : (
              <ins dir="auto" data-user-content="" translate="no">
                {now || "…"}
              </ins>
            )}
          </li>
        ))}
      </ul>
      {same.length ? (
        <details>
          <summary>{plural(same.length, "{count} tag stays the same", "{count} tags stay the same")}</summary>
          <ul className="compare-same" data-user-content="" translate="no">
            {same.map(({ name }, index) => (
              <li key={index}>
                <code>{name}</code>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <div className="row">
        <button type="button" className="act" onClick={onImport}>
          Import another head
        </button>
        <button type="button" className="act" onClick={onForget}>
          Stop comparing
        </button>
      </div>
    </div>
  );
}

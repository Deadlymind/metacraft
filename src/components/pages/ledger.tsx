"use client";
import type { CSSProperties, ReactNode } from "react";
import { t } from "@/i18n";
import { room } from "@/lib/meta/lengths";
import type { PageRow, RowReport } from "@/lib/pages/table";

/** How much of the room a text takes. What sticks out over the line is what gets lost. */
export function Gauge({ width, limit, label }: { width: number; limit: number; label: string }) {
  return (
    <span className="gauge" role="img" aria-label={label} style={{ "--full": Math.min(1.5, width / limit) } as CSSProperties} data-over={width > limit || undefined}>
      <span />
    </span>
  );
}

export type LedgerLine = { row: PageRow; report: RowReport; /** Its place in the whole list, from 1. */ number: number };

/** Pages as lines of a ledger, with their remarks in the margin. `edit` puts a form in the place of a page. */
export function Ledger({ lines, edit, actions }: { lines: readonly LedgerLine[]; edit?: (line: LedgerLine) => ReactNode; actions?: (line: LedgerLine) => ReactNode }) {
  return (
    <ol className="ledger">
      {lines.map((line) => {
        const { row, report, number } = line;
        const { title, description, findings } = report;
        const form = edit?.(line);
        const bars = [<Gauge key="title" width={title} limit={room.title} label={t("Title: {width} of 580 pixels", { width: title })} />, <Gauge key="text" width={description} limit={room.description} label={t("Description: {width} of 920 pixels", { width: description })} />];
        return (
          <li key={row.id} data-page={number} data-tone={findings.some(({ level }) => level === "error") ? "wrong" : findings.length ? "doubt" : "good"}>
            <span className="ledger-number" translate="no">
              {number}
            </span>
            <div className="ledger-page">
              {form ?? (
                <>
                  <span className="ledger-url" data-user-content="" translate="no" dir="ltr">
                    {row.url || "…"}
                  </span>
                  <span className="ledger-title" dir="auto" {...(row.title ? { "data-user-content": "", translate: "no" as const } : { "data-empty": "" })}>
                    {row.title || t("No title")}
                  </span>
                  {bars[0]}
                  <span className="ledger-text" dir="auto" data-user-content="" translate="no">
                    {row.description}
                  </span>
                  {bars[1]}
                </>
              )}
            </div>
            <div className="ledger-side">
              <ul className="ledger-remarks" translate="no">
                {findings.map(({ column, text }) => (
                  <li key={`${column}${text}`}>{text}</li>
                ))}
              </ul>
              {actions?.(line)}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

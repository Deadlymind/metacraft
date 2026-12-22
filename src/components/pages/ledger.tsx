"use client";
import type { CSSProperties, ReactNode } from "react";
import { t } from "@/i18n";
import { room } from "@/lib/meta/lengths";
import type { PageRow, RowReport } from "@/lib/pages/table";

/** How much of the room a text takes. What sticks out over the line is what gets lost. */
export function Bar({ width, limit, label }: { width: number; limit: number; label: string }) {
  return (
    <span className="bar" role="img" aria-label={label} style={{ "--full": Math.min(1.5, width / limit) } as CSSProperties} data-over={width > limit || undefined}>
      <span />
    </span>
  );
}

/** Pages as lines of a ledger, with their remarks in the margin. */
export function Ledger({ rows, reports, actions }: { rows: readonly PageRow[]; reports: readonly RowReport[]; actions?: (row: PageRow, index: number) => ReactNode }) {
  return (
    <ol className="ledger">
      {rows.map((row, index) => {
        const { title, description, findings } = reports[index];
        return (
          <li key={row.id} data-tone={findings.some(({ level }) => level === "error") ? "wrong" : findings.length ? "doubt" : "good"}>
            <span className="ledger-number">{index + 1}</span>
            <div className="ledger-page">
              <span className="ledger-url" data-user-content="" translate="no" dir="ltr">
                {row.url || "…"}
              </span>
              <span className="ledger-title" dir="auto" {...(row.title ? { "data-user-content": "", translate: "no" as const } : {})}>
                {row.title || t("No title")}
              </span>
              <Bar width={title} limit={room.title} label={t("Title: {width} of 580 pixels", { width: title })} />
              <span className="ledger-text" dir="auto" data-user-content="" translate="no">
                {row.description}
              </span>
              <Bar width={description} limit={room.description} label={t("Description: {width} of 920 pixels", { width: description })} />
            </div>
            <ul className="ledger-remarks" translate="no">
              {findings.map(({ column, text }) => (
                <li key={`${column}${text}`}>{text}</li>
              ))}
            </ul>
            {actions?.(row, index)}
          </li>
        );
      })}
    </ol>
  );
}

"use client";
import { useMemo } from "react";
import { buildPreset, sampleId } from "@/lib/meta/presets";
import type { Project } from "@/lib/meta/types";
import { checkPages, readSheet, rowsFrom, samplePages } from "@/lib/pages/table";
import { useLocale } from "@/use-locale";
import { Ledger } from "./ledger";

export function ManyPages() {
  const lang = useLocale();
  const { rows } = useMemo(() => rowsFrom(readSheet(samplePages)), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the sentences are in the language of the visitor
  const reports = useMemo(() => checkPages(rows, buildPreset(sampleId) as Project), [rows, lang]);
  return (
    <main id="content" className="many">
      <h1>Many pages</h1>
      <Ledger rows={rows} reports={reports} />
    </main>
  );
}

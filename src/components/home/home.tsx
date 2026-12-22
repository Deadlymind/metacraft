"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { t } from "@/i18n";
import { toast } from "@/kit";
import { EssayDesk, markedSample } from "@/components/essay/essay";
import { Ledger } from "@/components/pages/ledger";
import { withMeta } from "@/lib/meta/edit";
import { localizedProject } from "@/lib/meta/presets";
import { checkPages } from "@/lib/pages/table";
import { wordsFor } from "@/lib/picture/words";
import { baseOf, firstList, type PageList } from "@/state/pages";
import { openPicture } from "@/state/picture";
import { useLocale } from "@/use-locale";
import { Maker } from "./maker";
import { firstPage, type Page, Stage } from "./stage";

const linesOf = ({ rows, site }: PageList) => {
  const reports = checkPages(rows, baseOf(site));
  return rows.map((row, index) => ({ row, report: reports[index], number: index + 1 }));
};

export function Home() {
  const lang = useLocale();
  const [page, setPage] = useState<Page>(firstPage);
  const [desk, setDesk] = useState(markedSample);
  const project = useMemo(() => localizedProject(page.project, lang), [page.project, lang]);
  const words = useMemo(() => wordsFor(project), [project]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the sentences are in the language of the visitor
  const lines = useMemo(() => linesOf(firstList), [lang]);
  return (
    <main id="content">
      <Stage page={page} onPage={setPage} />

      <section className="part part-essay">
        <div className="part-top">
          <h2>Any head, marked line by line</h2>
          <p>Here is a page that somebody published in a hurry. Paste yours to see what a search engine stumbles over, and why.</p>
        </div>
        <EssayDesk state={desk} onState={setDesk} />
      </section>

      <section className="part part-maker">
        <div className="part-top">
          <h2>A picture that says it too</h2>
          <p>Your title in four layouts, 1200 by 630 pixels, the size link cards ask for.</p>
        </div>
        <Maker
          words={words}
          onUse={(file) => {
            const before = page;
            openPicture(file).then((picture) => {
              setPage({ project: withMeta(page.project, { ogImageAlt: words.title, ogImageWidth: String(picture.width), ogImageHeight: String(picture.height) }), picture });
              document.querySelector(".stage")?.scrollIntoView({ behavior: "smooth" });
              toast.success(t("The picture is on the page."), { action: { label: "Undo", onClick: () => setPage(before) } });
            }, () => toast.error(t("The image could not be exported.")));
          }}
        />
      </section>

      <section className="part part-pages">
        <div className="part-top">
          <h2>A whole site in one table</h2>
          <p>Paste a list from a spreadsheet. Every title and description is measured and compared with all the others, then each page gets its own tags.</p>
          <Link className="btn" href="/pages/">
            Check many pages
          </Link>
        </div>
        <Ledger lines={lines} />
      </section>
    </main>
  );
}

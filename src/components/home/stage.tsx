"use client";
import { ImageUp, RotateCcw } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { t } from "@/i18n";
import { toast, useIntake } from "@/kit";
import { Grow } from "@/components/form/fields";
import { drawingFor, Shown } from "@/components/readers/pictures";
import { Reader } from "@/components/readers/readers";
import { withMeta } from "@/lib/meta/edit";
import { buildPreset, localizedProject, sampleId } from "@/lib/meta/presets";
import type { Project } from "@/lib/meta/types";
import { type ReaderId, readers, readingOf, remarks } from "@/lib/readers/model";
import { bound, lanes, loose } from "@/lib/readers/threads";
import { hand } from "@/state/handover";
import { type LocalPicture, openPicture, useFileUrl } from "@/state/picture";
import { useLocale } from "@/use-locale";

type Strand = "address" | "picture" | "title" | "text";
/** What each reader takes from the page, and the part of its drawing where that ends up. */
const reads: Record<ReaderId, [Strand, string][]> = {
  search: [["address", "address"], ["title", "title"], ["text", "description"]],
  tab: [["title", "title"]],
  chat: [["picture", "picture"], ["title", "title"], ["text", "description"]],
  feed: [["picture", "picture"], ["address", "address"], ["title", "title"]],
  voice: [["title", "title"], ["picture", "picture"]],
};
type Thread = { key: string; reader: ReaderId; strand: Strand; path: string; bar: { x: number; y: number; height: number } };

/** Measures where the lines of the page and the parts of the readers are, and lays the threads between them. */
function layThreads(stage: HTMLElement): { threads: Thread[]; width: number; height: number } {
  const own = stage.getBoundingClientRect();
  const sheet = stage.querySelector(".sheet")?.getBoundingClientRect();
  if (!sheet || !own.width) return { threads: [], width: 0, height: 0 };
  const level = (strand: Strand): number => {
    const line = stage.querySelector(`.sheet [data-strand="${strand}"]`)?.getBoundingClientRect();
    return line ? line.bottom - 2.5 - own.top : 0;
  };
  const right = getComputedStyle(stage).direction === "rtl";
  const plans = (Object.keys(reads) as ReaderId[]).flatMap((reader) => {
    const element = stage.querySelector(`[data-reader="${reader}"]`);
    const box = element?.querySelector("[data-box]")?.getBoundingClientRect();
    if (!element || !box) return [];
    return reads[reader].flatMap(([strand, part]) => {
      const target = Array.from(element.querySelectorAll(`[data-part="${part}"]`), (one) => one.getBoundingClientRect()).find((one) => one.height > 0);
      return target ? [{ reader, strand, box, target }] : [];
    });
  });
  const mode = getComputedStyle(stage).getPropertyValue("--threads").trim();
  const order: Strand[] = ["address", "picture", "title", "text"];
  const threads = plans.map(({ reader, strand, box, target }): Thread => {
    const y = target.top + target.height / 2 - own.top;
    const bar = { y: target.top - own.top, height: target.height };
    if (mode === "margin" || mode === "gutter") {
      // One lane for each colour: down the margin of a phone, or between the page and the readers beside it.
      const beside = mode === "gutter";
      const start = right !== beside ? sheet.right : sheet.left;
      const end = right === beside ? box.right : box.left;
      const edge = beside ? start : right ? own.right : own.left;
      const places = beside ? lanes(4, edge, end, 13) : lanes(4, edge, start, 8);
      // The first line of the page takes the lane that the others need not cross.
      const lane = places[beside ? 3 - order.indexOf(strand) : order.indexOf(strand)];
      return { key: `${reader}-${strand}`, reader, strand, path: bound({ x: start - own.left, y: level(strand) }, { x: end - own.left, y }, lane - own.left, beside ? 18 : 10), bar: { ...bar, x: end - own.left } };
    }
    const middle = (sheet.left + sheet.right) / 2;
    const below = box.left < middle && box.right > middle;
    const left = below ? !right : box.right < middle;
    const start = left ? sheet.left : sheet.right;
    const end = below ? (left ? box.left : box.right) : left ? box.right : box.left;
    const mates = plans.filter((one) => (one.box.left < middle && one.box.right > middle ? !right : one.box.right < middle) === left);
    const place = mates.findIndex((one) => one.reader === reader && one.strand === strand);
    const other = below ? start + (left ? -88 : 88) : end;
    const lane = lanes(mates.length, start, other, 9)[place];
    return { key: `${reader}-${strand}`, reader, strand, path: loose({ x: start - own.left, y: level(strand) }, { x: end - own.left, y }, lane - own.left), bar: { ...bar, x: end - own.left } };
  });
  return { threads, width: own.width, height: own.height };
}

const useSafeLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const sample = buildPreset(sampleId) as Project;

export type Page = { project: Project; picture: LocalPicture | null };
export const firstPage: Page = { project: sample, picture: null };

export function Stage({ page, onPage }: { page: Page; onPage: (page: Page) => void }) {
  const lang = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const [only, setOnly] = useState<ReaderId | null>(null);
  const [beat, setBeat] = useState<{ strand: Strand; count: number } | null>(null);
  const [laid, setLaid] = useState<ReturnType<typeof layThreads>>({ threads: [], width: 0, height: 0 });
  const project = useMemo(() => localizedProject(page.project, lang), [page.project, lang]);
  const reading = useMemo(() => readingOf(project), [project]);
  const remark = useMemo(() => remarks(reading), [reading]);
  const url = useFileUrl(page.picture?.file ?? null);
  const { meta } = project;
  const shown = { url, address: meta.ogImage, alt: meta.ogImageAlt };

  useSafeLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setLaid(layThreads(element)));
    };
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    for (const part of element.querySelectorAll(".sheet, .sheet [data-strand], .drawing, [data-part]")) watch.observe(part);
    document.fonts.ready.then(measure);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [reading]);

  const change = (strand: Strand, patch: Parameters<typeof withMeta>[1]) => {
    onPage({ ...page, project: withMeta(page.project, patch) });
    setBeat((now) => ({ strand, count: (now?.count ?? 0) + 1 }));
  };
  const intake = useIntake({
    accept: "image/*",
    dropText: t("Drop a picture for the page"),
    onFiles: ([file]) => {
      openPicture(file).then(
        (picture) => {
          onPage({ project: withMeta(page.project, { ogImageAlt: "", ogImageWidth: String(picture.width), ogImageHeight: String(picture.height) }), picture });
          setBeat((now) => ({ strand: "picture", count: (now?.count ?? 0) + 1 }));
        },
        (error: Error) => toast.error(error.message),
      );
    },
  });
  const changed = page.project !== sample || Boolean(page.picture);

  return (
    <div className="stage" ref={stage} data-only={only ?? undefined}>
      <svg className="threads" width={laid.width} height={laid.height} aria-hidden="true">
        {(["address", "picture", "text", "title"] as const).map((strand) => {
          const own = laid.threads.filter((one) => one.strand === strand);
          return (
            <g key={strand} data-strand={strand}>
              {own.map(({ key, path, reader }) => (
                <path key={`${key}-case`} d={path} className="case" data-reader={reader} />
              ))}
              {own.map(({ key, path, reader, bar }) => (
                <g key={key} data-reader={reader} className="thread">
                  <path d={path} pathLength={1} />
                  <path d={`M${bar.x} ${bar.y - 1}V${bar.y + bar.height + 1}`} className="bar" />
                  {beat?.strand === strand ? <path key={beat.count} d={path} pathLength={1} className="pulse" /> : null}
                </g>
              ))}
            </g>
          );
        })}
      </svg>

      <div className="intro">
        <h1>One page, five readers</h1>
        <p>A search engine, a browser tab, a chat, a feed and a screen reader each see something else. Write the page and watch what is left of it.</p>
        <Link className="btn main" href="/generator/" onClick={() => hand(page)}>
          Open this page in the generator
        </Link>
      </div>

      <div className="sheet" role="group" aria-label={t("The page")}>
        {intake.field}
        <div className="line" data-strand="address">
          <label htmlFor="page-address">Address</label>
          <input id="page-address" type="text" inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck={false} dir="ltr" value={meta.canonical} data-user-content="" onChange={(event) => change("address", { canonical: event.target.value })} placeholder="https://" />
        </div>
        <div className="line line-picture" data-strand="picture">
          <button type="button" className="sheet-picture" onClick={intake.pick} aria-label={t("Choose another picture")}>
            {url || drawingFor(meta.ogImage) ? <Shown url={url} address={meta.ogImage} alt="" className="shot" /> : <span className="frame-empty">No picture</span>}
            <span className="sheet-change">
              <ImageUp size={17} aria-hidden="true" />
              Choose another picture
            </span>
          </button>
          <label htmlFor="page-words">The picture in words</label>
          <Grow id="page-words" single value={meta.ogImageAlt} data-user-content="" dir="auto" onChange={(ogImageAlt) => change("picture", { ogImageAlt })} placeholder={t("What the picture shows, in a sentence")} />
        </div>
        <div className="line line-title" data-strand="title">
          <label htmlFor="page-title">Title</label>
          <Grow id="page-title" single value={meta.title} data-user-content="" dir="auto" onChange={(title) => change("title", { title, ogTitle: "" })} placeholder={t("What the page is, then the site name")} />
        </div>
        <div className="line" data-strand="text">
          <label htmlFor="page-text">Description</label>
          <Grow id="page-text" single value={meta.description} data-user-content="" dir="auto" onChange={(description) => change("text", { description, ogDescription: "" })} placeholder={t("One or two sentences that make someone want to click")} />
        </div>
        {changed ? (
          <button
            type="button"
            className="act sheet-back"
            onClick={() => {
              const before = page;
              onPage(firstPage);
              toast.success(t("The cat is back."), { action: { label: "Undo", onClick: () => onPage(before) } });
            }}
          >
            <RotateCcw size={16} aria-hidden="true" />
            Back to the cat
          </button>
        ) : null}
      </div>

      {readers.map(({ id, name }) => (
        <Reader key={id} id={id} name={name} reading={reading} picture={shown} colour={meta.themeColor} remark={remark[id]} second={id === "search" ? remark.phone : undefined} pressed={only === id} onPress={() => setOnly((now) => (now === id ? null : id))} />
      ))}
      <p className="stage-note" style={{ "--row": 9 } as CSSProperties}>
        Drawings, not screenshots. Every app has its own letters and changes them when it likes, so treat the cuts as close estimates.
      </p>
    </div>
  );
}

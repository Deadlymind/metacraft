"use client";

import type { CSSProperties, ReactNode } from "react";
import { ImageOff } from "lucide-react";
import { DESCRIPTION_FONT_PX, limits, TITLE_FONT_PX, truncateToWidth } from "@/lib/meta/measure";
import { cn } from "@/lib/utils";

/**
 * Generic mock-ups of the places a link shows up. They follow the common shapes (a search
 * result, a large card, a compact card, a chat unfurl) without copying any product's interface,
 * so real apps will differ in fonts, spacing and exact cut-off points.
 */

export interface PreviewModel {
  title: string;
  description: string;
  socialTitle: string;
  socialDescription: string;
  url: string;
  host: string;
  crumbs: string[];
  siteName: string;
  image: string | null;
  imageAlt: string;
  themeColor: string;
  largeCard: boolean;
  noindex: boolean;
}

export type Tone = "light" | "dark";

const tones: Record<Tone, Record<string, string>> = {
  light: {
    "--pv-page": "#eef1f4",
    "--pv-surface": "#ffffff",
    "--pv-text": "#1c2127",
    "--pv-muted": "#5d6772",
    "--pv-link": "#1c4fb8",
    "--pv-border": "#d9dee4",
    "--pv-soft": "#f3f5f7",
  },
  dark: {
    "--pv-page": "#101317",
    "--pv-surface": "#1b1f25",
    "--pv-text": "#e7eaee",
    "--pv-muted": "#9ba5b0",
    "--pv-link": "#93bbff",
    "--pv-border": "#313842",
    "--pv-soft": "#232830",
  },
};

const arial: CSSProperties = { fontFamily: "Arial, Helvetica, sans-serif" };

function Frame({ label, note, children, className }: { label: string; note?: string; children: ReactNode; className?: string }) {
  return (
    <figure className={cn("min-w-0 space-y-2", className)}>
      <figcaption className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-xs font-semibold tracking-wide text-[var(--pv-text)] uppercase">{label}</span>
        {note ? <span className="text-xs text-[var(--pv-muted)]">{note}</span> : null}
      </figcaption>
      {children}
    </figure>
  );
}

function SiteDot({ model, size = 26 }: { model: PreviewModel; size?: number }) {
  const letter = [...(model.siteName || model.host)][0]?.toUpperCase() ?? "?";
  const color = /^#[0-9a-f]{3,8}$/i.test(model.themeColor) ? model.themeColor : "#64748b";
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
      style={{ width: size, height: size, background: color, textShadow: "0 0 2px rgba(0,0,0,.45)" }}
    >
      {letter}
    </span>
  );
}

function Picture({ model, className, fit = "cover" }: { model: PreviewModel; className?: string; fit?: "cover" | "contain" }) {
  if (!model.image) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-1 bg-[var(--pv-soft)] text-[var(--pv-muted)]", className)}>
        <ImageOff className="size-5" aria-hidden="true" />
        <span className="text-[11px]">No image</span>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a local object URL or an address the user chose to load
    <img src={model.image} alt={model.imageAlt} className={cn("block bg-[var(--pv-soft)]", fit === "cover" ? "object-cover" : "object-contain", className)} />
  );
}

function SearchResult({ model, mobile }: { model: PreviewModel; mobile?: boolean }) {
  const title = model.title || "Page title";
  const description = model.description || "No description. Search engines will pick some text from the page instead.";
  const shownTitle = mobile ? title : truncateToWidth(title, TITLE_FONT_PX, limits.title.px);
  const shownDescription = truncateToWidth(description, DESCRIPTION_FONT_PX, mobile ? limits.description.mobilePx : limits.description.px);
  const crumbs = [model.host, ...model.crumbs].join(" › ");
  return (
    <div className={cn("rounded-lg border border-[var(--pv-border)] bg-[var(--pv-surface)] p-4", mobile ? "max-w-[360px]" : "max-w-[632px]")} style={arial}>
      <div className="flex items-center gap-2.5">
        <SiteDot model={model} />
        <div className="min-w-0 leading-tight">
          <div translate={model.siteName ? "no" : undefined} className="truncate text-[14px] text-[var(--pv-text)]">{model.siteName || model.host}</div>
          <div className="truncate text-[12px] text-[var(--pv-muted)]">{crumbs}</div>
        </div>
      </div>
      <div className={cn("mt-2 text-[var(--pv-link)]", mobile ? "line-clamp-2 text-[18px] leading-[1.3]" : "truncate text-[20px] leading-[1.3]")}>{shownTitle}</div>
      <p className={cn("mt-1 text-[14px] leading-[1.58] text-[var(--pv-muted)]", !model.description && "italic")}>{shownDescription}</p>
      {model.noindex ? (
        <p className="mt-2 rounded border border-dashed border-[var(--pv-border)] px-2 py-1 text-[12px] text-[var(--pv-muted)]">
          noindex is set, so this result would not appear at all.
        </p>
      ) : null}
    </div>
  );
}

function LargeCard({ model }: { model: PreviewModel }) {
  return (
    <div className="max-w-[520px] overflow-hidden rounded-xl border border-[var(--pv-border)] bg-[var(--pv-surface)]">
      <Picture model={model} className="aspect-[1200/630] w-full" />
      <div className="space-y-1 border-t border-[var(--pv-border)] px-3.5 py-3">
        <div translate={model.host ? "no" : undefined} className="truncate text-[12px] tracking-wide text-[var(--pv-muted)] uppercase">{model.host}</div>
        <div translate={model.socialTitle ? "no" : undefined} className="line-clamp-2 text-[16px] leading-snug font-semibold text-[var(--pv-text)]">{model.socialTitle || "Social title"}</div>
        <div translate={model.socialDescription ? "no" : undefined} className="line-clamp-2 text-[14px] leading-snug text-[var(--pv-muted)]">{model.socialDescription}</div>
      </div>
    </div>
  );
}

function CompactCard({ model }: { model: PreviewModel }) {
  return (
    <div className="flex max-w-[520px] overflow-hidden rounded-xl border border-[var(--pv-border)] bg-[var(--pv-surface)]">
      <Picture model={model} className="aspect-square w-[124px] shrink-0 self-stretch" />
      <div className="flex min-w-0 flex-col justify-center gap-1 border-l border-[var(--pv-border)] px-3.5 py-3">
        <div translate={model.socialTitle ? "no" : undefined} className="line-clamp-2 text-[15px] leading-snug font-semibold text-[var(--pv-text)]">{model.socialTitle || "Social title"}</div>
        <div translate={model.socialDescription ? "no" : undefined} className="line-clamp-2 text-[13px] leading-snug text-[var(--pv-muted)]">{model.socialDescription}</div>
        <div translate={model.host ? "no" : undefined} className="truncate text-[12px] text-[var(--pv-muted)]">{model.host}</div>
      </div>
    </div>
  );
}

function ChatUnfurl({ model }: { model: PreviewModel }) {
  const accent = /^#[0-9a-f]{3,8}$/i.test(model.themeColor) ? model.themeColor : "var(--pv-border)";
  return (
    <div className="max-w-[520px] rounded-xl border border-[var(--pv-border)] bg-[var(--pv-surface)] p-3.5">
      <div className="flex gap-3">
        <span aria-hidden="true" className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--pv-soft)] text-[13px] font-bold text-[var(--pv-muted)]">
          AK
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="text-[14px] font-bold text-[var(--pv-text)]">Ada K.</span>
            <span className="text-[11px] text-[var(--pv-muted)]">10:42</span>
          </div>
          <div translate={model.url ? "no" : undefined} className="text-[14px] break-all text-[var(--pv-link)]">{model.url || `https://${model.host}/`}</div>
          <div className="mt-2 border-l-[3px] pl-3" style={{ borderColor: accent }}>
            <div className="flex items-center gap-1.5">
              <SiteDot model={model} size={16} />
              <span translate={model.siteName ? "no" : undefined} className="truncate text-[12px] font-semibold text-[var(--pv-muted)]">{model.siteName || model.host}</span>
            </div>
            <div translate={model.socialTitle ? "no" : undefined} className="mt-1 line-clamp-2 text-[14px] leading-snug font-bold text-[var(--pv-link)]">{model.socialTitle || "Social title"}</div>
            <div translate={model.socialDescription ? "no" : undefined} className="mt-0.5 line-clamp-3 text-[13px] leading-snug text-[var(--pv-text)]">{model.socialDescription}</div>
            {model.image ? <Picture model={model} fit="cover" className={cn("mt-2 rounded-md", model.largeCard ? "aspect-[1200/630] w-full max-w-[360px]" : "aspect-square w-[88px]")} /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Previews({ model, tone }: { model: PreviewModel; tone: Tone }) {
  return (
    <div className="@container space-y-6 rounded-xl bg-[var(--pv-page)] p-4 sm:p-5" style={tones[tone] as CSSProperties} data-tone={tone}>
      <div className="grid gap-6 @3xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Frame label="Search result" note="desktop">
          <SearchResult model={model} />
        </Frame>
        <Frame label="Search result" note="mobile">
          <SearchResult model={model} mobile />
        </Frame>
      </div>
      <div className="grid gap-6 @2xl:grid-cols-2">
        <Frame label="Large link card" note={model.largeCard ? "your card type" : "summary_large_image"}>
          <LargeCard model={model} />
        </Frame>
        <div className="space-y-6">
          <Frame label="Compact link card" note={model.largeCard ? "summary" : "your card type"}>
            <CompactCard model={model} />
          </Frame>
          <Frame label="Chat app unfurl">
            <ChatUnfurl model={model} />
          </Frame>
        </div>
      </div>
    </div>
  );
}

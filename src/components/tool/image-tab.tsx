"use client";

import { useRef, useState } from "react";
import { t } from "@/i18n";
import { Eye, ImageUp, Trash2, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/meta/download";
import { cropReport } from "@/lib/meta/og-image";
import type { MetaState } from "@/lib/meta/types";
import { isAbsoluteUrl } from "@/lib/meta/url";
import { cn } from "@/lib/utils";
import { SectionTitle, TextField } from "./fields";
import type { SetMeta } from "./form-tabs";

export interface LocalImage {
  url: string;
  width: number;
  height: number;
  bytes: number;
  name: string;
  type: string;
}

function CropFrame({ image, ratio, label, note }: { image: LocalImage; ratio: number; label: string; note: string }) {
  const report = cropReport(image.width, image.height, ratio);
  const verdict = report.exact
    ? t("Nothing is cropped.")
    : t(report.axis === "sides" ? "{percent}% is cropped from the sides." : "{percent}% is cropped from the top and bottom.", { percent: report.lostPercent });
  return (
    <figure className="space-y-2">
      <div className="relative overflow-hidden rounded-md bg-muted ring-1 ring-foreground/10">
        {/* eslint-disable-next-line @next/next/no-img-element -- a local object URL, never a remote image */}
        <img src={image.url} alt="" className="block h-auto w-full" />
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[2px] ring-2 ring-white"
          style={{
            width: `${report.keptW * 100}%`,
            height: `${report.keptH * 100}%`,
            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.6)",
          }}
        />
      </div>
      <figcaption className="space-y-0.5 text-xs">
        <div className="font-medium">{label}</div>
        <div translate="no" className={cn(report.exact || report.lostPercent <= 3 ? "text-ok" : report.lostPercent > 25 ? "text-destructive" : "text-warn")}>{verdict}</div>
        <div className="text-muted-foreground">{note}</div>
      </figcaption>
    </figure>
  );
}

function sizeVerdict(image: LocalImage): { tone: "ok" | "warn" | "bad"; text: string } {
  if (image.type === "image/svg+xml") return { tone: "bad", text: "SVG is not accepted as a social image by most platforms. Export it as PNG or JPEG." };
  if (image.width < 600 || image.height < 315) return { tone: "bad", text: "Below 600 × 315. Large cards may fall back to a small thumbnail." };
  if (image.width < 1200 || image.height < 630) return { tone: "warn", text: "Smaller than 1200 × 630, so it can look soft on large, high-density cards." };
  return { tone: "ok", text: "Large enough for sharp cards on high-density screens." };
}

export function ImageTab({
  meta,
  set,
  image,
  onFile,
  onRemove,
  showRemote,
  onShowRemote,
  onOpenMaker,
}: {
  meta: MetaState;
  set: SetMeta;
  image: LocalImage | null;
  onFile: (file: File) => void;
  onRemove: () => void;
  showRemote: boolean;
  onShowRemote: (value: boolean) => void;
  onOpenMaker: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const verdict = image ? sizeVerdict(image) : null;
  const dimsMatch = image ? meta.ogImageWidth === String(image.width) && meta.ogImageHeight === String(image.height) : true;

  return (
    <div className="space-y-6">
      <SectionTitle hint="The address of the picture that link cards show. It must be a full https:// URL that anyone can reach.">Social image</SectionTitle>
      <TextField id="f-og-image" label="Image URL" value={meta.ogImage} onChange={(v) => set("ogImage", v)} placeholder="https://www.example.com/og.png" mono inputMode="url" />
      <TextField id="f-og-image-alt" label="Alt text" value={meta.ogImageAlt} onChange={(v) => set("ogImageAlt", v)} placeholder="What the picture shows, in a sentence" maxLength={420} />
      <div className="grid grid-cols-2 gap-4">
        <TextField id="f-og-image-w" label="Width (px)" value={meta.ogImageWidth} onChange={(v) => set("ogImageWidth", v)} placeholder="1200" mono inputMode="numeric" maxLength={5} />
        <TextField id="f-og-image-h" label="Height (px)" value={meta.ogImageHeight} onChange={(v) => set("ogImageHeight", v)} placeholder="630" mono inputMode="numeric" maxLength={5} />
      </div>

      <SectionTitle hint="Add the picture from your device to see it in the previews and check how it is cropped. It stays in this tab's memory and is never uploaded or saved with a project.">
        Preview and crop check
      </SectionTitle>

      <input
        ref={inputRef}
        id="f-image-file"
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Choose a social image from your device"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />

      {image ? (
        <div className="space-y-4 rounded-xl border p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 text-sm">
              <div className="truncate font-medium" translate="no">{image.name}</div>
              <div dir="ltr" className="tabular text-xs text-muted-foreground">
                {image.width} × {image.height} · {(image.width / image.height).toFixed(2)}:1 · {formatBytes(image.bytes)}
              </div>
            </div>
            <div className="flex gap-1.5">
              <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
                <ImageUp /> Replace
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
                <Trash2 /> Remove
              </Button>
            </div>
          </div>
          {verdict ? (
            <p className={cn("text-xs", verdict.tone === "ok" ? "text-ok" : verdict.tone === "warn" ? "text-warn" : "text-destructive")}>{verdict.text}</p>
          ) : null}
          <div className="grid grid-cols-2 gap-4">
            <CropFrame image={image} ratio={1200 / 630} label="1200 × 630 (1.91:1)" note="Large link cards." />
            <CropFrame image={image} ratio={1} label="1:1 square" note="Compact cards and some chat apps." />
          </div>
          {!dimsMatch ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                set("ogImageWidth", String(image.width));
                set("ogImageHeight", String(image.height));
              }}
            >
              <span translate="no">{t("Use {size} in the tags", { size: `${image.width} × ${image.height}` })}</span>
            </Button>
          ) : null}
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) onFile(file);
          }}
          className={cn(
            "flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-8 text-center transition-colors",
            dragging ? "border-brand bg-brand-soft" : "bg-muted/30",
          )}
        >
          <ImageUp className="size-6 text-muted-foreground" aria-hidden="true" />
          <div className="text-sm">
            <div className="font-medium">Drop an image here</div>
            <div className="text-xs text-muted-foreground">PNG, JPEG, WebP or GIF. It never leaves your device.</div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
            Choose a file
          </Button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={onOpenMaker} className="bg-brand text-brand-foreground hover:bg-brand/90">
          <WandSparkles /> Make an image
        </Button>
        {!image && isAbsoluteUrl(meta.ogImage) ? (
          <Button type="button" variant="outline" aria-pressed={showRemote} onClick={() => onShowRemote(!showRemote)}>
            <Eye /> {showRemote ? "Stop loading the URL" : "Load the image from its URL"}
          </Button>
        ) : null}
      </div>
      {!image && isAbsoluteUrl(meta.ogImage) ? (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Loading from the URL makes your browser request the picture from that address directly. MetaCraft does not do this unless you ask.
        </p>
      ) : null}
    </div>
  );
}

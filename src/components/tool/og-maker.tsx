"use client";

import { t } from "@/i18n";
import { useLocale } from "@/use-locale";
import { useEffect, useRef, useState } from "react";
import { Download, ImagePlus, Trash2, WandSparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { downloadBlob } from "@/lib/meta/download";
import { canvasToPng, defaultDesign, drawOgImage, layouts, OG_HEIGHT, OG_WIDTH, palettes, type OgDesign, type OgFont } from "@/lib/meta/og-image";
import { cn } from "@/lib/utils";
import { AreaField, Field, TextField } from "./fields";

function ColorField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
        />
        <span className="font-mono text-xs text-muted-foreground">{value}</span>
      </div>
    </div>
  );
}

export interface MakerDefaults {
  title: string;
  subtitle: string;
  label: string;
}

export function OgMaker({
  open,
  onOpenChange,
  defaults,
  onUse,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaults: MakerDefaults;
  onUse: (blob: Blob) => void;
}) {
  const [design, setDesign] = useState<OgDesign>(defaultDesign);
  /** Text fields start from the page's own values until the user edits them. */
  const [edited, setEdited] = useState<{ title?: true; subtitle?: true; label?: true }>({});
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const lang = useLocale();
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const shown: OgDesign = {
    ...design,
    title: edited.title ? design.title : defaults.title,
    subtitle: edited.subtitle ? design.subtitle : defaults.subtitle,
    label: edited.label ? design.label : defaults.label,
  };
  const shownKey = JSON.stringify(shown);

  useEffect(() => {
    if (canvas) drawOgImage(canvas, JSON.parse(shownKey) as OgDesign, logo);
  }, [canvas, shownKey, logo, lang]);

  const patch = (value: Partial<OgDesign>) => setDesign((d) => ({ ...d, ...value }));
  const editText = (key: "title" | "subtitle" | "label", value: string) => {
    setEdited((e) => ({ ...e, [key]: true }));
    patch({ [key]: value });
  };

  const pickLogo = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("That file is not an image.");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setLogo(img);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      toast.error("The logo could not be read.");
    };
    img.src = url;
  };

  const exportPng = async (): Promise<Blob | null> => {
    if (!canvas) return null;
    const blob = await canvasToPng(canvas);
    if (!blob) toast.error("The image could not be exported.");
    return blob;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92dvh] min-h-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl">
        <DialogHeader className="border-b p-4">
          <DialogTitle>Open Graph image maker</DialogTitle>
          <DialogDescription>Draws a 1200 × 630 PNG in your browser. Nothing is uploaded.</DialogDescription>
        </DialogHeader>
        <div className="grid min-h-0 max-h-[calc(92dvh-9.5rem)] overflow-y-auto lg:grid-cols-[minmax(0,1fr)_340px] lg:overflow-hidden">
          <div className="bg-grid flex items-center justify-center bg-muted/40 p-4 lg:p-6">
            <canvas
              ref={setCanvas}
              width={OG_WIDTH}
              height={OG_HEIGHT}
              role="img"
              translate="no"
              aria-label={t("Preview of the social image: {title}", { title: shown.title || t("untitled") })}
              className="h-auto w-full max-w-[760px] rounded-lg shadow-lg ring-1 ring-foreground/10"
            />
          </div>
          <div className="scroll-thin space-y-5 border-t p-4 lg:max-h-[calc(92dvh-9.5rem)] lg:overflow-y-auto lg:border-t-0 lg:border-l">
            <div className="space-y-1.5">
              <Label id="m-layout-label">Layout</Label>
              <div role="group" aria-labelledby="m-layout-label" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2">
                {layouts.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    title={l.hint}
                    aria-pressed={design.layout === l.id}
                    onClick={() => patch({ layout: l.id })}
                    className={cn(
                      "rounded-md border px-2 py-1.5 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      design.layout === l.id ? "border-brand bg-brand-soft text-foreground" : "hover:bg-muted",
                    )}
                  >
                    {l.name}
                  </button>
                ))}
              </div>
            </div>

            <AreaField id="m-title" label="Title" value={shown.title} onChange={(v) => editText("title", v)} rows={2} maxLength={160} />
            <AreaField id="m-subtitle" label="Subtitle" value={shown.subtitle} onChange={(v) => editText("subtitle", v)} rows={2} maxLength={200} />
            <TextField id="m-label" label="Site label" value={shown.label} onChange={(v) => editText("label", v)} maxLength={60} />

            <div className="space-y-1.5">
              <Label id="m-palette-label">Palette</Label>
              <div role="group" aria-labelledby="m-palette-label" className="flex flex-wrap gap-1.5">
                {palettes.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => patch({ color1: p.color1, color2: p.color2, textColor: p.textColor, accentColor: p.accentColor })}
                    aria-label={`${p.name} palette`}
                    title={p.name}
                    className="h-8 w-11 rounded-md border outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    style={{ background: `linear-gradient(135deg, ${p.color1}, ${p.color2})` }}
                  >
                    <span className="mx-auto block h-1.5 w-4 rounded-full" style={{ background: p.accentColor }} />
                  </button>
                ))}
              </div>
            </div>

            <Field id="m-background" label="Background">
              <Select value={design.background} onValueChange={(v) => patch({ background: v as OgDesign["background"] })}>
                <SelectTrigger id="m-background" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gradient">Gradient</SelectItem>
                  <SelectItem value="solid">Solid colour</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <ColorField id="m-color1" label={design.background === "gradient" ? "From" : "Colour"} value={design.color1} onChange={(v) => patch({ color1: v })} />
              {design.background === "gradient" ? <ColorField id="m-color2" label="To" value={design.color2} onChange={(v) => patch({ color2: v })} /> : null}
              <ColorField id="m-text" label="Text" value={design.textColor} onChange={(v) => patch({ textColor: v })} />
              <ColorField id="m-accent" label="Accent" value={design.accentColor} onChange={(v) => patch({ accentColor: v })} />
            </div>
            {design.background === "gradient" ? (
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <Label id="m-angle-label">Gradient angle</Label>
                  <span className="tabular text-xs text-muted-foreground">{design.angle}°</span>
                </div>
                <Slider dir="ltr" aria-labelledby="m-angle-label" min={0} max={360} step={5} value={[design.angle]} onValueChange={([v]) => patch({ angle: v })} />
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-4">
              <Field id="m-font" label="Typeface">
                <Select value={design.font} onValueChange={(v) => patch({ font: v as OgFont })}>
                  <SelectTrigger id="m-font" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sans">Sans</SelectItem>
                    <SelectItem value="serif">Serif</SelectItem>
                    <SelectItem value="mono">Mono</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field id="m-pattern" label="Texture">
                <Select value={design.pattern} onValueChange={(v) => patch({ pattern: v as OgDesign["pattern"] })}>
                  <SelectTrigger id="m-pattern" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="grid">Grid</SelectItem>
                    <SelectItem value="dots">Dots</SelectItem>
                    <SelectItem value="none">None</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="m-logo">Logo</Label>
              <input id="m-logo" ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => { pickLogo(e.target.files?.[0]); e.target.value = ""; }} />
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                  <ImagePlus /> {logo ? "Replace logo" : "Add a logo"}
                </Button>
                {logo ? (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setLogo(null)}>
                    <Trash2 /> Remove
                  </Button>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">A transparent PNG or an SVG works best.</p>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t p-4">
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              const blob = await exportPng();
              if (blob) {
                downloadBlob("og-image.png", blob);
                toast.success("Saved og-image.png (1200 × 630).");
              }
            }}
          >
            <Download /> Download PNG
          </Button>
          <Button
            type="button"
            className="bg-brand text-brand-foreground hover:bg-brand/90"
            onClick={async () => {
              const blob = await exportPng();
              if (blob) {
                onUse(blob);
                onOpenChange(false);
              }
            }}
          >
            <WandSparkles /> Use in the previews
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

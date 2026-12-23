"use client";
import { ImageDown } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { t } from "@/i18n";
import { fileName, picture as asPicture, save, toast } from "@/kit";
import { Painted } from "@/components/picture/painted";
import { type Design, defaultDesign, type Layout, layouts, palettes } from "@/lib/picture/design";
import type { Words } from "@/lib/picture/draw";

/** The visitor's title in four layouts, one of them large. */
export function Maker({ words, onUse }: { words: Words; onUse: (file: File) => void }) {
  const [design, setDesign] = useState<Design>({ ...defaultDesign, color1: "#f3b63f", color2: "#c9771b", textColor: "#17171f", accentColor: "#17171f" });
  const large = useRef<HTMLDivElement>(null);
  const others = useMemo(() => layouts.map(({ id }) => id).filter((id) => id !== design.layout), [design.layout]);
  const named = (layout: Layout) => t(layouts.find(({ id }) => id === layout)?.name ?? "");
  const file = async (): Promise<File | null> => {
    const canvas = large.current?.querySelector("canvas");
    if (!canvas) return null;
    try {
      return new File([await asPicture(canvas)], fileName(words.title || "link-picture", "png"), { type: "image/png" });
    } catch {
      toast.error(t("The image could not be exported."));
      return null;
    }
  };
  return (
    <div className="maker">
      <div className="maker-large" ref={large}>
        <Painted design={design} words={words} label={t("Picture with the title: {title}", { title: words.title || t("Untitled") })} />
      </div>
      <div className="maker-small" role="group" aria-label={t("Layout")}>
        {others.map((layout) => (
          <button key={layout} type="button" onClick={() => setDesign((now) => ({ ...now, layout }))} aria-label={t("Layout: {name}", { name: named(layout) })}>
            <Painted design={{ ...design, layout }} words={words} label="" />
          </button>
        ))}
      </div>
      <div className="maker-colours" role="group" aria-label={t("Colours")}>
        {[{ name: "Yolk", color1: "#f3b63f", color2: "#c9771b", textColor: "#17171f", accentColor: "#17171f" }, ...palettes].map(({ name, ...colours }) => (
          <button key={name} type="button" aria-pressed={design.color1 === colours.color1} aria-label={t(name)} title={t(name)} onClick={() => setDesign((now) => ({ ...now, ...colours }))} style={{ background: `linear-gradient(135deg, ${colours.color1} 50%, ${colours.accentColor} 50%)` }} />
        ))}
      </div>
      <div className="maker-acts">
        <button type="button" className="btn" onClick={() => file().then((made) => made && onUse(made))}>
          Use it on the page above
        </button>
        <button type="button" className="act" data-once="" onClick={() => file().then((made) => made && save(made, made.name))}>
          <ImageDown size={18} aria-hidden="true" />
          Save the picture
        </button>
      </div>
    </div>
  );
}

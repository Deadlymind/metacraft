"use client";
import { ClipboardCopy, ImageDown, ImagePlus } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { t } from "@/i18n";
import { copy, fileName, picture as asPicture, save, SendMenu, toast, useCommands } from "@/kit";
import { Choose, ColourField, SliderField } from "@/components/form/controls";
import { Grow } from "@/components/form/fields";
import { Painted } from "@/components/picture/painted";
import type { Project } from "@/lib/meta/types";
import { contrast, type Design, defaultDesign, type Letters, layouts, palettes } from "@/lib/picture/design";
import type { Logo } from "@/lib/picture/draw";
import { wordsFor } from "@/lib/picture/words";
import { useFileUrl } from "@/state/picture";
import { Window } from "./window";

/** The logo as something a canvas can draw, or null until it is ready. */
function useLogo(file: Blob | null): Logo {
  const url = useFileUrl(file);
  const [ready, setReady] = useState<{ url: string; image: HTMLImageElement } | null>(null);
  useEffect(() => {
    if (!url) return;
    let active = true;
    const image = new Image();
    image.src = url;
    image.decode().then(
      () => active && setReady({ url, image }),
      () => active && toast.error(t("The logo could not be read.")),
    );
    return () => {
      active = false;
    };
  }, [url]);
  return ready && ready.url === url ? ready.image : null;
}

const letters: readonly (readonly [Letters, string])[] = [["headline", "Stack Sans"], ["sans", "Sans serif"], ["serif", "Serif"], ["mono", "Typewriter"]];
const parts = [
  { key: "title", name: "Title" },
  { key: "subtitle", name: "Subtitle" },
  { key: "label", name: "Site label" },
] as const;

export function MakerWindow({ project, design, logo, onDesign, onLogo, onUse, onClose }: { project: Project; design: Design; logo: Blob | null; onDesign: (patch: Partial<Design>, label: string) => void; onLogo: (file: Blob | null) => void; onUse: (file: File) => void; onClose: () => void }) {
  const id = useId();
  const large = useRef<HTMLDivElement>(null);
  const pickLogo = useRef<HTMLInputElement>(null);
  const mark = useLogo(logo);
  const words = useMemo(() => wordsFor(project, design), [project, design]);
  const draw = async (): Promise<File> => {
    const canvas = large.current?.querySelector("canvas");
    if (!canvas) throw new Error("no canvas");
    return new File([await asPicture(canvas)], fileName(words.title || "link-picture", "png"), { type: "image/png" });
  };
  const failed = () => toast.error(t("The image could not be exported."));
  const download = () => void draw().then((file) => save(file, file.name, { next: ["imagepress"] }), failed);
  useCommands([{ id: "maker-save", title: "Download PNG", group: "Picture", keys: "mod+s", run: download }]);
  // Behind a gradient the weaker of the two colours counts.
  const ground = design.background === "gradient" ? [design.color1, design.color2] : [design.color1];
  const weak = Math.min(...ground.map((one) => contrast(one, design.textColor))) < 3;
  const better = contrast(design.color1, "#ffffff") >= contrast(design.color1, "#17171f") ? "#ffffff" : "#17171f";
  return (
    <Window title="Make a picture" onClose={onClose} wide commands>
      <div className="maker-window">
        <div className="maker-show">
          <div ref={large}>
            <Painted design={design} words={words} logo={mark} label={t("Picture with the title: {title}", { title: words.title || t("Untitled") })} />
          </div>
          {weak ? (
            <p className="field-issue" data-level="warn">
              The words are hard to read on this colour.{" "}
              <button type="button" className="act" onClick={() => onDesign({ textColor: better }, "text")}>
                Change the text colour
              </button>
            </p>
          ) : null}
          <div className="row">
            <button type="button" className="btn main" onClick={() => void draw().then(onUse, failed)}>
              Use in the previews
            </button>
            <button type="button" className="btn" data-once="" onClick={download}>
              <ImageDown size={18} aria-hidden="true" />
              Download PNG
            </button>
            <button type="button" className="icon-btn" aria-label={t("Copy the picture")} title={t("Copy the picture")} onClick={() => void copy(draw(), t("Copied the picture."))}>
              <ClipboardCopy size={20} aria-hidden="true" />
            </button>
            <SendMenu like={{ name: "picture.png", type: "image/png" }} make={async () => [await draw()]} className="icon-btn" iconSize={20} iconOnly />
          </div>
          <p>1200 by 630 pixels, drawn in your browser. Put the file on your site and its address into the form.</p>
        </div>
        <div className="maker-set">
          <fieldset>
            <legend>Layout</legend>
            <div className="maker-layouts">
              {layouts.map(({ id: layout, name, hint }) => (
                <button key={layout} type="button" aria-pressed={design.layout === layout} title={t(hint)} onClick={() => onDesign({ layout }, "layout")}>
                  <Painted design={{ ...design, layout }} words={words} logo={mark} label="" />
                  {name}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Words</legend>
            {parts.map(({ key, name }) => (
              <div key={key} className="field" data-strand={key === "title" ? "title" : "none"}>
                <span className="field-top">
                  <label htmlFor={`${id}-${key}`}>{name}</label>
                  {design[key] === null ? null : (
                    <button type="button" className="act" onClick={() => onDesign({ [key]: null }, key)}>
                      {key === "subtitle" ? "Leave out" : "As on the page"}
                    </button>
                  )}
                </span>
                <Grow id={`${id}-${key}`} single dir="auto" maxLength={300} data-user-content="" value={design[key] ?? words[key]} onChange={(text) => onDesign({ [key]: text }, key)} />
              </div>
            ))}
          </fieldset>
          <fieldset>
            <legend>Colours</legend>
            <div className="swatches">
              {palettes.map(({ name, ...colours }) => (
                <button key={name} type="button" aria-pressed={design.color1 === colours.color1 && design.textColor === colours.textColor} aria-label={t(name)} title={t(name)} onClick={() => onDesign(colours, "palette")} style={{ background: `linear-gradient(135deg, ${colours.color1} 50%, ${colours.accentColor} 50%)` }} />
              ))}
            </div>
            <Choose label={t("Background")} value={design.background} options={[["solid", "Solid colour"], ["gradient", "Gradient"]]} onChange={(background) => onDesign({ background }, "background")} />
            <div className="colour-fields">
              <ColourField label={t("Background")} value={design.color1} onChange={(color1) => onDesign({ color1 }, "color1")} />
              {design.background === "gradient" ? <ColourField label={t("Second colour")} value={design.color2} onChange={(color2) => onDesign({ color2 }, "color2")} /> : null}
              <ColourField label={t("Text")} value={design.textColor} onChange={(textColor) => onDesign({ textColor }, "textColor")} />
              <ColourField label={t("Accent")} value={design.accentColor} onChange={(accentColor) => onDesign({ accentColor }, "accentColor")} />
            </div>
            {design.background === "gradient" ? <SliderField label={t("Gradient angle")} value={design.angle} min={0} max={180} unit="°" onChange={(angle) => onDesign({ angle }, "angle")} /> : null}
          </fieldset>
          <fieldset>
            <legend>Letters and pattern</legend>
            <div className="two">
              <select aria-label={t("Letters")} value={design.letters} onChange={(event) => onDesign({ letters: event.target.value as Letters }, "letters")}>
                {letters.map(([value, name]) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
              </select>
              <select aria-label={t("Pattern")} value={design.pattern} onChange={(event) => onDesign({ pattern: event.target.value as Design["pattern"] }, "pattern")}>
                <option value="none">No pattern</option>
                <option value="grid">Grid</option>
                <option value="dots">Dots</option>
              </select>
            </div>
          </fieldset>
          <fieldset>
            <legend>Logo</legend>
            <input ref={pickLogo} type="file" accept="image/*" hidden onChange={(event) => {
              const [file] = event.currentTarget.files ?? [];
              if (file) onLogo(file);
              event.currentTarget.value = "";
            }} />
            <div className="row">
              <button type="button" className="btn" onClick={() => pickLogo.current?.click()}>
                <ImagePlus size={18} aria-hidden="true" />
                {logo ? "Replace logo" : "Add a logo"}
              </button>
              {logo ? (
                <button type="button" className="act" onClick={() => onLogo(null)}>
                  Remove
                </button>
              ) : null}
            </div>
          </fieldset>
          <button type="button" className="act" disabled={JSON.stringify(design) === JSON.stringify(defaultDesign)} onClick={() => onDesign(defaultDesign, "reset")}>
            Start the design over
          </button>
        </div>
      </div>
    </Window>
  );
}

"use client";
import { useEffect, useRef } from "react";
import type { Design } from "@/lib/picture/design";
import { type Logo, paint, type Words } from "@/lib/picture/draw";

/** The name the headline letters have on this page, or "" while they are missing. */
export const headlineFamily = (): string => getComputedStyle(document.documentElement).getPropertyValue("--font-headline").trim();

/** Paints once the letters have arrived, because a canvas does not wait for them by itself. */
export async function paintWith(canvas: HTMLCanvasElement, design: Design, words: Words, logo: Logo, current: () => boolean = () => true): Promise<void> {
  const family = headlineFamily();
  if (design.letters === "headline" && family) await Promise.all(["700", "400"].map((weight) => document.fonts.load(`${weight} 60px ${family}`, `${words.title}${words.subtitle}${words.label}`))).catch(() => {});
  if (current()) paint(canvas, design, words, logo, family);
}

export function Painted({ design, words, logo = null, label, className }: { design: Design; words: Words; logo?: Logo; label: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let current = true;
    if (canvas.current) void paintWith(canvas.current, design, words, logo, () => current);
    return () => {
      current = false;
    };
  }, [design, words, logo]);
  return <canvas ref={canvas} className={className ? `painted ${className}` : "painted"} width={1200} height={630} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} style={{ background: design.color1 }} />;
}

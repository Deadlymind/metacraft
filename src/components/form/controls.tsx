"use client";
import { type ReactNode, useId, useState } from "react";
import { t } from "@/i18n";

/** A choice between a few things that are all in sight. Real radio buttons, so the arrow keys work by themselves. */
export function Choose<T extends string>({ label, value, options, onChange, className = "" }: { label: string; value: T; options: readonly (readonly [T, ReactNode])[]; onChange: (value: T) => void; className?: string }) {
  const name = useId();
  return (
    <fieldset className={`choose ${className}`}>
      <legend className="hidden-text">{label}</legend>
      {options.map(([id, text]) => (
        <label key={id}>
          <input type="radio" name={name} checked={value === id} onChange={() => onChange(id)} />
          <span>{text}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** A colour with its code. Half a code can stand there while it is being typed. */
export function ColourField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const typed = (next: string) => {
    setText(next);
    const code = next.trim().replace(/^#?/, "#");
    if (/^#[\da-f]{6}$/i.test(code)) onChange(code.toLowerCase());
    else if (/^#[\da-f]{3}$/i.test(code)) onChange(`#${[...code.slice(1)].map((one) => one + one).join("")}`.toLowerCase());
  };
  return (
    <div className="colour-field">
      <label htmlFor={id}>{label}</label>
      <span className="colour">
        <input type="color" aria-label={t("{name}, colour picker", { name: label })} value={value} onChange={(event) => onChange(event.target.value)} />
        <input id={id} type="text" dir="ltr" spellCheck={false} autoComplete="off" value={text ?? value} onChange={(event) => typed(event.target.value)} onBlur={() => setText(null)} />
      </span>
    </div>
  );
}

/** A slider with the number beside it, for people who know it or cannot drag. */
export function SliderField({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: string; onChange: (value: number) => void }) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  return (
    <div className="slider-field">
      <label htmlFor={id}>{label}</label>
      <input type="range" aria-label={label} min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      <span className="number-unit">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          dir="ltr"
          autoComplete="off"
          value={text ?? String(value)}
          onChange={(event) => {
            setText(event.target.value);
            const number = Number(event.target.value.trim() || "x");
            if (Number.isFinite(number) && number >= min && number <= max) onChange(Math.round(number));
          }}
          onBlur={() => setText(null)}
        />
        <span>{unit}</span>
      </span>
    </div>
  );
}

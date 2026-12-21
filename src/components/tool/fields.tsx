"use client";

import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { t } from "@/i18n";
import { characterCount, type LengthReport } from "@/lib/meta/measure";
import { cn } from "@/lib/utils";

export function Field({
  id,
  label,
  hint,
  children,
  className,
  aside,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
  aside?: ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {aside ? <span className="tabular text-xs text-muted-foreground">{aside}</span> : null}
      </div>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({
  id,
  label,
  value,
  onChange,
  hint,
  placeholder,
  rawPlaceholder,
  mono,
  className,
  inputMode,
  maxLength = 2000,
  aside,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: ReactNode;
  placeholder?: string;
  rawPlaceholder?: boolean;
  mono?: boolean;
  className?: string;
  inputMode?: "text" | "url" | "numeric" | "decimal";
  maxLength?: number;
  aside?: ReactNode;
}) {
  return (
    <Field id={id} label={label} hint={hint} className={className} aside={aside}>
      <Input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        translate="no"
        dir={mono ? "ltr" : "auto"}
        placeholder={placeholder && !rawPlaceholder ? t(placeholder) : placeholder}
        inputMode={inputMode}
        maxLength={maxLength}
        aria-describedby={hint ? `${id}-hint` : undefined}
        autoComplete="off"
        spellCheck={mono ? false : undefined}
        className={cn(mono && "font-mono text-[13px]")}
      />
    </Field>
  );
}

export function AreaField({
  id,
  label,
  value,
  onChange,
  hint,
  placeholder,
  rawPlaceholder,
  rows = 3,
  mono,
  className,
  maxLength = 5000,
  aside,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: ReactNode;
  placeholder?: string;
  rawPlaceholder?: boolean;
  rows?: number;
  mono?: boolean;
  className?: string;
  maxLength?: number;
  aside?: ReactNode;
}) {
  return (
    <Field id={id} label={label} hint={hint} className={className} aside={aside}>
      <Textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        translate="no"
        dir={mono ? "ltr" : "auto"}
        placeholder={placeholder && !rawPlaceholder ? t(placeholder) : placeholder}
        rows={rows}
        maxLength={maxLength}
        aria-describedby={hint ? `${id}-hint` : undefined}
        spellCheck={mono ? false : undefined}
        className={cn("min-h-0 resize-y", mono && "font-mono text-[13px]")}
      />
    </Field>
  );
}

export function ToggleRow({
  id,
  label,
  hint,
  checked,
  onChange,
  className,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  checked: boolean;
  onChange: (value: boolean) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="space-y-0.5">
        <Label htmlFor={id}>{label}</Label>
        {hint ? (
          <p id={`${id}-hint`} className="text-xs leading-relaxed text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-describedby={hint ? `${id}-hint` : undefined} className="mt-0.5" />
    </div>
  );
}

export function SectionTitle({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="space-y-1">
      <h3 className="text-[15px] font-semibold tracking-tight">{children}</h3>
      {hint ? <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

const statusTone: Record<LengthReport["status"], { bar: string; text: string; word: string }> = {
  empty: { bar: "bg-muted-foreground/40", text: "text-muted-foreground", word: "Empty" },
  short: { bar: "bg-warn", text: "text-warn", word: "Short" },
  good: { bar: "bg-ok", text: "text-ok", word: "Good" },
  long: { bar: "bg-destructive", text: "text-destructive", word: "Too long" },
};

/**
 * A ruler for a title or description: the bar is the approximate rendered width, and each
 * tick is a point where search results usually cut the text.
 */
export function LengthMeter({
  report,
  marks,
  charLimit,
  id,
}: {
  report: LengthReport;
  marks: { px: number; label: string }[];
  charLimit: number;
  id: string;
}) {
  const scale = Math.max(...marks.map((m) => m.px)) * 1.25;
  const tone = statusTone[report.status];
  const fill = Math.min(100, (report.px / scale) * 100);
  return (
    <div id={id} className="space-y-1.5" aria-live="polite">
      <div className="relative pt-4" dir="ltr">
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div className={cn("h-full rounded-full transition-[width] duration-150", tone.bar)} style={{ width: `${fill}%` }} />
        </div>
        {marks.map((m) => (
          <div key={m.label} className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${(m.px / scale) * 100}%` }}>
            <span className="text-[10px] leading-none whitespace-nowrap text-muted-foreground">{m.label}</span>
            <span className="mt-1 block h-3 w-px bg-foreground/50" />
          </div>
        ))}
      </div>
      <p className="flex flex-wrap items-baseline gap-x-2 text-xs">
        <span className={cn("font-medium", tone.text)}>{tone.word}</span>
        <span translate="no" className="tabular text-muted-foreground">
          {t("{length} (guide: up to {max}) · about {width} of {limit}px", {
            length: characterCount(report.chars), max: charLimit, width: report.px, limit: marks[marks.length - 1].px,
          })}
        </span>
        <span translate="no" className="text-muted-foreground">{report.message}</span>
      </p>
    </div>
  );
}

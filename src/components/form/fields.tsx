"use client";
import { type ReactNode, useId } from "react";

/** A text field that grows with its text. The hidden copy behind it gives it its height, so nothing jumps. */
export function Grow({ value, onChange, single, className, ...rest }: { value: string; onChange: (value: string) => void; single?: boolean; className?: string } & Omit<React.ComponentProps<"textarea">, "value" | "onChange" | "className">) {
  return (
    <span className={className ? `grow ${className}` : "grow"} data-value={value}>
      <textarea
        rows={1}
        {...rest}
        value={value}
        // A title is one line, whatever is pasted into it.
        onChange={(event) => onChange(single ? event.target.value.replace(/\s*[\r\n]+\s*/g, " ") : event.target.value)}
        onKeyDown={single ? (event) => event.key === "Enter" && event.preventDefault() : undefined}
      />
    </span>
  );
}

export type Strand = "title" | "text" | "address" | "picture" | "none";

/** A field as a line of writing: its name above, a coloured line below. The colour says what the text becomes. */
export function Field({ name, hint, strand = "none", meter, issue, children }: { name: string; hint?: ReactNode; strand?: Strand; meter?: ReactNode; issue?: ReactNode; children: (ids: { id: string; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  const described = meter || hint || issue ? `${id}-hint` : undefined;
  return (
    <div className="field" data-strand={strand}>
      <label htmlFor={id}>{name}</label>
      {children({ id, "aria-describedby": described })}
      {described ? (
        <span id={described} className="field-hint">
          {meter}
          {issue ?? hint}
        </span>
      ) : null}
    </div>
  );
}

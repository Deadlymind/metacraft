"use client";
import type { ComponentType, KeyboardEvent } from "react";

export type Tab<T extends string> = { id: T; name: string; count?: number; tone?: "error" | "warn"; Icon?: ComponentType<{ size?: number; "aria-hidden"?: true }> };

/** Tabs that follow the arrow keys. Tabs that the layout hides are skipped. */
export function Tabs<T extends string>({ label, value, tabs, controls, className, onChange }: { label: string; value: T; tabs: readonly Tab<T>[]; controls: string; className: string; onChange: (value: T) => void }) {
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=tab]")).filter((one) => one.offsetParent !== null);
    const at = list.indexOf(event.target as HTMLButtonElement);
    const forward = getComputedStyle(event.currentTarget).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const back = forward === "ArrowRight" ? "ArrowLeft" : "ArrowRight";
    const next = event.key === forward ? list[(at + 1) % list.length] : event.key === back ? list[(at - 1 + list.length) % list.length] : event.key === "Home" ? list[0] : event.key === "End" ? list.at(-1) : undefined;
    if (!next || at < 0) return;
    event.preventDefault();
    next.focus();
    onChange(next.dataset.tab as T);
  };
  return (
    <div role="tablist" aria-label={label} className={className} onKeyDown={move}>
      {tabs.map(({ id, name, count, tone, Icon }) => (
        <button key={id} type="button" role="tab" data-tab={id} aria-selected={value === id} aria-controls={controls} tabIndex={value === id ? 0 : -1} onClick={() => onChange(id)}>
          {Icon ? <Icon size={20} aria-hidden /> : null}
          <span>{name}</span>
          {count ? (
            <span className="tab-count" data-tone={tone} translate="no">
              {count}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

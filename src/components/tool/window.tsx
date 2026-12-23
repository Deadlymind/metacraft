"use client";
import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { doublePress } from "@/components/site/double-press";

/** A window over the page. Its contents exist only while it is open, so they start fresh each time. A field with `data-first` has the cursor. */
export function Window({ title, onClose, wide, commands, children }: { title: string; onClose: () => void; wide?: boolean; /** Lets the keys of the page work while it is open. */ commands?: boolean; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const opened = useRef(0);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      element.showModal();
      opened.current = performance.now();
      // Not on a phone, where it would bring up the keyboard before anybody wants to write.
      if (matchMedia("(pointer: fine)").matches) element.querySelector<HTMLElement>("[data-first]")?.focus();
    }
    return () => element?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={wide ? "window wide" : "window"}
      aria-labelledby={id}
      data-commands={commands ? "" : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // Only a press that starts on the veil closes it, not one that ends there after marking text, and not the second half of the double click that opened it.
      onPointerDown={(event) => {
        if (event.target === dialog.current && event.timeStamp - opened.current > doublePress) onClose();
      }}
    >
      <div className="window-top">
        <h2 id={id}>{title}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close" title="Close">
          <X size={24} aria-hidden="true" />
        </button>
      </div>
      <div className="window-body">{children}</div>
    </dialog>
  );
}

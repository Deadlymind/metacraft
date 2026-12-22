"use client";
import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";

/** A window over the page. Its contents exist only while it is open, so they start fresh each time. */
export function Window({ title, onClose, wide, commands, children }: { title: string; onClose: () => void; wide?: boolean; /** Lets the keys of the page work while it is open. */ commands?: boolean; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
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
      // Only a press that starts on the veil closes it, not one that ends there after marking text.
      onPointerDown={(event) => {
        if (event.target === dialog.current) onClose();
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

import { useEffect } from "react";

/** Two presses that come this fast, in milliseconds, are one double click. */
export const doublePress = 300;

/**
 * Many people press everything twice. Then the first press is the one that counts: a window that has just opened would
 * close again, a line that has moved up would be removed too, and a file would be saved twice.
 * Buttons that are pressed again and again on purpose, such as Undo, are marked with `data-again`.
 */
export function useCalmPresses(): void {
  useEffect(() => {
    let last = { at: 0, on: null as Element | null };
    const check = (event: MouseEvent) => {
      // The browser counts the presses that fall on one spot. A press with a key is not counted.
      if (!event.detail || !(event.target instanceof Element)) return;
      const on = event.target.closest("label")?.control ?? event.target.closest("a, button, input, select, summary, textarea");
      const second = event.detail > 1 && event.timeStamp - last.at < doublePress;
      if (on && second && !(on === last.on && on.hasAttribute("data-again"))) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      last = { at: event.timeStamp, on };
    };
    addEventListener("click", check, true);
    return () => removeEventListener("click", check, true);
  }, []);
}

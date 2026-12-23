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
    /** The browser counts the presses that fall on one spot. A press with a key is not counted. */
    const isSecond = (event: MouseEvent) => event.detail > 1 && event.timeStamp - last.at < doublePress;
    const press = (event: MouseEvent) => {
      // The cursor stays where the first press has put it, for instance in the field of a window. In a field two presses mark a word.
      const field = event.target instanceof Element && event.target.closest("input, select, textarea");
      if (isSecond(event) && last.on && !field) event.preventDefault();
    };
    const check = (event: MouseEvent) => {
      if (!event.detail || !(event.target instanceof Element)) return;
      const on = event.target.closest("label")?.control ?? event.target.closest("a, button, input, select, summary, textarea");
      if (on && isSecond(event) && !(on === last.on && on.hasAttribute("data-again"))) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      last = { at: event.timeStamp, on };
    };
    addEventListener("mousedown", press, true);
    addEventListener("click", check, true);
    return () => {
      removeEventListener("mousedown", press, true);
      removeEventListener("click", check, true);
    };
  }, []);
}

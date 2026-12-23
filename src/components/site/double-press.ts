import { useEffect } from "react";

/** Two presses that come this fast, in milliseconds, are one double click. Whoever presses "Remove" again and again is slower. */
export const doublePress = 300;

/**
 * Many people press everything twice. The second press only counts where the first one went: a window that has just
 * opened or closed, or a line that has moved up, would otherwise get a press that was never meant for it.
 * A button with `data-once` takes only the first one, because the second would save another file or remove the next line.
 */
export function useCalmPresses(): void {
  useEffect(() => {
    let last = { at: 0, on: null as Element | null };
    const check = (event: MouseEvent) => {
      // The browser counts the presses that fall on one spot. A press with a key is not counted.
      if (!event.detail || !(event.target instanceof Element)) return;
      const on = event.target.closest("label")?.control ?? event.target.closest("a, button, input, select, summary, textarea");
      const second = event.detail > 1 && event.timeStamp - last.at < doublePress;
      if (on && second && (on !== last.on || on.hasAttribute("data-once"))) {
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

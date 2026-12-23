import { useEffect } from "react";

/** Two presses in the same place that come this fast, in milliseconds, are one double click. */
export const doublePress = 300;
/** A label presses its field at once. No finger is that fast. */
const byItself = 25;

/**
 * Many people press everything twice. The second press only counts where the first one went: a window that has just
 * opened or closed, or a line that has moved up, would otherwise get a press that was never meant for it.
 * A button with `data-once` takes only the first one, because the second would save another file or remove the next line.
 */
export function useCalmPresses(): void {
  useEffect(() => {
    let last = { at: -doublePress, x: 0, y: 0, on: null as Element | null };
    const check = (event: MouseEvent) => {
      // A key presses without a place.
      if (!event.detail || !(event.target instanceof Element)) return;
      const on = event.target.closest("a, button, input, label, select, summary, textarea");
      const since = event.timeStamp - last.at;
      const twice = since > byItself && since < doublePress && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 12;
      if (on && twice && (on !== last.on || on.hasAttribute("data-once"))) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      last = { at: event.timeStamp, x: event.clientX, y: event.clientY, on };
    };
    addEventListener("click", check, true);
    return () => removeEventListener("click", check, true);
  }, []);
}

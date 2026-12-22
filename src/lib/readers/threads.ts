// Ways for the threads between the page and its readers. Only numbers in, only paths out, so that it can be tested.
export type Plug = { x: number; y: number };

const n = (value: number): string => String(Math.round(value * 10) / 10);

/** A loose thread: leaves level, swings through `lane` and arrives level. */
export const loose = (from: Plug, to: Plug, lane: number): string => `M${n(from.x)} ${n(from.y)}C${n(lane)} ${n(from.y)} ${n(lane)} ${n(to.y)} ${n(to.x)} ${n(to.y)}`;

/** A bound thread: runs straight along its lane and turns off with a round corner. */
export function bound(from: Plug, to: Plug, lane: number, round = 14): string {
  const down = Math.sign(to.y - from.y) || 1;
  const out = Math.min(round, Math.abs(lane - from.x), Math.abs(to.y - from.y) / 2);
  const back = Math.min(round, Math.abs(to.x - lane), Math.abs(to.y - from.y) / 2);
  const [away, home] = [Math.sign(lane - from.x), Math.sign(to.x - lane)];
  return `M${n(from.x)} ${n(from.y)}H${n(lane - away * out)}Q${n(lane)} ${n(from.y)} ${n(lane)} ${n(from.y + down * out)}V${n(to.y - down * back)}Q${n(lane)} ${n(to.y)} ${n(lane + home * back)} ${n(to.y)}H${n(to.x)}`;
}

/** Places for `count` lanes between two edges, as close as `pitch` allows, around the middle. */
export function lanes(count: number, edge: number, other: number, pitch = 10): number[] {
  const room = Math.abs(other - edge);
  const step = Math.min(pitch, room / (count + 1));
  const middle = (edge + other) / 2;
  const way = Math.sign(other - edge) || 1;
  return Array.from({ length: count }, (_, index) => middle + way * (index - (count - 1) / 2) * step);
}

/* The orders fanned out around a finger. Only sums: where each order goes, and which one a finger points at. */
export interface Size {
  w: number;
  h: number;
}
export interface Box extends Size {
  x: number;
  y: number;
}
export interface Point {
  x: number;
  y: number;
}
/** How far apart two orders are, and the least that still fits a fingertip. */
const PITCH = 44,
  LEAST = 34;
/** Room above the fan for its heading, and around it. */
const HEAD = 26,
  EDGE = 6;
/** How far a finger must move before it points at anything, and how far from an order it can be. */
const STILL = 16,
  REACH = 90;

/** Places the orders in two arcs around a point, the first half to its left. The fan moves in from the edges of the screen.
    inset: how much of the left and right edge a phone keeps for its camera. */
export function layFan(at: Point, sizes: Size[], screen: Size, inset = 0): { hub: Point; boxes: Box[] } {
  const half = Math.ceil(sizes.length / 2),
    pitch = Math.max(LEAST, Math.min(PITCH, (screen.h - HEAD - 2 * EDGE) / Math.max(1, half))),
    reach = (half * pitch) / 2 + 8,
    spots = sizes.map((s, i) => {
      const left = i < half,
        rows = left ? half : sizes.length - half,
        y = ((left ? i : i - half) - (rows - 1) / 2) * pitch;
      return { ...s, left, y, x: Math.max(28, 78 * Math.sqrt(Math.max(0, 1 - (y / reach) ** 2))) };
    }),
    width = (left: boolean) => Math.max(0, ...spots.filter((s) => s.left === left).map((s) => s.x + s.w)),
    [l, r] = [width(true), width(false)],
    lo = inset + EDGE + l,
    hi = screen.w - inset - EDGE - r,
    tall = (half * pitch) / 2,
    hub = {
      x: lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, at.x)),
      y: Math.max(HEAD + EDGE + tall, Math.min(screen.h - EDGE - tall, at.y)),
    };
  return {
    hub,
    boxes: spots.map((s) => ({ x: hub.x + (s.left ? -s.x - s.w : s.x), y: hub.y + s.y - s.h / 2, w: s.w, h: s.h })),
  };
}
/** The order that a finger points at, or -1. Back where it started, it points at nothing. */
export function pointed(boxes: Box[], start: Point, now: Point): number {
  if (Math.hypot(now.x - start.x, now.y - start.y) < STILL) return -1;
  let best = -1,
    near = REACH;
  boxes.forEach((b, i) => {
    const away = Math.hypot(Math.max(b.x - now.x, 0, now.x - b.x - b.w), Math.max(b.y - now.y, 0, now.y - b.y - b.h));
    if (away < near) {
      near = away;
      best = i;
    }
  });
  return best;
}

/* Where light can reach. Plain geometry on the grid: no screen, no state. Light is only for show: what the team
   can see comes from the rules, and nothing here changes it.
   Positions are in tiles, and the middle of tile (x, y) is x + 0.5, y + 0.5. */

/** Whether light stops at this tile. */
export type Blocks = (x: number, y: number) => boolean;
export type Point = [x: number, y: number];

/** Light runs a little way into a wall, so that the wall drawn on top hides its rough edge. */
const INTO = 0.3;

/** How far light gets from (x, y) in this direction, up to max. The tile it starts on never stops it.
    into: how far it runs into what stops it. */
export function reachOf(x: number, y: number, angle: number, max: number, blocks: Blocks, into = INTO): number {
  const dx = Math.cos(angle),
    dy = Math.sin(angle),
    sx = dx < 0 ? -1 : 1,
    sy = dy < 0 ? -1 : 1,
    // How far along the ray one tile across, or one tile down, is
    ax = Math.abs(1 / dx),
    ay = Math.abs(1 / dy);
  let tx = Math.floor(x),
    ty = Math.floor(y),
    nx = (dx < 0 ? x - tx : tx + 1 - x) * ax,
    ny = (dy < 0 ? y - ty : ty + 1 - y) * ay;
  for (;;) {
    const at = Math.min(nx, ny);
    if (!(at < max)) return max;
    if (nx < ny) {
      tx += sx;
      nx += ax;
    } else {
      ty += sy;
      ny += ay;
    }
    if (blocks(tx, ty)) return Math.min(max, at + into);
  }
}
/** The outline of what a lamp at (x, y) lights: all round, or a beam of this width around an angle. In radians. */
export function pool(
  x: number,
  y: number,
  max: number,
  blocks: Blocks,
  beam?: { angle: number; width: number },
  into = INTO,
): Point[] {
  const width = beam ? beam.width : Math.PI * 2,
    from = beam ? beam.angle - width / 2 : 0,
    n = Math.max(8, Math.ceil(width / 0.035)),
    out: Point[] = beam ? [[x, y]] : [];
  for (let i = 0; i <= n; i++) {
    const a = from + (width * i) / n,
      r = reachOf(x, y, a, max, blocks, into);
    out.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  return out;
}

/** How a lamp behaves. Without one it burns steadily.
    tv: jumps with the picture. tube: a tired strip light that blinks now and then. fire: flames.
    beat: pulses about twice a second. sweep: wanders around its spot. */
export type Flicker = 'tv' | 'tube' | 'fire' | 'beat' | 'sweep';
const noise = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
/** How bright a lamp is at this moment, 0 to 1. now in milliseconds. Never more than three clear flashes a second. */
export function glow(kind: Flicker | undefined, now: number, seed = 0): number {
  const t = now / 1000 + seed * 7.3;
  if (kind === 'tv') return 0.6 + 0.4 * noise(Math.floor(t * 2.2) + seed);
  if (kind === 'tube') {
    // One double blink every few seconds
    const p = t % 5.7;
    return (p > 0.2 && p < 0.32) || (p > 0.7 && p < 0.86) ? 0.25 : 1;
  }
  if (kind === 'fire') {
    const i = Math.floor(t * 5),
      k = t * 5 - i;
    return 0.72 + 0.28 * (noise(i + seed) * (1 - k) + noise(i + 1 + seed) * k);
  }
  if (kind === 'beat') return 0.45 + 0.55 * (1 - ((t * 2) % 1)) ** 2;
  return 1;
}
/** Where a sweeping lamp points now, in tiles from its own spot. */
export const sweepAt = (now: number, seed = 0): Point => {
  const t = now / 1000 + seed * 2.1;
  return [Math.cos(t * 0.9) * 1.6, Math.sin(t * 1.3) * 1.2];
};

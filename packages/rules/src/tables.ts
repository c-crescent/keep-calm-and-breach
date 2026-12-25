/* Lookup tables for one map. Tiles are also numbered: I(tile) gives the number, P(number) the tile. */
import type { GameMap } from './map.ts';
import type { Tile } from './types.ts';

/** Used instead of Math.hypot, which may differ in the last digit from one browser to another. */
export const hyp = (x: number, y: number) => Math.sqrt(x * x + y * y);

export function createTables(M: GameMap) {
  // ---- Map tables, built once
  const { W, H, DOORS } = M,
    N = 2 * W * H,
    I = (p: Tile) => (p.f * H + p.y) * W + p.x,
    P = (i: number) => ({ f: (i / (W * H)) | 0, y: ((i / W) | 0) % H, x: i % W });
  const TILES: Tile[] = [];
  M.each((p) => TILES.push(p));
  const SHOWN: Tile[] = [];
  for (let i = 0; i < N; i++) {
    const p = P(i),
      c = M.cell(p.f, p.x, p.y);
    if (!'# '.includes(c)) SHOWN.push(p);
  }
  const doorAt = new Int8Array(N).fill(-1);
  for (const d of DOORS) doorAt[I(d)] = d.id;
  const SIDES = DOORS.map((d) => M.sides(d));
  const ZONE: (string | null)[] = new Array(N).fill(null);
  for (const p of SHOWN) ZONE[I(p)] = doorAt[I(p)] >= 0 ? null : M.room(p);
  for (const s of M.STAIRS) {
    const end = (f: number) => {
      const y = f ? s.high.at(-1)! + s.up : s.low[0] - s.up;
      return ZONE[I({ f, x: s.x[0], y })];
    };
    for (const x of s.x) {
      for (const y of s.low) ZONE[I({ f: 0, x, y })] = end(0);
      for (const y of s.high) ZONE[I({ f: 1, x, y })] = end(1);
    }
  }
  const zone = (p: Tile) => ZONE[I(p)];
  const ZT: Record<string, Tile[]> = {};
  for (const p of TILES) {
    const z = zone(p);
    if (z) (ZT[z] = ZT[z] || []).push(p);
  }
  const ZD: Record<string, number[]> = {};
  for (const d of DOORS) for (const s of SIDES[d.id]) (ZD[zone(s)!] = ZD[zone(s)!] || []).push(d.id);
  const CHOKE = new Uint8Array(N);
  for (const d of DOORS) {
    CHOKE[I(d)] = 2;
    for (const s of SIDES[d.id]) CHOKE[I(s)] = 1;
  }
  for (const p of TILES) if (M.cell(p.f, p.x, p.y) === '/') CHOKE[I(p)] = 1;
  const NEXT: [to: number, cost: number][][] = [];
  for (const p of TILES) NEXT[I(p)] = M.steps(p).map(([q, diag]) => [I(q), diag ? 7 : 5]);
  const near = (a: Tile, b: Tile) => a.f === b.f && Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;
  const dist = (a: Tile, b: Tile) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2) + (a.f === b.f ? 0 : 4);
  const same = (a: Tile, b: Tile) => a.x === b.x && a.y === b.y && a.f === b.f;
  const at = (p: Tile) => ({ f: p.f, x: p.x, y: p.y });
  return {
    M,
    W,
    H,
    DOORS,
    N,
    I,
    P,
    TILES,
    SHOWN,
    doorAt,
    SIDES,
    ZONE,
    zone,
    ZT,
    ZD,
    CHOKE,
    NEXT,
    near,
    dist,
    same,
    at,
  };
}

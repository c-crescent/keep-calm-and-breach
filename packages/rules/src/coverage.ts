import type { Officer, State, Tile } from './types.ts';
import type { Paths, Sight, Tables } from './world.ts';

interface Post {
  g: number;
  i: number;
  t: Tile;
  fx: number;
  fy: number;
  sees: number[];
}

export function createCoverage(w: Tables & Sight & Paths) {
  const { CHOKE, I, M, NEXT, P, SIDES, ZT, doorAt, field, inSight, near, zone } = w;

  // ---- Covering a room. What one pair of eyes adds is counted tile by tile: ways in matter most, then the room, then what shows through open doors.
  // Sixteen directions, written out because sine and cosine may differ in the last digit from one browser to another
  const DIRS = [
    [100, 0],
    [92, 38],
    [71, 71],
    [38, 92],
    [0, 100],
    [-38, 92],
    [-71, 71],
    [-92, 38],
    [-100, 0],
    [-92, -38],
    [-71, -71],
    [-38, -92],
    [0, -100],
    [38, -92],
    [71, -71],
    [92, -38],
  ].map(([fx, fy]) => ({ fx, fy }));
  const worth = (S: State, z: string, p: Tile) => {
    const d = doorAt[I(p)];
    if (d >= 0) return SIDES[d].some((q) => zone(q) === z) ? (S.doors[d].wedged ? 1 : 4) : 0.3;
    return zone(p) !== z ? 0.3 : (NEXT[I(p)] || []).some(([j]) => P(j).f !== p.f) ? 3 : 1;
  };
  // Where a team should stand and look so that together they see the most of a room. fixed: officers who are there but not moving.
  function coverage(S: State, z: string, team: Officer[], fixed: Officer[], free: (t: Tile) => boolean) {
    const taken = new Map<number, Tile>(),
      seen = new Map<number, number>(),
      plan: Record<string, Post> = {},
      add = (l: number[], n: number) => {
        for (const i of l) seen.set(i, (seen.get(i) || 0) + n);
      },
      value = new Map<number, number>();
    const views = (tile: Tile) => {
      const v = inSight(S, tile);
      for (const p of v) if (!value.has(I(p))) value.set(I(p), worth(S, z, p));
      return DIRS.map((d) => ({ ...d, sees: v.filter((p) => M.inCone({ ...tile, ...d }, p)).map(I) }));
    };
    for (const q of fixed)
      add(
        inSight(S, q)
          .filter((p) => M.inCone(q, p))
          .map(I),
        1,
      );
    let spots = ZT[z].filter((t) => CHOKE[I(t)] < 1 && free(t));
    if (spots.length < team.length) spots = ZT[z].filter((t) => CHOKE[I(t)] < 2 && free(t));
    const all = spots.map((t) => ({ t, i: I(t), views: views(t) }));
    for (let pass = 0; pass < 3; pass++)
      for (const o of team) {
        const was = plan[o.id],
          F = field(S, o, 'o');
        let b: Post | null = null;
        if (was) {
          add(was.sees, -1);
          taken.delete(was.i);
        }
        for (const { t, i, views } of all) {
          if (taken.has(i) || F.D[i] > 60) continue;
          const cost = (F.D[i] / 5) * 0.4 + ([...taken.values()].some((u) => near(u, t)) ? 1.5 : 0);
          for (const v of views) {
            let g = -cost;
            for (const j of v.sees) g += value.get(j)! * (seen.get(j)! > 0 ? 0.1 : 1);
            if (!b || g > b.g + 1e-9) b = { g, i, t, fx: v.fx, fy: v.fy, sees: v.sees };
          }
        }
        if (b) {
          plan[o.id] = b;
          taken.set(b.i, b.t);
          add(b.sees, 1);
        }
      }
    return plan;
  }
  return { DIRS, worth, coverage };
}

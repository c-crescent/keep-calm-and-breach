import type { State, Tile, Walker } from './types.ts';
import type { Tables } from './world.ts';

/** Distance to every tile in fifths of a metre, and the tile you come from. */
interface Field {
  D: Int32Array;
  Q: Int32Array;
}

export function createPaths(w: Tables) {
  const { I, N, NEXT, P, SIDES, ZONE, doorAt } = w;

  // ---- Walking distance from a tile to everywhere. kind: 'o' officers, 's' suspects and civilians, 'n' how far sound carries.
  const FIELDS = new Map<string, Field>();
  function field(S: State, src: Tile, kind: Walker) {
    let o = 0,
      k = 0,
      w = 0;
    for (const d of S.doors) {
      if (d.open) o |= 1 << d.id;
      if (d.knowLock && d.locked) k |= 1 << d.id;
      if (d.wedged) w |= 1 << d.id;
    }
    const key = kind + I(src) + '|' + o + '|' + (kind === 'o' ? k : 0) + '|' + w;
    let F = FIELDS.get(key);
    if (F) return F;
    if (FIELDS.size > 3000) FIELDS.clear();
    const D = new Int32Array(N).fill(1e9),
      Q = new Int32Array(N).fill(-1),
      B: number[][] = [[I(src)]];
    D[I(src)] = 0;
    for (let c = 0; c < B.length; c++) {
      if (!B[c]) continue;
      for (const i of B[c]) {
        if (D[i] !== c) continue;
        for (const [j, cost] of NEXT[i]) {
          if (kind === 's' && ZONE[j] === 'Outside') continue;
          const d = doorAt[j];
          let n = c + cost;
          if (d >= 0 && !((o >> d) & 1))
            n +=
              kind === 'n'
                ? 15
                : (w >> d) & 1
                  ? kind === 'o'
                    ? 40
                    : 400
                  : kind === 'o'
                    ? (k >> d) & 1
                      ? 45
                      : 12
                    : 8;
          if (n < D[j]) {
            D[j] = n;
            Q[j] = i;
            (B[n] = B[n] || []).push(j);
          }
        }
      }
    }
    F = { D, Q };
    FIELDS.set(key, F);
    return F;
  }
  function path(S: State, a: Tile, b: Tile, kind: Walker = 'o') {
    const F = field(S, a, kind);
    if (F.D[I(b)] >= 1e9) return null;
    const out: Tile[] = [];
    let k = I(b);
    const s = I(a);
    while (k !== s) {
      out.unshift(P(k));
      k = F.Q[k];
    }
    return out;
  }
  const far = (S: State, a: Tile, b: Tile, kind: Walker = 'o') => field(S, a, kind).D[I(b)] / 5;
  /** Which side of a door someone would reach first: an index into SIDES[door]. */
  const sideOf = (S: State, o: Tile, d: number) => {
    const [a, b] = SIDES[d],
      F = field(S, o, 'o');
    return F.D[I(a)] <= F.D[I(b)] ? 0 : 1;
  };
  return { field, path, far, sideOf };
}

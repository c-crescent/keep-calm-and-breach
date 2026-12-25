import type { Officer, Pose, State, Tile } from './types.ts';
import { able } from './people.ts';
import type { Tables } from './world.ts';

export function createSight(w: Tables) {
  const { DOORS, I, M, N, SHOWN, SIDES, dist, zone } = w;

  // ---- Sight. LOS holds, for two tiles, which doors must be open (as an index into SETS), or -1 when a wall is in the way.
  // Few lines cross the same doors, so there are far fewer sets than lines, and a map can have any number of doors.
  const LOS = new Int32Array(N * N).fill(-2),
    SETS: number[][] = [[]],
    setOf = new Map<string, number>([['', 0]]);
  function los(a: Tile, b: Tile) {
    const k = I(a) * N + I(b);
    if (LOS[k] !== -2) return LOS[k];
    const ids = new Set<number>(),
      t = M.sight(a, b, (d: { id: number }) => !!ids.add(d.id));
    let set = -1;
    if (t) {
      const list = [...ids].sort((x, y) => x - y),
        name = list.join();
      set = setOf.get(name) ?? SETS.push(list) - 1;
      setOf.set(name, set);
    }
    return (LOS[k] = LOS[I(b) * N + I(a)] = set);
  }
  const inSight = (S: State, from: Tile) => {
    const clear = passable(S);
    return SHOWN.filter((p) => clear(los(from, p)));
  };
  /** For many lines at once: tells whether every door on a line is open now. */
  const passable = (S: State) => {
    const known: boolean[] = [true];
    return (set: number) => set >= 0 && (known[set] ??= SETS[set].every((d) => S.doors[d].open));
  };
  const clearLine = (S: State, a: Tile, b: Tile) => {
    const m = los(a, b);
    return m >= 0 && SETS[m].every((d) => S.doors[d].open);
  };
  /** Whether the line is clear once the doors in ids are open. */
  const lineIf = (a: Tile, b: Tile, ids: number[]) => {
    const m = los(a, b);
    return m >= 0 && SETS[m].every((d) => ids.includes(d) || DOORS[d].kind === 'arch');
  };
  const tilesTo = (a: Tile, b: Tile) => M.sight(a, b, () => true) || [];
  const sees = (S: State, e: Pose, p: Tile) => M.inCone(e, p) && clearLine(S, e, p);
  const camSees = (S: State, o: Officer, p: Tile) => {
    const [d, i] = o.cam!,
      eye = SIDES[d][i];
    return (
      zone(p) === zone(eye) &&
      (dist(eye, p) < 1.1 || M.inCone({ ...eye, fx: eye.x - DOORS[d].x, fy: eye.y - DOORS[d].y }, p)) &&
      clearLine(S, eye, p)
    );
  };
  const eyesOn = (S: State, o: Officer, p: Tile) => able(o) && (sees(S, o, p) || (o.cam && camSees(S, o, p)));
  const squadSees = (S: State, p: Tile) => S.officers.some((o) => eyesOn(S, o, p));
  function visible(S: State) {
    const out = new Uint8Array(N),
      clear = passable(S);
    for (const o of S.officers) {
      if (!able(o)) continue;
      const k = I(o) * N;
      for (const p of SHOWN) {
        const i = I(p);
        if (out[i]) continue;
        let l = LOS[k + i];
        if (l === -2) l = los(o, p);
        if (clear(l) && M.inCone(o, p)) out[i] = 1;
        else if (o.cam && camSees(S, o, p)) out[i] = 1;
      }
    }
    return out;
  }
  return { los, clearLine, lineIf, tilesTo, sees, camSees, eyesOn, squadSees, visible, inSight };
}

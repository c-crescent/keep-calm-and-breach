import type { Officer, Pose, State, Tile } from './types.ts';
import { GEAR } from './numbers.ts';
import { able } from './people.ts';
import type { Tables } from './world.ts';

export function createSight(w: Tables) {
  const { DOORS, I, M, N, P, SHOWN, SIDES, dist, zone } = w;

  // ---- Sight. LOS holds, for two tiles, which doors must be open (as an index into SETS), or -1 when a wall is in the way.
  // Few lines cross the same doors, so there are far fewer sets than lines, and a map can have any number of doors.
  const LOS = new Int32Array(N * N).fill(-2),
    SETS: number[][] = [[]],
    setOf = new Map<string, number>([['', 0]]);
  function doorsOn(line: (open: (d: { id: number }) => boolean) => Tile[] | null) {
    const ids = new Set<number>();
    if (!line((d) => !!ids.add(d.id))) return -1;
    const list = [...ids].sort((x, y) => x - y),
      name = list.join(),
      set = setOf.get(name) ?? SETS.push(list) - 1;
    setOf.set(name, set);
    return set;
  }
  function los(a: Tile, b: Tile) {
    const k = I(a) * N + I(b);
    if (LOS[k] !== -2) return LOS[k];
    return (LOS[k] = LOS[I(b) * N + I(a)] = doorsOn((open) => M.sight(a, b, open)));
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
  /** Whether nothing solid lies between: walls and shut doors. For what spreads, flies or goes off, smoke or not. */
  const reaches = (S: State, a: Tile, b: Tile) => {
    const m = los(a, b);
    return m >= 0 && SETS[m].every((d) => S.doors[d].open);
  };
  const { radius } = GEAR.smoke;
  const inSmoke = (S: State, p: Tile) =>
    !!S.smoke?.some((c) => c.f === p.f && dist(c, p) <= radius && reaches(S, c, p));
  /** Whether smoke hides two tiles from each other. Those right beside each other still see one another. */
  function veiled(S: State, a: Tile, b: Tile) {
    if (!S.smoke?.length || (a.f === b.f && dist(a, b) < 1.5)) return false;
    // Most lines pass nowhere near a cloud
    const near = S.smoke.some(
      (c) =>
        (a.f !== b.f || c.f === a.f) &&
        c.x >= Math.min(a.x, b.x) - radius &&
        c.x <= Math.max(a.x, b.x) + radius &&
        c.y >= Math.min(a.y, b.y) - radius &&
        c.y <= Math.max(a.y, b.y) + radius,
    );
    return near && [a, ...tilesTo(a, b)].some((p) => inSmoke(S, p));
  }
  /** Whether one of these can see or aim at the other, as far as walls, doors and smoke go. */
  const clearLine = (S: State, a: Tile, b: Tile) => reaches(S, a, b) && !veiled(S, a, b);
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
  /** What the corner mirror shows: what its holder would see from the tile it is held over, but not as far. */
  const peekSees = (S: State, o: Officer, p: Tile) => dist(o.peek!, p) <= GEAR.mirror.reach && sees(S, o.peek!, p);
  const eyesOn = (S: State, o: Officer, p: Tile) =>
    able(o) && (sees(S, o, p) || (o.cam && camSees(S, o, p)) || (o.peek && peekSees(S, o, p)));
  /** Whether smoke lies on a watcher's line to this tile. */
  const smoked = (S: State, q: { x: number; y: number }, p: Tile) =>
    !!S.smoke?.length && tilesTo({ f: p.f, x: q.x, y: q.y }, p).some((t) => inSmoke(S, t));
  // What each watcher outside could see, by the number of the tile, and the doors that must be open for it
  const WATCH = M.WATCHERS.map((q) => {
    const tiles = new Map<number, number>();
    for (const p of SHOWN) {
      const set = doorsOn((open) => M.watched(q, p, open));
      if (set >= 0) tiles.set(I(p), set);
    }
    return { ...q, tiles };
  });
  /** The watcher outside who sees this tile now, if there is one. */
  const watcherOf = (S: State, p: Tile) =>
    WATCH.find((q) => {
      const set = q.tiles.get(I(p));
      return set !== undefined && SETS[set].every((d) => S.doors[d].open) && !smoked(S, q, p);
    });
  /** What a thrown camera shows: everything near it, all round. */
  const camOn = (S: State, c: Tile, p: Tile) => c.f === p.f && dist(c, p) <= GEAR.throwcam.reach && clearLine(S, c, p);
  const squadSees = (S: State, p: Tile) =>
    S.officers.some((o) => eyesOn(S, o, p)) || !!watcherOf(S, p) || !!S.cams?.some((c) => camOn(S, c, p));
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
        if (clear(l) && M.inCone(o, p) && !veiled(S, o, p)) out[i] = 1;
        else if (o.cam && camSees(S, o, p)) out[i] = 1;
        else if (o.peek && peekSees(S, o, p)) out[i] = 1;
      }
    }
    for (const c of S.cams || []) for (const p of SHOWN) if (camOn(S, c, p)) out[I(p)] = 1;
    for (const q of WATCH) for (const [i, set] of q.tiles) if (clear(set) && !smoked(S, q, P(i))) out[i] = 1;
    return out;
  }
  return {
    los,
    WATCH,
    watcherOf,
    reaches,
    inSmoke,
    clearLine,
    lineIf,
    tilesTo,
    sees,
    camSees,
    peekSees,
    eyesOn,
    squadSees,
    visible,
    inSight,
  };
}

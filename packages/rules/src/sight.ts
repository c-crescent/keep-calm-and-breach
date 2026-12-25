import type { Officer, Pose, State, Tile } from './types.ts';
import { able } from './people.ts';
import type { Tables } from './world.ts';

export function createSight(w: Tables) {
  const { DOORS, I, M, N, SHOWN, SIDES, dist, zone } = w;

  // ---- Sight. LOS holds, for two tiles, which doors must be open (as bits), or -1 when a wall is in the way.
  const LOS = new Int32Array(N * N).fill(-2);
  function los(a: Tile, b: Tile) {
    const k = I(a) * N + I(b);
    if (LOS[k] !== -2) return LOS[k];
    let m = 0;
    const t = M.sight(a, b, (d: { id: number }) => {
      m |= 1 << d.id;
      return true;
    });
    return (LOS[k] = LOS[I(b) * N + I(a)] = t ? m : -1);
  }
  const inSight = (S: State, from: Tile) => {
    const m = openMask(S),
      out: Tile[] = [];
    for (const p of SHOWN) {
      const l = los(from, p);
      if (l >= 0 && !(l & ~m)) out.push(p);
    }
    return out;
  };
  const openMask = (S: State) => {
    let m = 0;
    for (const d of S.doors) if (d.open) m |= 1 << d.id;
    return m;
  };
  const clearLine = (S: State, a: Tile, b: Tile) => {
    const m = los(a, b);
    return m >= 0 && S.doors.every((d) => d.open || !((m >> d.id) & 1));
  };
  const lineIf = (a: Tile, b: Tile, ids: number[]) => {
    const m = los(a, b);
    let ok = 0;
    for (const i of ids) ok |= 1 << i;
    return m >= 0 && !(m & ~ok & ~ARCH);
  };
  let ARCH = 0;
  for (const d of DOORS) if (d.kind === 'arch') ARCH |= 1 << d.id;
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
      m = openMask(S);
    for (const o of S.officers) {
      if (!able(o)) continue;
      const k = I(o) * N;
      for (const p of SHOWN) {
        const i = I(p);
        if (out[i]) continue;
        let l = LOS[k + i];
        if (l === -2) l = los(o, p);
        if (l >= 0 && !(l & ~m) && M.inCone(o, p)) out[i] = 1;
        else if (o.cam && camSees(S, o, p)) out[i] = 1;
      }
    }
    return out;
  }
  return { LOS, los, openMask, clearLine, lineIf, ARCH, tilesTo, sees, camSees, eyesOn, squadSees, visible, inSight };
}

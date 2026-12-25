/* The map's own goals during a turn: finding things, the witness's walk out, and the bomb. */
import { capital, handsUp, out, secured } from '../people.ts';
import type { Civilian, GoalState, Tile, Want } from '../types.ts';
import type { World } from '../world.ts';
import { WARNINGS } from './outside.ts';
import type { Goals, Turn } from './turn.ts';

export function createGoals(w: World, ctx: Turn): Goals {
  const { DOORS, I, M, N, NEXT, P, SIDES, at, clearLine, doorAt, squadSees, zone } = w,
    { S, face, frames, name, say, whoAt } = ctx,
    goals = S.goals || [];

  function progress() {
    if (!goals.length) return;
    const eyes = frames.at(-1)!.vis;
    for (const g of goals) {
      if (g.end) continue;
      if (g.at && !g.found && eyes[I(g.at)]) {
        g.found = 1;
        say('found', g.at, capital(g.name) + ' is here');
      }
      if (g.kind === 'arrest') {
        const s = S.suspects.find((q) => q.id === g.who)!;
        if (s.mode === 'cuffed') {
          g.end = 'done';
          say('goal', s, name(s) + ' is in custody');
        } else if (s.hp <= 0) {
          g.end = 'lost';
          say('goal', s, name(s) + ' was not taken alive', squadSees(S, s));
        }
      }
      if (g.kind === 'witness') {
        const c = S.civs.find((q) => q.id === g.who)!;
        if (c.hp <= 0) g.end = 'lost';
        else if (c.mode === 'leaving') g.found = 1;
      }
    }
    if (!S.unlooked) return;
    const rooms = S.unlooked;
    for (const z of Object.keys(rooms)) {
      const left = rooms[z].filter((i) => !eyes[i]);
      if (left.length && !Object.values(S.sweeps).some((q) => q.zone === z && q.done)) rooms[z] = left;
      else delete rooms[z];
    }
  }

  /** Rooms the witness won't walk into: not looked over yet, or with a suspect in them as far as anyone knows. */
  function unsafe(): Set<string> {
    if (S.suspects.every(secured)) return new Set();
    const l = new Set(Object.keys(S.unlooked || {}));
    for (const s of S.suspects) {
      const k = S.known[s.id],
        z = k && !k.gone && !['down', 'checked', 'cuffed'].includes(k.look) && zone(k);
      if (z) l.add(z);
    }
    return l;
  }
  const exits = (() => {
    const g = M.GOALS.find((q) => q.kind === 'witness'),
      given = g?.kind === 'witness' && g.exits,
      tiles: Tile[] = given
        ? given.map(([f, x, y]) => ({ f, x, y }))
        : DOORS.filter((d) => d.kind === 'outside')
            .flatMap((d) => SIDES[d.id])
            .filter((p) => zone(p) === 'Outside');
    return new Set(tiles.map(I));
  })();
  /** The shortest way out that avoids these rooms, or null. */
  function wayOut(c: Tile, avoid: Set<string>): Tile[] | null {
    const D = new Int32Array(N).fill(1e9),
      Q = new Int32Array(N).fill(-1),
      B: number[][] = [[I(c)]],
      own = zone(c);
    D[I(c)] = 0;
    for (let n = 0; n < B.length; n++)
      for (const i of B[n] || []) {
        if (D[i] !== n) continue;
        if (exits.has(i)) {
          const way: Tile[] = [];
          for (let k = i; k !== I(c); k = Q[k]) way.unshift(P(k));
          return way;
        }
        for (const [j, cost] of NEXT[i]) {
          const z = zone(P(j)),
            door = S.doors[doorAt[j]];
          if (z && z !== own && avoid.has(z)) continue;
          if (door && !door.open && (door.wedged || (door.locked && DOORS[door.id].kind === 'steel'))) continue;
          const far = n + cost + (door && !door.open ? 8 : 0);
          if (far < D[j]) {
            D[j] = far;
            Q[j] = i;
            (B[far] ||= []).push(j);
          }
        }
      }
    return null;
  }
  function tell(g: GoalState, c: Civilian, way: Tile[] | null, avoid: Set<string>) {
    const block = way
      ? undefined
      : wayOut(c, new Set())
          ?.map(zone)
          .find((z) => z && avoid.has(z));
    if (g.way === !!way && g.needs === (block || undefined)) return;
    if (g.way !== !!way)
      say('witness', c, way ? name(c) + ' is walking out' : name(c) + ' waits until the way out is clear');
    g.way = !!way;
    if (block) g.needs = block;
    else delete g.needs;
  }
  function leave(c: Civilian, wants: Want[]) {
    const g = goals.find((q) => q.who === c.id);
    if (!g || c.mv) return;
    c.comply = 1;
    // Nobody walks past a gun
    if (S.suspects.some((s) => !out(s) && !handsUp(s) && clearLine(S, s, c))) return;
    if (!g.way && g.way !== undefined && ctx.tick % 10) return;
    const avoid = unsafe(),
      way = wayOut(c, avoid);
    tell(g, c, way, avoid);
    if (!way) return;
    if (!way.length) {
      c.mode = 'secured';
      g.end = 'done';
      say('goal', c, name(c) + ' is out of the building');
      return;
    }
    const n = way[0],
      D = S.doors[doorAt[I(n)]];
    if (D && !D.open) {
      face(c, D);
      c.work = (c.work || 0) + 1;
      if (c.work > 7) {
        c.work = 0;
        ctx.openDoor(D, c, 'open');
      }
      return;
    }
    if (!whoAt(n, c)) {
      c.wait = 0;
      wants.push({ e: c, to: at(n) });
      return;
    }
    // People stand aside to let them through
    c.wait = (c.wait || 0) + 1;
    if (c.wait <= 4) return;
    for (let i = 1; i < Math.min(6, way.length); i++) {
      const shut = S.doors[doorAt[I(way[i])]];
      if (shut && !shut.open) return;
      if (!whoAt(way[i], c)) {
        c.wait = 0;
        wants.push({ e: c, to: way[i], via: way.slice(0, i) });
        return;
      }
    }
  }

  function countdown() {
    for (const g of goals) {
      if (g.kind !== 'bomb' || g.end) continue;
      const left = g.last! - S.turn,
        me = S.officers.find((o) => o.id === S.player)!;
      if (left <= 0) {
        g.end = 'lost';
        say('bomb', g.at!, capital(g.name) + ' goes off');
      } else if (WARNINGS[left]) say('clock', at(me), WARNINGS[left] + ' left until ' + g.name + ' goes off');
    }
  }
  return { progress, leave, countdown };
}

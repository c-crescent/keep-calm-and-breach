import { expect, test } from 'vitest';
import type { CommandKind } from '../src/types.ts';
import { E, orders } from '../tools/play.ts';
import { around, calm, put } from './scene.ts';

const SHUT: CommandKind[] = ['stack', 'open', 'bang', 'kick', 'blow', 'camera', 'listen', 'draw', 'wedge'],
  ARCH: CommandKind[] = ['stack', 'clear', 'bangin'];

for (const d of E.DOORS)
  test(d.name + ': every order works from both sides', () => {
    for (const side of [0, 1])
      for (const k of d.kind === 'arch' ? ARCH : SHUT) {
        const from = E.SIDES[d.id][side],
          to = E.zone(E.SIDES[d.id][1 - side])!,
          near = around(from);
        // Rooms too small to hold the whole team are entered from the other side only
        if (['Box room', 'Cupboard'].includes(E.zone(from)!) || near.length < 7 || to === 'Outside') continue;
        let S = calm(E.newMission(5));
        const s = S.suspects[0],
          hide = (f: number) => put(s, f ? { f, x: 15, y: 15 } : { f, x: 15, y: 8 });
        hide(E.zone(from) === 'Outside' || from.f === 0 ? 1 : 0);
        if (E.zone(s) === to) hide(1 - s.f);
        for (const c of S.civs) c.mode = 'secured';
        S.officers.forEach((o, i) => put(o, near[1 + i]));
        for (let t = 0; t < 5; t++) {
          S = E.resolveTurn(S, orders(S, [], t ? null : { k, d: d.id })).state;
          S.suspects[0].stun = 1e6;
        }
        const label = k + ' from ' + E.zone(from);
        if (['open', 'bang', 'kick', 'blow', 'clear', 'bangin'].includes(k)) {
          expect(S.doors[d.id].open, label).toBe(true);
          expect(S.task.blue, label).toBe(to + ' clear');
        }
        if (k === 'wedge') expect(S.doors[d.id].wedged, label).toBe(true);
        if (k === 'camera') expect(S.doors[d.id].knowTrap, label).toBe(true);
        for (const o of S.officers.slice(1))
          expect(E.CHOKE[E.I(o)] < 2 || !!o.mv, `${label}: officer ${o.n} stopped in a doorway`).toBe(true);
      }
  });

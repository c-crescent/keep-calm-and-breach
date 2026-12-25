import { expect, test } from 'vitest';
import type { State } from '../src/types.ts';
import { E, play, type Way } from '../tools/play.ts';

const WAYS: Way[] = ['open', 'bang', 'kick', 'blow'],
  over: (State['over'] | 'team lost' | 'cut short')[] = [];

for (const [i, way] of WAYS.entries())
  test(`30 whole missions, those entered with ${way}: nobody stuck, overlapping or shot without cause`, () => {
    for (let seed = 100 + i; seed < 130; seed += 4) {
      const waiting: Record<string, number> = {};
      const S = play(seed, way, 'justified', 120, ({ state, frames, log }, _, t) => {
        const at = `seed ${seed}, turn ${t + 1}`,
          up = [...state.officers, ...state.suspects, ...state.civs].filter(
            (p) => p.hp > 0 && p.mode !== 'cuffed' && p.mode !== 'secured',
          );
        expect(new Set(up.map(E.I)).size, at + ': two on one tile').toBe(up.length);
        expect(
          up.filter((p) => E.M.solid(p.f, p.x, p.y)),
          at + ': in a wall',
        ).toEqual([]);
        expect(state.stats.bad, at).toBe(0);
        expect(
          log.filter((e) => e.type === 'stray' && /from (Officer|The lead officer)/.test(e.text!)),
          at,
        ).toEqual([]);
        for (const f of frames)
          for (const o of f.officers) {
            waiting[o.id] = o.act === 'queue' ? (waiting[o.id] || 0) + 1 : 0;
            if (waiting[o.id] >= 60) throw Error(`${at}: ${o.id} waits at ${[o.f, o.x, o.y]}`);
          }
      });
      // The plain player's own officer never moves, so once the other four are down nothing more can happen
      const alone = S.officers.every((o) => o.hp <= 0 || o.id === S.player);
      over.push(S.over || (alone ? 'team lost' : 'cut short'));
    }
  });
test('nearly all of those missions came to an end', () => {
  expect(over).toHaveLength(30);
  expect(over.filter((o) => o === 'cut short').length).toBeLessThan(2);
  expect(over.filter((o) => o === 'won').length).toBeGreaterThan(24);
});

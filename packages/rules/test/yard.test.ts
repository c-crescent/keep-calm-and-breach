/* The shipping yard: three ways in that each have to work, the sniper over the main lane, and the two pieces of equipment
   that came with it. */
import { expect, test } from 'vitest';
import { loadoutOf } from '../src/gear.ts';
import { yard } from '../src/maps/yard.ts';
import { createRules } from '../src/rules.ts';
import type { State } from '../src/types.ts';
import { orders, play } from '../tools/play.ts';

const Y = createRules(yard);

test.each(yard.SPAWNS.squad.map((s, i) => [s.name, i] as const))(
  'it can be won going in from the %s alone',
  (_, start) => {
    // The plain player loses now and then. One win is enough to show that every room can be got to from here
    const won = [1, 2, 3, 4].some((seed) => play(seed, 'open', 'justified', 300, undefined, Y, start).over === 'won');
    expect(won).toBe(true);
  },
  120_000,
);

test('no suspect starts in view of a way in', () => {
  const S = Y.newMission(1),
    at = ([f, x, y]: [number, number, number]) => ({ f, x, y });
  for (const way of yard.SPAWNS.squad)
    expect(
      yard.SPAWNS.suspects.filter((s) => way.at.some((p) => Y.clearLine(S, at(p), at(s)))),
      way.name,
    ).toEqual([]);
});

test('the crane sniper covers the main lane, and containers stand in the way of the rest', () => {
  const S = Y.newMission(1);
  expect(Y.watcherOf(S, { f: 0, x: 20, y: 15 })?.name).toBe('Crane sniper');
  // Another lane, and inside the office
  expect(Y.watcherOf(S, { f: 0, x: 20, y: 10 })).toBeUndefined();
  expect(Y.watcherOf(S, { f: 0, x: 8, y: 25 })).toBeUndefined();
});

/** A team with a camera each, and nobody else about. */
const quiet = (): State => {
  const gear = Array.from({ length: 5 }, () => ({ ...loadoutOf('assault'), items: ['throwcam' as const] })),
    S = Y.newMission(1, { gear });
  for (const s of S.suspects) s.hp = 0;
  S.suspects[0].hp = 2;
  Object.assign(S.suspects[0], { f: 1, x: 9, y: 25 });
  return S;
};

test('a thrown camera shows the team what lies round it, all round', () => {
  const S = quiet(),
    to = { f: 0, x: 11, y: 24 },
    behind = { f: 0, x: 8, y: 30 };
  expect(Y.squadSees(S, behind)).toBe(false);
  const r = Y.resolveTurn(S, orders(S, [{ k: 'throwcam', to: behind }]));
  expect(r.state.cams).toEqual([behind]);
  expect(r.state.officers[0].throwcam).toBe(0);
  expect(Y.squadSees(r.state, { f: 0, x: 6, y: 29 })).toBe(true);
  expect(Y.squadSees(r.state, to)).toBe(false);
});

test('someone calm who sees a camera close by may break it', () => {
  let broken = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const S = quiet();
    S.seed = seed;
    // In the office, with the camera beside them and the team far off
    Object.assign(S.suspects[0], { f: 0, x: 8, y: 25, fx: 1, fy: 0, mode: 'calm' });
    S.cams = [{ f: 0, x: 9, y: 25 }];
    if (!Y.resolveTurn(S, orders(S)).state.cams) broken++;
  }
  expect(broken).toBeGreaterThan(0);
  expect(broken).toBeLessThan(30);
});

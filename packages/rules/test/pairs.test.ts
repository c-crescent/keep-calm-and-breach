import { expect, test } from 'vitest';
import type { CommandKind, State, Step } from '../src/types.ts';
import { doorId, E, orders } from '../tools/play.ts';
import { calm, put } from './scene.ts';

const FRONT = 0;
/** Both pairs stand ready at the front door, waiting for the mark. */
function ready(k: CommandKind, blue = FRONT, green = FRONT): State {
  let S = calm(E.newMission(3));
  for (let t = 0; t < 2; t++)
    S = E.resolveTurn(S, {
      ...orders(S, []),
      cmd: t ? {} : { blue: { k, d: blue, mark: true, g: 1 }, green: { k, d: green, mark: true, g: 2 } },
    }).state;
  return S;
}
const inside = (S: State, el: string) => S.officers.filter((o) => o.el === el && E.zone(o) !== 'Outside').length;
const beside = (S: State): Step => ({
  k: 'move',
  to:
    E.posts(S, FRONT, E.sideOf(S, S.officers[0], FRONT)).find(
      (t) => E.near(t, E.DOORS[FRONT]) && !S.officers.slice(1).some((o) => E.same(o, t)),
    ) || E.SIDES[FRONT][E.sideOf(S, S.officers[0], FRONT)],
});
const go = (S: State, turns: number, plan: Step[]) => {
  const log = [];
  for (let t = 0; t < turns; t++) {
    const r = E.resolveTurn(S, orders(S, t ? null : plan));
    log.push(...r.log);
    S = r.state;
  }
  return { S, log };
};

for (const k of ['open', 'bang', 'kick'] as const)
  for (const how of ['open', 'kick'] as const)
    test(`a pair told to ${k} on the mark goes in when you ${how} their door`, () => {
      const S0 = ready(k);
      expect(S0.doors[FRONT].open).toBe(false);
      expect(inside(go(S0, 3, []).S, 'blue')).toBe(0);
      const { S, log } = go(S0, 4, [beside(S0), { k: how, d: FRONT }]);
      expect(log.filter((e) => e.type === 'mark')).toHaveLength(1);
      expect([inside(S, 'blue'), inside(S, 'green')]).toEqual([2, 2]);
      if (k === 'bang') expect(log.some((e) => e.type === 'flash')).toBe(true);
      expect(S.marks).toBe(0);
    });
test('the flashbang still goes in when you stand where they meant to throw from', () => {
  const S0 = ready('bang'),
    front = E.SIDES[FRONT][E.sideOf(S0, S0.officers[0], FRONT)],
    { S, log } = go(S0, 4, [
      { k: 'move', to: front },
      { k: 'open', d: FRONT },
    ]);
  expect(log.filter((e) => e.type === 'cant')).toEqual([]);
  expect(log.some((e) => e.type === 'flash')).toBe(true);
  expect(inside(S, 'blue') + inside(S, 'green')).toBe(4);
});
test('a pair waiting at another door keeps waiting', () => {
  const S0 = ready('open', FRONT, doorId('Garage side door')),
    { S } = go(S0, 4, [beside(S0), { k: 'open', d: FRONT }]);
  expect([inside(S, 'blue'), inside(S, 'green')]).toEqual([2, 0]);
  expect(S.doors[doorId('Garage side door')].open).toBe(false);
});

test('Stop on contact halts the whole pair, once for each suspect, and only the pair that has it on', () => {
  let S = calm(E.newMission(3));
  put(S.suspects[0], { f: 0, x: 12, y: 9 });
  S.doors[FRONT].open = S.doors[FRONT].seen = true;
  S.officers.forEach((o, i) => put(o, { f: 0, x: [16, 14, 13, 15, 16][i], y: [18, 17, 17, 17, 17][i] }));
  const run = (blueStops: boolean) => {
    let T = S,
      stops: string[] = [];
    const firstTurn: string[][] = [];
    for (let t = 0; t < 4; t++) {
      const o = orders(T, [], t ? null : { blue: { k: 'clear', d: FRONT } });
      for (const q of T.officers) o.officers[q.id].stop = blueStops && q.el === 'blue';
      const r = E.resolveTurn(T, o);
      stops = stops.concat(r.log.filter((e) => e.type === 'stop').map((e) => e.who!));
      firstTurn.push(r.state.officers.filter((q) => q.halt).map((q) => q.id));
      T = r.state;
    }
    return { stops, halted: firstTurn, T };
  };
  const off = run(false),
    on = run(true);
  expect(off.stops).toEqual([]);
  expect(on.stops).toHaveLength(1);
  expect(on.halted.filter((h) => h.length)).toEqual([['o2', 'o3']]);
  // They carry on afterwards, and nobody stopped in the doorway
  expect(inside(on.T, 'blue')).toBe(2);
});

test("in aggressive mode, officers' misses hit hostages near the line of fire far more often than teammates' or suspects' do", () => {
  let hits = 0,
    missed = 0,
    justified = 0;
  for (let seed = 0; seed < 150; seed++)
    for (const mode of ['aggressive', 'justified'] as const) {
      const S = calm(E.newMission(seed)),
        [me] = S.officers;
      put(me, { f: 0, x: 3, y: 14 });
      Object.assign(me, { fx: 1, fy: 0, weapon: 'pistol' });
      S.officers.slice(1).forEach((o, i) => put(o, { f: 0, x: 11 + i, y: 18 }));
      Object.assign(put(S.suspects[0], { f: 0, x: 8, y: 14 }), { stun: 0, mode: 'fight', hp: 9, aim: -99 });
      S.civs.forEach((c, i) => put(c, i ? { f: 1, x: 3 + i, y: 7 } : { f: 0, x: 9, y: 13 }));
      const { log } = E.resolveTurn(S, orders(S, [], null, mode));
      const misses = log.filter((e) => e.type === 'shot' && e.off && !e.hit).length,
        strays = log.filter(
          (e) => e.type === 'stray' && /from (Officer|The lead officer).* hits Hostage/.test(e.text!),
        ).length;
      if (mode === 'justified') justified += strays;
      else {
        hits += strays;
        missed += misses;
      }
    }
  expect(missed).toBeGreaterThan(60);
  expect(hits / missed).toBeGreaterThan(0.5);
  expect(justified).toBe(0);
});

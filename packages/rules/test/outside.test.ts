// The mission clock, the wounded hostage, and those who watch from outside
import { expect, test } from 'vitest';
import { clinic } from '../src/maps/clinic.ts';
import { shop } from '../src/maps/shop.ts';
import { createRules } from '../src/rules.ts';
import type { State } from '../src/types.ts';
import { teamView } from '../src/view.ts';
import { orders } from '../tools/play.ts';
import { put } from './scene.ts';

const C = createRules(clinic),
  P = createRules(shop);
const nurse = (S: State) => S.civs.find((c) => c.wounded)!;
/** Suspects who stay where they are and do nothing, out of everyone's way. */
const still = (S: State) => {
  S.suspects.forEach((s) => Object.assign(s, { mode: 'calm', stun: 1e6 }));
  return S;
};
const pass = (R: typeof C, S: State, turns: number) => {
  let r = R.resolveTurn(S, orders(S, []));
  for (let i = 1; i < turns; i++) r = R.resolveTurn(r.state, orders(r.state, []));
  return r;
};

test('one wounded hostage waits somewhere in the health centre, and nobody in the other maps', () => {
  const rooms = new Set<string | null>();
  for (let seed = 0; seed < 30; seed++) {
    const S = C.newMission(seed);
    expect(S.civs.filter((c) => c.wounded)).toHaveLength(1);
    expect(S.civs).toHaveLength(4);
    rooms.add(C.zone(nurse(S)));
  }
  expect(rooms.size).toBeGreaterThan(3);
  expect(P.newMission(1).civs.some((c) => c.wounded)).toBe(false);
  expect(P.newMission(1).clock).toBeUndefined();
});

test('the wounded hostage dies when the last turn is over, and the mission goes on', () => {
  const S = still(C.newMission(3));
  S.clock!.last = 7;
  const before = pass(C, S, 6);
  expect(before.log.some((e) => e.type === 'clock')).toBe(false);
  expect(nurse(before.state).hp).toBe(1);
  const after = C.resolveTurn(before.state, orders(before.state, []));
  expect(nurse(after.state).hp).toBe(0);
  expect(after.state.clock!.end).toBe('dead');
  expect(after.state.over).toBeFalsy();
  expect(after.log.filter((e) => e.type === 'clock')).toHaveLength(1);
});

test('treating the wound takes four seconds and stops the clock', () => {
  const S = still(C.newMission(3)),
    n = nurse(S),
    me = S.officers.find((o) => o.id === S.player)!,
    beside = C.TILES.find((t) => t.f === n.f && C.dist(t, n) === 1 && C.zone(t) === C.zone(n))!;
  put(me, beside);
  me.mv = null;
  S.clock!.last = 1;
  const r = C.resolveTurn(S, orders(S, [{ k: 'secure', id: n.id }]));
  const acts = r.frames.filter((f) => f.officers.find((o) => o.id === S.player)!.act === 'treat').length;
  expect(acts).toBeGreaterThanOrEqual(38);
  const saved = r.state.civs.find((c) => c.id === n.id)!;
  expect([saved.mode, saved.hp, saved.wounded]).toEqual(['secured', 1, undefined]);
  expect(r.state.clock!.end).toBe('safe');
});

test('a death that nobody saw is not given away by the clock', () => {
  const S = still(C.newMission(3));
  nurse(S).hp = 0;
  const r = pass(C, S, 1);
  expect(r.state.clock!.end).toBeUndefined();
  expect(teamView(C, r.state).clock).toEqual({ last: 60 });
});

test('the screen is told the time left, and nothing about where the wounded hostage is', () => {
  const S = still(C.newMission(3)),
    v = teamView(C, S);
  expect(v.clock).toEqual({ last: 60 });
  expect(v.known[nurse(S).id]).toBeUndefined();
});

test('the camera sees into the waiting room, but not behind the reception desk', () => {
  const S = still(C.newMission(3));
  S.officers.forEach((o, i) => put(o, { f: 0, x: 0, y: 8 + i }));
  S.suspects.forEach((s) => put(s, { f: 0, x: 36, y: 12 }));
  const [open, hidden] = S.suspects;
  put(open, { f: 0, x: 8, y: 18 });
  put(hidden, { f: 0, x: 12, y: 18 });
  const r = pass(C, S, 1),
    seen = r.log.filter((e) => e.type === 'watch');
  expect(seen.map((e) => e.who)).toEqual([open.id]);
  expect(seen[0].text).toBe('Car park camera: armed suspect in the waiting room');
  const v = teamView(C, r.state, r.log);
  expect(v.known[open.id]).toBeDefined();
  expect(v.known[hidden.id]).toBeUndefined();
  // Told once, not again every turn
  expect(pass(C, r.state, 2).log.some((e) => e.type === 'watch')).toBe(false);
});

test('the snipers see through the windows of both floors of the shop, and never shoot', () => {
  const S = still(P.newMission(3));
  S.officers.forEach((o, i) => put(o, { f: 0, x: 4 + i, y: 0 }));
  S.suspects.forEach((s) => put(s, { f: 0, x: 12, y: 9 }));
  put(S.suspects[0], { f: 0, x: 14, y: 19 });
  put(S.suspects[1], { f: 1, x: 17, y: 19 });
  const r = pass(P, S, 3);
  expect(
    Object.keys(teamView(P, r.state).known)
      .filter((id) => id[0] === 's')
      .sort(),
  ).toEqual([S.suspects[0].id, S.suspects[1].id].sort());
  expect(r.log.some((e) => e.type === 'shot')).toBe(false);
  expect(r.state.suspects.every((s) => s.hp > 0)).toBe(true);
});

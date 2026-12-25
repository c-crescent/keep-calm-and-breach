import { expect, test } from 'vitest';
import { MAPS } from '../src/index.ts';
import { createHost } from '../src/host.ts';
import { house } from '../src/maps/house.ts';
import { createRules, type Rules } from '../src/rules.ts';
import { score } from '../src/score.ts';
import type { Goal, State } from '../src/types.ts';
import { believedState, teamView } from '../src/view.ts';
import { orders } from '../tools/play.ts';
import { calm, put } from './scene.ts';

const withGoals = (...GOALS: Goal[]) => createRules({ ...house, GOALS });
/** Plays turns in which nobody gets new orders. */
const run = (R: Rules, S: State, turns: number, stop: (S: State) => boolean = () => false) => {
  for (let i = 0; i < turns && !S.over && !stop(S); i++) S = R.resolveTurn(S, orders(S)).state;
  return S;
};
const free = (S: State) => {
  calm(S);
  Object.assign(S.suspects[0], { mode: 'cuffed', stun: 0 });
  return S;
};

test.each(MAPS.filter((m) => m.GOALS).map((m) => [m.id, m] as const))(
  '%s: every spot for a goal can be worked at, and is not taken by a person',
  (_, data) => {
    const R = createRules(data),
      { leader, suspects, civilians } = data.SPAWNS,
      people = [...leader, ...suspects, ...civilians].map(String),
      shut = R.newMission(1);
    for (const d of shut.doors) d.open = d.arch;
    for (const g of data.GOALS!) {
      if (g.kind === 'arrest') continue;
      expect(new Set(g.at.map(String)).size).toBe(g.at.length);
      expect(g.at.length).toBeGreaterThan(1);
      for (const [f, x, y] of g.at) {
        const p = { f, x, y },
          where = `${g.name} at ${[f, x, y]}`;
        expect(people, where).not.toContain(String([f, x, y]));
        expect(R.M.cell(f, x, y), where).toMatch(g.kind === 'witness' ? /[.]/ : /[.sc]/);
        expect(R.zone(p), where).toBeTruthy();
        expect(
          R.TILES.some((t) => R.near(t, p) && R.zone(t) === R.zone(p) && R.clearLine(shut, t, p)),
          where,
        ).toBe(true);
      }
    }
    // The same seed gives the same goals, and two people are never on one tile
    for (let seed = 0; seed < 60; seed++) {
      const S = R.newMission(seed),
        all = [...S.suspects, ...S.civs].map(R.I);
      expect(new Set(all).size).toBe(all.length);
      expect(R.newMission(seed).goals).toEqual(S.goals);
    }
  },
);

const LEDGER: Goal = { kind: 'evidence', name: 'the ledger', at: [[0, 11, 14]] };
test('evidence is hidden until somebody sees it, and bagging it is part of the mission', () => {
  const R = withGoals(LEDGER);
  let S = free(R.newMission(3));
  expect(teamView(R, S).goals[0].at).toBeUndefined();
  S = run(R, S, 1);
  expect(S.over).toBeNull();
  expect(S.clear).toBeUndefined();
  put(S.officers[0], { f: 0, x: 13, y: 14 });
  Object.assign(S.officers[0], { fx: -1, fy: 0 });
  S = run(R, S, 1);
  expect(teamView(R, S).goals[0]).toMatchObject({ at: { f: 0, x: 11, y: 14 }, found: 1 });
  const r = R.resolveTurn(S, orders(S, [{ k: 'bag', id: 'g1' }]));
  expect(r.state.goals![0].end).toBe('done');
  expect(r.state.over).toBe('won');
  // Not optional, so it brings no points of its own
  expect(score(r.state).total).toBe(100);
});
test('a pair that clears a room bags what it finds there', () => {
  const R = withGoals(LEDGER);
  let S = free(R.newMission(3));
  S.officers.forEach((o, i) => put(o, { f: 0, x: 11 + (i % 2), y: 8 + (i >> 1) }));
  S = R.resolveTurn(S, orders(S, [], { k: 'sweep', zone: 'Hall' })).state;
  S = run(R, S, 12);
  expect(S.over).toBe('won');
});
test('optional goals: the player may finish without them, and they lift the score over 100', () => {
  const R = withGoals(
    { ...LEDGER, optional: true },
    { kind: 'arrest', name: 'Dale Pike', who: 'leader', optional: true },
  );
  const S = run(R, free(R.newMission(3)), 1);
  expect(S).toMatchObject({ over: null, clear: 1 });
  expect(S.goals![1].end).toBe('done');
  S.over = 'won';
  expect(score(S)).toMatchObject({ total: 110, grade: 'A' });
  S.goals![0].end = 'done';
  expect(score(S).total).toBe(120);
});
test('a suspect with a name who dies is lost, but never costs the mission or a point', () => {
  const R = withGoals({ kind: 'arrest', name: 'Dale Pike', who: 'leader', optional: true });
  let S = free(R.newMission(3));
  Object.assign(S.suspects[0], { mode: 'fight', hp: 0 });
  S = run(R, S, 1);
  expect(S.goals![0].end).toBe('lost');
  expect(S.over).toBeNull();
  // Nobody has seen it, so nobody is told
  expect(teamView(R, S).goals[0].end).toBeUndefined();
  S.suspects[0].checked = 1;
  S = run(R, S, 1);
  expect(S.over).toBe('won');
  expect(score(S).rows.find(([t]) => t === 'Dale Pike taken alive')).toEqual(['Dale Pike taken alive', 0, 0]);
});

const BOMB: Goal = { kind: 'bomb', name: 'the bomb', turns: 4, at: [[0, 11, 14]] };
test('a bomb goes off after its last turn and fails the mission', () => {
  const R = withGoals(BOMB);
  let S = calm(R.newMission(3));
  S = run(R, S, 3);
  expect(S.over).toBeNull();
  S = run(R, S, 1);
  expect(S).toMatchObject({ over: 'lost', why: 'The bomb went off' });
  expect(score(S).total).toBe(0);
});
test('making a bomb safe takes a kit, and somebody else can carry on with it', () => {
  const R = withGoals({ ...BOMB, turns: 40 }),
    start = calm(R.newMission(3)),
    [a, b] = start.officers;
  put(a, { f: 0, x: 12, y: 14 });
  Object.assign(a, { fx: -1, fy: 0 });
  put(b, { f: 0, x: 12, y: 15 });
  let S = run(R, start, 1);
  expect(R.cannot(S, [S.officers[0]], 'defuse')).toBe('No bomb disposal kit');
  S = R.resolveTurn(S, orders(S, [{ k: 'defuse', id: 'g1' }])).state;
  expect(S.goals![0].t).toBeUndefined();
  for (const o of S.officers) Object.assign(o, { bombkit: 1 });
  S = R.resolveTurn(S, orders(S, [{ k: 'defuse', id: 'g1' }])).state;
  expect(S.goals![0].t).toBeGreaterThan(30);
  expect(S.goals![0].end).toBeUndefined();
  S = R.resolveTurn(S, orders(S, [], { k: 'defuse', id: 'g1' })).state;
  S = run(R, S, 1);
  expect(S.goals![0].end).toBe('done');
});

const WITNESS: Goal = {
  kind: 'witness',
  name: 'the witness',
  at: [
    [1, 11, 15],
    [1, 7, 13],
  ],
};
const reachedBy = (R: Rules) => {
  const S = calm(R.newMission(3)),
    c = S.civs.find((q) => q.name)!;
  put(S.suspects[0], { f: 0, x: 4, y: 14 }); // the living room, off the way out
  c.mode = 'leaving';
  return { S, id: c.id };
};
test('the witness stays put until the way out has been looked over, then walks out alone', () => {
  const R = withGoals(WITNESS);
  const { S: start, id } = reachedBy(R);
  let S = run(R, start, 3);
  const c = () => S.civs.find((q) => q.id === id)!,
    from = R.at(c());
  expect(S.goals![0].way).toBe(false);
  expect(S.goals![0].needs).toBeTruthy();
  for (const z of ['Landing', 'Hall', 'Box room', 'Teen bedroom']) delete S.unlooked![z];
  S = run(R, S, 25, (q) => !!q.goals![0].end);
  expect(R.same(from, c())).toBe(false);
  expect(S.goals![0].end).toBe('done');
  expect(R.zone(c())).toBe('Outside');
  expect(c().mode).toBe('secured');
  expect(S.over).toBeNull(); // one suspect is still at large
});
test('the witness goes round a room where a suspect is known to be', () => {
  const R = withGoals(WITNESS);
  const { S: start, id } = reachedBy(R);
  start.unlooked = {};
  start.known.s1 = { f: 0, x: 12, y: 9, turn: 1, look: 'armed' };
  const rooms = new Set<string | null>();
  // The officers look away, so that what they believe stands
  for (const o of start.officers) Object.assign(o, { fx: 0, fy: 1 });
  let S = start;
  for (let t = 0; t < 40 && !S.goals![0].end; t++) {
    S = R.resolveTurn(S, orders(S)).state;
    rooms.add(R.zone(S.civs.find((q) => q.id === id)!));
  }
  expect(S.goals![0].end).toBe('done');
  expect([...rooms]).not.toContain('Hall');
});
test('the witness does not walk past a gun', () => {
  const R = withGoals(WITNESS);
  const { S, id } = reachedBy(R),
    c = S.civs.find((q) => q.id === id)!;
  S.unlooked = {};
  const from = R.at(c);
  put(
    S.suspects[0],
    R.TILES.find((t) => R.near(t, c) && !R.same(t, c) && R.zone(t) === R.zone(c))!,
  );
  const after = run(R, S, 4);
  expect(
    R.same(
      after.civs.find((q) => q.id === id)!,
      from,
    ),
  ).toBe(true);
});
test('the mission fails when the witness dies', () => {
  const R = withGoals(WITNESS);
  const { S, id } = reachedBy(R);
  S.civs.find((q) => q.id === id)!.hp = 0;
  expect(run(R, S, 1)).toMatchObject({ over: 'lost', why: 'The witness is dead' });
});

test('orders for things the team has not found are dropped, and the plan of what is known holds up', async () => {
  const { checkOrders } = await import('../src/orders.ts'),
    R = withGoals(LEDGER),
    S = free(R.newMission(3)),
    asked = () =>
      checkOrders(R, S, {
        cmd: { blue: { k: 'bag', id: 'g1' } },
        officers: { o1: { plan: [{ k: 'bag', id: 'g1' }] } },
      });
  expect(asked().cmd).toEqual({});
  expect(asked().officers.o1.plan).toEqual([]);
  S.goals![0].found = 1;
  expect(asked().cmd.blue).toMatchObject({ k: 'bag', id: 'g1' });
  expect(asked().officers.o1.plan).toHaveLength(1);
  const believed = believedState(teamView(R, S));
  expect(R.resolveTurn(believed, asked(), true).state.goals).toHaveLength(1);
});
test('the player finishes through the host, which records it once and refuses it before its time', () => {
  const stored: Record<string, string> = {},
    host = createHost({
      maps: MAPS,
      everything: false,
      newSeed: () => 3,
      storage: { read: (k) => stored[k] ?? null, write: (k, v) => ((stored[k] = v), true) },
    });
  host.handle({ type: 'new', map: 'house', setup: { start: 0, gear: [] } });
  expect(host.handle({ type: 'finish', desk: null }).type).toBe('error');
  host.handle({ type: 'save', slot: 'slot', desk: null });
  const save = JSON.parse(stored.slot);
  save.state.clear = 1;
  stored.slot = JSON.stringify(save);
  host.handle({ type: 'load', slot: 'slot' });
  const r = host.handle({ type: 'finish', desk: null });
  expect(r).toMatchObject({ type: 'finished', view: { over: 'won' }, won: { after: { open: ['house', 'shop'] } } });
  expect(host.handle({ type: 'finish', desk: null }).type).toBe('error');
});

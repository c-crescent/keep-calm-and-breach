import { expect, test } from 'vitest';
import { createHost } from '../src/host.ts';
import type { State, ToHost, ToPlayer } from '../src/index.ts';
import { MAPS } from '../src/maps/index.ts';
import {
  crewOf,
  deedsOf,
  mergeService,
  noService,
  readService,
  ROSTER,
  serve,
  swapIn,
  usualCrew,
} from '../src/roster.ts';
import { readSave, writeSave } from '../src/saves.ts';
import { teamView } from '../src/view.ts';
import { E, play } from '../tools/play.ts';
import { calm, put } from './scene.ts';

const saved: Record<string, string> = {};
function table(everything = false) {
  for (const k in saved) delete saved[k];
  const make = () =>
    createHost({
      maps: MAPS,
      everything,
      storage: { read: (k) => saved[k] ?? null, write: (k, text) => ((saved[k] = text), true) },
    });
  let host = make();
  return {
    reopen: () => (host = make()),
    ask<T extends ToPlayer['type']>(type: T, msg: ToHost) {
      const answer = host.handle(msg);
      expect(answer.type, JSON.stringify(answer).slice(0, 200)).toBe(type);
      return answer as Extract<ToPlayer, { type: T }>;
    },
  };
}
/** One turn from the end, with officer 7 in your place, two arrests by B1 and a wounded G2. */
function nearlyWon(): State {
  const S = E.newMission(3);
  S.setup.crew = [7, 1, 2, 3, 5];
  S.suspects.forEach((s) => (s.mode = 'cuffed'));
  S.officers[1].arrests = 2;
  S.officers[4].hp--;
  return S;
}
const go = { type: 'orders', turn: 1, orders: { cmd: {}, officers: {} }, desk: null } as const,
  asSave = (attempt?: number) => writeSave({ state: nearlyWon(), log: [], last: null, attempt }, null);

test('a crew is five different officers of the roster, or the usual five', () => {
  expect(crewOf([7, 1, 2, 3, 5])).toEqual([7, 1, 2, 3, 5]);
  for (const nonsense of [
    null,
    'x',
    [],
    [0, 1, 2, 3],
    [0, 1, 2, 3, 3],
    [0, 1, 2, 3, ROSTER],
    [0, 1, 2, 3, 1.5],
    [0, 1, 2, 3, '4'],
  ])
    expect(crewOf(nonsense)).toEqual(usualCrew());
});
test('an officer who takes a place trades it with whoever held it', () => {
  expect(swapIn([0, 1, 2, 3, 4], 6, 1)).toEqual([0, 6, 2, 3, 4]);
  expect(swapIn([0, 1, 2, 3, 4], 3, 0)).toEqual([3, 1, 2, 0, 4]);
  expect(swapIn([0, 1, 2, 3, 4], 2, 2)).toEqual([0, 1, 2, 3, 4]);
});
test('the host keeps the crew with the mission', () => {
  const t = table();
  const { view } = t.ask('mission', {
    type: 'new',
    map: 'house',
    setup: { start: 0, gear: [], crew: [7, 6, 5, 4, 3] },
  });
  expect(view.setup.crew).toEqual([7, 6, 5, 4, 3]);
  expect(t.ask('mission', { type: 'again' }).view.setup.crew).toEqual([7, 6, 5, 4, 3]);
});
test('a mission that ends goes on the record of those who went, once', () => {
  const t = table();
  saved.auto = asSave(11);
  t.ask('mission', { type: 'load', slot: 'auto' });
  saved.slot = saved.auto;
  t.ask('turn', go);
  const { service } = t.ask('progress', { type: 'progress' });
  expect(service.officers[1]).toMatchObject({ missions: 1, tracked: 1, arrests: 2, wounded: 0 });
  expect(service.officers[5]).toMatchObject({ missions: 1, arrests: 0, wounded: 1 });
  expect(service.officers[7].missions).toBe(1);
  expect(service.officers[0]).toEqual(noService().officers[0]);
  // The same attempt from an earlier save, also after closing the page
  t.reopen();
  t.ask('mission', { type: 'load', slot: 'slot' });
  t.ask('turn', go);
  expect(t.ask('progress', { type: 'progress' }).service).toEqual(service);
});
test('a lost mission counts too, and one under way does not', () => {
  const S = nearlyWon();
  expect(serve(noService(), S, 1)).toEqual(noService());
  expect(serve(noService(), { ...S, over: 'lost' }, 1).officers[7].missions).toBe(1);
});
test('a save from before 0.6 has the usual five, and counts once', () => {
  const t = table(),
    old = JSON.parse(asSave());
  delete old.state.setup.crew;
  expect(readSave(JSON.stringify(old))!.attempt).toBeUndefined();
  saved.auto = JSON.stringify(old);
  for (let i = 0; i < 2; i++) {
    t.ask('mission', { type: 'load', slot: 'auto' });
    saved.slot = JSON.stringify(old);
    t.ask('turn', go);
    saved.auto = saved.slot;
  }
  expect(t.ask('progress', { type: 'progress' }).service.officers.map((r) => r.missions)).toEqual([
    1, 1, 1, 1, 1, 0, 0, 0,
  ]);
});
test('importing keeps the higher numbers, and a file without records is fine', () => {
  const t = table(),
    progress = { v: 1, done: {} },
    mine = serve(noService(), { ...nearlyWon(), over: 'won' }, 5);
  for (let i = 0; i < 2; i++)
    expect(t.ask('progress', { type: 'import', progress, service: mine }).service).toEqual(mine);
  expect(t.ask('progress', { type: 'import', progress }).service).toEqual(mine);
  t.reopen();
  expect(t.ask('progress', { type: 'progress' }).service).toEqual(mine);
  expect(mergeService(mine, noService())).toEqual(mine);
});
test('records from elsewhere are checked', () => {
  for (const nonsense of [null, 4, 'x', [], {}, { officers: 3 }]) expect(readService(nonsense)).toEqual(noService());
  const r = readService({ officers: [{ missions: -1, arrests: '4', wounded: 2 }, null], counted: ['a', 3] });
  expect(r.officers[0]).toEqual({ ...noService().officers[0], wounded: 2 });
  expect(r.officers).toHaveLength(ROSTER);
  expect(r.counted).toEqual([3]);
});
test('with everything open, no records are written', () => {
  const t = table(true);
  saved.auto = asSave(1);
  t.ask('mission', { type: 'load', slot: 'auto' });
  t.ask('turn', go);
  expect(saved.service).toBeUndefined();
});

/** The usual five in one room of the house: a hostage beside your officer, and an armed suspect in front of B1. */
function standoff() {
  const S = calm(E.newMission(3)),
    room = E.ZT['Living room'].filter((t) => !E.CHOKE[E.I(t)]);
  put(S.officers[0], room[0]);
  put(S.civs[0], room[1]);
  return S;
}
test('whoever secures a hostage or shoots a suspect is credited with it', () => {
  let S = standoff();
  S.suspects[1].mode = 'calm';
  S.suspects[1].stun = 1e6;
  for (let t = 0; t < 6 && S.civs[0].mode !== 'secured'; t++)
    S = E.resolveTurn(S, {
      cmd: {},
      officers: { o1: { mode: 'justified', plan: t ? S.officers[0].plan : [{ k: 'secure', id: 'c1' }] } },
    }).state;
  expect(S.civs[0]).toMatchObject({ mode: 'secured', by: 'o1' });
  expect(deedsOf(S, S.officers[0])).toEqual({ arrests: 0, downed: 0, wrongly: 0, rescued: 1 });
  // One who dies after all was not rescued
  S.civs[0].hp = 0;
  expect(deedsOf(S, S.officers[0]).rescued).toBe(0);
});
test('over whole missions the officers add up to the team, and to the debrief', () => {
  let shot = 0;
  for (const seed of [2, 5, 6]) {
    const S = play(seed, 'kick', 'aggressive', 160),
      { team, officers } = serve(noService(), S, seed),
      sum = (k: 'arrests' | 'rescued' | 'downed' | 'wrongly') => officers.reduce((a, r) => a + r[k], 0);
    expect(S.over).toBeTruthy();
    expect(team).toMatchObject({ missions: 1, tracked: 1, won: +(S.over === 'won'), arrests: S.stats.arrests });
    expect(team.downed).toBe(S.stats.killsOk + S.stats.killsBad);
    expect(sum('arrests')).toBe(team.arrests);
    expect(sum('rescued')).toBe(team.rescued);
    expect(sum('downed')).toBeLessThanOrEqual(team.downed);
    expect(sum('wrongly')).toBeLessThanOrEqual(team.wrongly);
    shot += sum('downed');
  }
  expect(shot).toBeGreaterThan(0);
});
test('during a mission nobody is told whom they shot down out of sight', () => {
  const S = E.newMission(3);
  S.officers[1].downed = 1;
  S.civs[0].by = 'o1';
  const view = teamView(E, S);
  expect(view.officers[1]).not.toHaveProperty('downed');
  expect(JSON.stringify(view)).not.toContain('"by"');
  S.over = 'won';
  expect(teamView(E, S).result!.deeds[1].downed).toBe(1);
});
test('the records of 0.6 go on, and say for how many missions there are no such numbers', () => {
  const old = {
      v: 1,
      officers: Array.from({ length: ROSTER }, (_, n) => ({
        missions: n < 5 ? 3 : 0,
        arrests: n < 5 ? 2 : 0,
        wounded: 0,
      })),
      counted: [1, 2, 3],
    },
    read = readService(old);
  expect(read.officers[0]).toEqual({ ...noService().officers[0], missions: 3, arrests: 2 });
  expect(read.team).toEqual({ ...noService().team, missions: 3, arrests: 10 });
  const next = serve(read, { ...nearlyWon(), over: 'won' }, 4);
  expect(next.team).toMatchObject({ missions: 4, tracked: 1, won: 1 });
  expect(next.officers[1]).toMatchObject({ missions: 4, tracked: 1, arrests: 4 });
  expect(readService(JSON.parse(JSON.stringify(next)))).toEqual(next);
  // An old file loaded over it takes nothing away
  expect(mergeService(next, read)).toEqual(next);
});
test('a mission begun in 0.6 counts for the team, not for who did what', () => {
  const S = nearlyWon();
  for (const o of S.officers) {
    delete o.downed;
    delete o.wrongly;
  }
  S.stats.killsOk = 2;
  const { team, officers } = serve(noService(), { ...S, over: 'won' }, 1);
  expect(team).toMatchObject({ tracked: 1, downed: 2 });
  expect(officers[1]).toMatchObject({ missions: 1, tracked: 0, arrests: 2, downed: 0 });
});

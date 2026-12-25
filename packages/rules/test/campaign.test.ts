import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { better, CAMPAIGN, merge, openMaps, readProgress, unlocked } from '../src/campaign.ts';
import { createHost } from '../src/host.ts';
import { MAPS } from '../src/maps/index.ts';
import type { Completed, State, ToHost, ToPlayer } from '../src/index.ts';
import { readSave, writeSave } from '../src/saves.ts';
import { E } from '../tools/play.ts';

const did = (...maps: string[]): Completed => ({
    v: 1,
    done: Object.fromEntries(maps.map((m) => [m, { score: 70, turns: 40 }])),
  }),
  setup = { start: 0, kits: [] } as never;
/** A host with all maps, and storage that can be looked into. full: storage that refuses to write. */
function table(saved: Record<string, string> = {}, { everything = false, full = false } = {}) {
  const make = () =>
    createHost({
      maps: MAPS,
      everything,
      storage: {
        read: (k) => saved[k] ?? null,
        write: (k, text) => {
          if (!full) saved[k] = text;
          return !full;
        },
      },
    });
  let host = make();
  return {
    saved,
    reopen: () => (host = make()),
    ask<T extends ToPlayer['type']>(type: T, msg: ToHost) {
      const answer = host.handle(msg);
      expect(answer.type, JSON.stringify(answer).slice(0, 200)).toBe(type);
      return answer as Extract<ToPlayer, { type: T }>;
    },
  };
}
/** A house mission in which only one thing is left: a suspect who has already given up. */
function nearlyWon(): State {
  const S = E.newMission(3);
  S.suspects.forEach((s) => (s.mode = 'cuffed'));
  return S;
}
const asSave = (state: State) => writeSave({ state, log: [], last: null }, null);

test('every map has its place in the order, once', () => {
  const order = CAMPAIGN.map((c) => c.map);
  expect(new Set(order).size).toBe(order.length);
  for (const m of MAPS) expect(order, m.id).toContain(m.id);
  const gives = CAMPAIGN.flatMap((c) => c.gives);
  expect(new Set(gives).size).toBe(gives.length);
});

test('each completed mission opens the next, and gives its equipment', () => {
  const all = MAPS.map((m) => m.id);
  expect(openMaps(did(), all)).toEqual(['house']);
  expect(openMaps(did('house'), all)).toEqual(['house', 'shop']);
  expect(unlocked(did('house'))).toEqual(['ram']);
  // Someone who won a later mission before 0.4 keeps everything up to there, but equipment only for what they completed
  expect(openMaps(did('clinic'), all)).toEqual(['house', 'shop', 'clinic', 'club']);
  expect(unlocked(did('clinic'))).toEqual(['taser']);
  // Maps that are not built yet hold nothing up, and one outside the table is always open
  expect(openMaps(did('lodge'), ['house', 'bank', 'lodge', 'extra'])).toEqual(['house', 'lodge', 'bank', 'extra']);
});

test('the best attempt stays: score first, then turns', () => {
  expect(better({ score: 80, turns: 90 }, { score: 70, turns: 10 })).toBe(true);
  expect(better({ score: 70, turns: 9 }, { score: 70, turns: 10 })).toBe(true);
  expect(better({ score: 70, turns: 10 }, { score: 70, turns: 10 })).toBe(false);
  const a: Completed = { v: 1, done: { house: { score: 90, turns: 50 }, shop: { score: 40, turns: 50 } } },
    b: Completed = { v: 1, done: { house: { score: 60, turns: 5 }, shop: { score: 41, turns: 80 } } };
  expect(merge(a, b)).toEqual(merge(b, a));
  expect(merge(a, b).done).toEqual({ house: { score: 90, turns: 50 }, shop: { score: 41, turns: 80 } });
});

test('a record from elsewhere is checked, and maps from a newer version are kept', () => {
  for (const nonsense of [null, 4, 'x', [], {}, { done: 3 }, { done: [] }]) expect(readProgress(nonsense)).toBeNull();
  const raw = `{"v":9,"done":{"house":{"score":88,"turns":30,"x":1},"moon":{"score":0,"turns":1},"shop":{"score":1001,"turns":3},
    "clinic":{"score":"9","turns":3},"club":null,"<b>":{"score":1,"turns":1},"__proto__":{"score":1,"turns":1}}}`;
  expect(readProgress(JSON.parse(raw))).toEqual({
    v: 1,
    done: { house: { score: 88, turns: 30 }, moon: { score: 0, turns: 1 } },
  });
});

test('winning is recorded at once, opens the next mission and survives closing the page', () => {
  const t = table({ progress: JSON.stringify(did()), auto: asSave(nearlyWon()) });
  t.ask('error', { type: 'new', map: 'shop', setup });
  t.ask('mission', { type: 'load', slot: 'auto' });
  const { report, won } = t.ask('turn', { type: 'orders', turn: 1, orders: { cmd: {}, officers: {} }, desk: null });
  expect(report.view.over).toBe('won');
  expect(won!.before.open).toEqual(['house']);
  expect(won!.after.open).toEqual(['house', 'shop']);
  expect(won!.after.unlocked).toEqual(['ram']);
  // The same numbers as in the debrief
  expect(won!.after.progress.done.house).toEqual({ score: report.view.result!.total, turns: report.view.turn - 1 });
  t.reopen();
  expect(t.ask('progress', { type: 'progress' }).open).toEqual(['house', 'shop']);
  t.ask('mission', { type: 'new', map: 'shop', setup });
});

test('without a place to store it, progress lasts until the page closes', () => {
  const t = table({ auto: asSave(nearlyWon()) }, { full: true });
  t.ask('mission', { type: 'load', slot: 'auto' });
  t.ask('turn', { type: 'orders', turn: 1, orders: { cmd: {}, officers: {} }, desk: null });
  expect(t.ask('progress', { type: 'progress' }).open).toEqual(['house', 'shop']);
});

test('before 0.4: a won save counts, one under way on a mission not open yet can be finished', () => {
  const won = { ...nearlyWon(), over: 'won' as const, turn: 31, map: 'clinic' },
    t = table({ slot: asSave(won) });
  const first = t.ask('progress', { type: 'progress' });
  expect(first.progress.done).toEqual({ clinic: { score: expect.any(Number), turns: 30 } });
  expect(first.open).toEqual(['house', 'shop', 'clinic', 'club']);
  // It no longer hangs on the save
  delete t.saved.slot;
  t.reopen();
  expect(t.ask('progress', { type: 'progress' }).open).toHaveLength(4);

  const old = readFileSync(new URL('./save-0.1.json', import.meta.url), 'utf8'),
    S = { ...readSave(old)!.state, map: 'house' };
  const u = table({ auto: asSave(S) });
  expect(u.ask('progress', { type: 'progress' }).open).toEqual(['house']);
  const lodge = table({ auto: asSave({ ...S, map: 'lodge' }) });
  lodge.ask('mission', { type: 'load', slot: 'auto' });
});

test('importing adds to what is there, and never takes away', () => {
  const t = table({ progress: JSON.stringify({ v: 1, done: { house: { score: 90, turns: 40 } } }) });
  const { progress } = t.ask('progress', { type: 'import', progress: did('house', 'shop') });
  expect(progress.done).toEqual({ house: { score: 90, turns: 40 }, shop: { score: 70, turns: 40 } });
  expect(JSON.parse(t.saved.progress)).toEqual(progress);
  t.ask('error', { type: 'import', progress: 'hello' });
});

test('with everything open, nothing is recorded', () => {
  const t = table({ auto: asSave(nearlyWon()) }, { everything: true });
  expect(t.ask('progress', { type: 'progress' }).open).toHaveLength(MAPS.length);
  t.ask('mission', { type: 'load', slot: 'auto' });
  t.ask('turn', { type: 'orders', turn: 1, orders: { cmd: {}, officers: {} }, desk: null });
  expect(t.saved.progress).toBeUndefined();
});

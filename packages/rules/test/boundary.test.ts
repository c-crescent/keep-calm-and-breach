/* What crosses the line between the host and a player. */
import { expect, test } from 'vitest';
import { usualGear } from '../src/gear.ts';
import { createHost } from '../src/host.ts';
import { previewTurn } from '../src/index.ts';
import { house } from '../src/maps/house.ts';
import type { Orders, State, TeamView, ToHost, ToPlayer } from '../src/index.ts';
import { checkOrders } from '../src/orders.ts';
import type { Save } from '../src/saves.ts';
import { teamView } from '../src/view.ts';
import { E, orders } from '../tools/play.ts';
import { randomPlayer } from '../tools/random-player.ts';

type Answer<T extends ToPlayer['type']> = Extract<ToPlayer, { type: T }>;
function table(seed = 7) {
  const saved: Record<string, string> = {},
    host = createHost({
      maps: [house],
      storage: {
        read: (slot) => saved[slot] ?? null,
        write: (slot, text) => {
          saved[slot] = text;
          return true;
        },
      },
      newSeed: () => seed,
    });
  const ask = <T extends ToPlayer['type']>(type: T, msg: ToHost): Answer<T> => {
    const answer = host.handle(msg);
    expect(answer.type, JSON.stringify(answer).slice(0, 200)).toBe(type);
    return answer as Answer<T>;
  };
  const truth = (): State => (JSON.parse(saved.auto) as Save).state;
  return { ask, truth, saved, host };
}
const setup = { start: 0, gear: usualGear() };

test('changing what the team cannot know changes nothing they are told, nor their preview', () => {
  for (let seed = 0; seed < 20; seed++) {
    const A = E.newMission(seed),
      B = E.newMission(seed);
    B.suspects.forEach((s, i) => Object.assign(s, { f: 1, x: 3 + i, y: 3, morale: 1, weapon: 'shotgun' }));
    for (const c of B.civs) Object.assign(c, { f: 0, x: 9, y: 3 });
    for (const d of B.doors) if (!d.arch) Object.assign(d, { locked: !d.locked, trapped: !d.trapped });
    B.doors[5].open = true;
    B.seed = 1;
    const [a, b] = [teamView(E, A), teamView(E, B)];
    expect(b).toEqual(a);
    for (const k of ['open', 'disarm', 'bang', 'blow', 'camera'] as const) {
      const frames = (view: TeamView) => JSON.stringify(previewTurn(E, view, orders(A, [], { k, d: 0 })).frames);
      expect(frames(a) === frames(b)).toBe(true);
    }
  }
});

test("nothing about unseen people or the host's own numbers is ever sent", () => {
  for (let seed = 0; seed < 6; seed++) {
    const { ask, truth } = table(seed * 7919),
      player = randomPlayer(seed * 77 + 1);
    ask('mission', { type: 'new', map: 'house', setup: player.setup });
    ask('saved', { type: 'save', slot: 'auto', desk: null });
    for (let t = 0; t < 25; t++) {
      const S = truth();
      if (S.over) break;
      const { report } = ask('turn', { type: 'orders', turn: S.turn, orders: player.orders(S), desk: null }),
        after = truth(),
        // The rules' numbers are the same for everyone, and the story is told once it is over
        text = JSON.stringify({ ...report, view: { ...report.view, rules: 0 } });
      if (after.over) break;
      for (const word of [
        'seed',
        'morale',
        'nerve',
        'rolls',
        'ambush',
        'lured',
        'luredAt',
        'lure',
        'word',
        'said',
        'spotted',
        'tgt',
        'ms1',
        'stats',
      ])
        expect(text.includes(`"${word}"`), word).toBe(false);
      for (const p of [...after.suspects, ...after.civs])
        if (!after.known[p.id]) expect(text.includes(`"${p.id}"`), p.id + ' has not been seen').toBe(false);
      for (const f of report.frames) for (const e of f.ev) expect(e.seen).toBe(true);
      for (const d of report.view.doors) expect(d.open).toBe(d.seen);
    }
  }
});

test('the whole story comes out only when the mission is over', () => {
  const { ask } = table();
  const { view } = ask('mission', { type: 'new', map: 'house', setup });
  expect(view.result).toBeNull();
});

test('orders that are not possible are dropped', () => {
  const S = E.newMission(3),
    hidden = S.suspects[0].id;
  expect(S.known[hidden]).toBeUndefined();
  const wrong = {
    cmd: { blue: { k: 'arrest', id: hidden }, green: { k: 'win' }, red: { k: 'hold' } },
    officers: {
      o1: {
        mode: 'berserk',
        plan: [
          { k: 'move', to: { f: 0, x: 99, y: 1 } },
          { k: 'move', to: { f: 9, x: 1, y: 1 } },
          { k: 'arrest', id: hidden },
          { k: 'open', d: 400 },
          { k: 'pick', d: 0 },
          { k: 'open', d: 0, t: 999 },
        ],
      },
      o2: { mode: 'aggressive', plan: [{ k: 'wait', n: 1 }] },
      s1: { mode: 'justified' },
    },
  };
  const checked = checkOrders(E, S, wrong);
  expect(checked.cmd).toEqual({});
  // The one good step stays, without the head start it claimed
  expect(checked.officers.o1).toEqual({ mode: 'justified', stop: false, plan: [{ k: 'open', d: 0 }] });
  // Teammates take commands, not plans
  expect(checked.officers.o2).toEqual({ mode: 'aggressive' });
  expect(Object.keys(checked.officers)).toEqual(S.officers.map((o) => o.id));
  for (const nonsense of [null, 4, 'go', [], { cmd: 3, officers: 'x' }])
    expect(checkOrders(E, S, nonsense).cmd).toEqual({});
});

test('a turn can be played only once, and refusals are answered, not thrown', () => {
  const { ask, host } = table();
  expect(host.handle({ type: 'replay' }).type).toBe('error');
  expect(host.handle({ type: 'new', map: 'moon', setup }).type).toBe('error');
  const { view } = ask('mission', { type: 'new', map: 'house', setup: { start: 40, kits: ['tank'] } as never });
  expect(view.setup.start).toBe(0);
  const none: Orders = { cmd: {}, officers: {} };
  ask('turn', { type: 'orders', turn: 1, orders: none, desk: null });
  ask('error', { type: 'orders', turn: 1, orders: none, desk: null });
});

test('a replay shows the same turn, and "again" starts the same mission', () => {
  const { ask, truth } = table();
  const first = ask('mission', { type: 'new', map: 'house', setup }),
    none: Orders = { cmd: { blue: { k: 'open', d: 0 } }, officers: {} },
    turn = ask('turn', { type: 'orders', turn: 1, orders: none, desk: null });
  expect(JSON.stringify(ask('turn', { type: 'replay' }).report.frames) === JSON.stringify(turn.report.frames)).toBe(
    true,
  );
  expect(ask('mission', { type: 'again' })).toEqual(first);
  ask('saved', { type: 'save', slot: 'auto', desk: null });
  expect(truth()).toEqual(E.newMission(7, truth().setup));
});

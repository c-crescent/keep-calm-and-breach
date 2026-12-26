/* The introduction: the exercise has to work every time, whatever a new player tries, and leave no trace. */
import { expect, test } from 'vitest';
import { usualGear } from '../src/gear.ts';
import { createHost } from '../src/host.ts';
import { lesson } from '../src/maps/lesson.ts';
import { MAPS } from '../src/maps/index.ts';
import type { ToHost, ToPlayer } from '../src/protocol.ts';
import { createRules } from '../src/rules.ts';
import type { Commands, Mode, State, Step, Tile } from '../src/types.ts';

const T = createRules(lesson),
  door = T.DOORS.find((d) => d.name === 'Reception to changing room')!,
  at = (x: number, y: number): Tile => ({ f: 0, x, y }),
  begin = () => T.newMission(1, { start: 0, gear: usualGear() });
function turn(S: State, plan: Step[], cmd: Commands = {}, mode: Mode = 'justified') {
  const officers = Object.fromEntries(S.officers.map((o) => [o.id, { mode, ...(o.id === S.player ? { plan } : {}) }]));
  return T.resolveTurn(S, { cmd, officers }).state;
}

test.each([at(9, 22), at(9, 23)])('every step works, opening the door from %o', (post) => {
  let S = turn(begin(), [{ k: 'move', to: at(8, 22) }]);
  expect(S.officers[0]).toMatchObject(at(8, 22));
  S = turn(S, [
    { k: 'move', to: post },
    { k: 'camera', d: door.id },
  ]);
  expect(S.known.s1?.look).toBe('armed');
  const stack = { k: 'stack', d: door.id, g: 1 } as const;
  S = turn(S, [], { blue: stack, green: stack });
  S = turn(S, []);
  for (const o of S.officers.slice(1)) {
    expect(o.plan[0].k).toBe('face');
    expect(T.dist(o, door)).toBeLessThan(5);
  }
  S = turn(S, [{ k: 'open', d: door.id }]);
  expect(S.known.s1.look).toBe('up');
  // He stays that way, however long the player takes
  for (let i = 0; i < 10; i++) S = turn(S, []);
  expect(S.known.s1.look).toBe('up');
  S = turn(S, [{ k: 'arrest', id: 's1' }]);
  if (!S.over) S = turn(S, S.officers[0].plan);
  expect(S.over).toBe('won');
});
test('nobody can be shot or hurt, not even on purpose', () => {
  let S = begin();
  const blow = { k: 'blow', d: door.id, g: 1 } as const;
  S = turn(S, [{ k: 'move', to: at(9, 23) }], { blue: blow, green: blow }, 'aggressive');
  for (let i = 0; i < 8 && !S.over; i++) S = turn(S, S.officers[0].plan, {}, 'aggressive');
  expect(S.doors[door.id].open).toBe(true);
  expect(S.stats.shots).toBe(0);
  for (const p of [...S.officers, ...S.suspects]) expect(p.hp).toBe(p.max);
});
test('it is open from the start, and leaves progress, records and saves alone', () => {
  const kept: Record<string, string> = { auto: 'a mission under way' },
    host = createHost({
      maps: [...MAPS, lesson],
      storage: { read: (k) => kept[k] ?? null, write: (k, text) => ((kept[k] = text), true) },
    }),
    ask = <K extends ToPlayer['type']>(m: ToHost, type: K) => {
      const a = host.handle(m);
      expect(a.type, JSON.stringify(a).slice(0, 200)).toBe(type);
      return a as Extract<ToPlayer, { type: K }>;
    };
  expect(ask({ type: 'progress' }, 'progress').open).toEqual(['house']);
  const before = { ...kept };
  let { view } = ask({ type: 'new', map: 'lesson', setup: { start: 0, gear: usualGear() } }, 'mission');
  const go = (plan: Step[]) => {
    const a = ask(
      {
        type: 'orders',
        turn: view.turn,
        desk: null,
        orders: { cmd: {}, officers: { o1: { mode: 'justified', plan } } },
      },
      'turn',
    );
    expect(a.won).toBeUndefined();
    view = a.report.view;
  };
  go([{ k: 'move', to: at(9, 23) }]);
  go([{ k: 'open', d: door.id }]);
  go([{ k: 'arrest', id: 's1' }]);
  if (!view.over) go(view.officers[0].plan);
  expect(view.over).toBe('won');
  expect(ask({ type: 'save', slot: 'auto', desk: null }, 'saved').ok).toBe(false);
  expect(kept).toEqual(before);
  const after = ask({ type: 'progress' }, 'progress');
  expect(after.progress.done).toEqual({});
  expect(after.open).toEqual(['house']);
  expect(after.service.officers.every((o) => !o.missions && !o.arrests)).toBe(true);
});

import { expect, test } from 'vitest';
import type { State, Step } from '../src/types.ts';
import { E, doorId, orders } from '../tools/play.ts';
import { calm } from './scene.ts';

const FRONT = doorId('Front door');
/** A trap at the front door, found or not. */
function rigged(found = true): State {
  const S = calm(E.newMission(3));
  Object.assign(S.doors[FRONT], { trapped: true, knowTrap: found });
  return S;
}
const plan = (S: State, ...work: ('disarm' | 'open')[]): Step[] => [
  {
    k: 'move',
    to: E.posts(S, FRONT, E.sideOf(S, S.officers[0], FRONT)).find((t) => E.near(t, E.DOORS[FRONT]))!,
  },
  ...work.map((k) => ({ k, d: FRONT })),
];
/** Orders on the first turn, then carrying on. */
function run(S: State, first: ReturnType<typeof orders>, turns = 4) {
  const said: string[] = [];
  for (let t = 0; t < turns; t++) {
    const r = E.resolveTurn(S, t ? orders(S) : first);
    said.push(...r.log.map((e) => e.text || ''));
    S = r.state;
  }
  return { S, said, door: S.doors[FRONT] };
}
const unhurt = (S: State) => S.officers.every((o) => o.hp === o.max);

test('you disarm a trap and the door stays shut', () => {
  const S0 = rigged(),
    { S, said, door } = run(S0, orders(S0, plan(S0, 'disarm')));
  expect(door).toMatchObject({ open: false, trapped: false });
  expect(said).toContain('Trap disarmed');
  expect(unhurt(S)).toBe(true);
});

test('a pair disarms a trap, holds at the door, and can then be sent in', () => {
  const S0 = rigged(),
    { S, door } = run(S0, orders(S0, null, { blue: { k: 'disarm', d: FRONT, g: 1 } }));
  expect(door).toMatchObject({ open: false, trapped: false });
  expect(S.task.blue).toBe('Trap disarmed, holding');
  const after = run(S, orders(S, null, { blue: { k: 'open', d: FRONT, g: 2 } }));
  expect(after.door.open).toBe(true);
  expect(unhurt(after.S)).toBe(true);
});

test('disarming and then opening fits in one plan, and a lock stays locked until then', () => {
  const S0 = rigged();
  S0.doors[FRONT].locked = true;
  expect(run(S0, orders(S0, plan(S0, 'disarm'))).door.locked).toBe(true);
  const { S, door } = run(S0, orders(S0, plan(S0, 'disarm', 'open')), 5);
  expect(door.open).toBe(true);
  expect(unhurt(S)).toBe(true);
});

test('you and a pair can both be sent to the same trap', () => {
  const S0 = rigged(),
    { S, said, door } = run(S0, orders(S0, plan(S0, 'disarm'), { blue: { k: 'disarm', d: FRONT, g: 1 } }));
  expect(door).toMatchObject({ open: false, trapped: false });
  expect(said.filter((t) => t === 'Trap disarmed')).toHaveLength(1);
  expect(S.officers[0].plan).toEqual([]);
  expect(S.task.blue).toMatch(/olding/);
});

test('nobody can disarm a trap that has not been found, and trying does not give it away', () => {
  const S0 = rigged(false),
    safe = structuredClone(S0);
  safe.doors[FRONT].trapped = false;
  for (const S of [S0, safe]) expect(E.cannot(S, S.officers, 'disarm', FRONT)).toBe('No trap found');
  const [a, b] = [S0, safe].map((S) => run(S, orders(S, plan(S, 'disarm'), { blue: { k: 'disarm', d: FRONT, g: 1 } })));
  expect(a.door).toMatchObject({ trapped: true, knowTrap: false });
  expect(a.said).toEqual(b.said);
});

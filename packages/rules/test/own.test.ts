import { expect, test } from 'vitest';
import { checkOrders } from '../src/orders.ts';
import type { Command, State, Step } from '../src/types.ts';
import { previewTurn, teamView } from '../src/view.ts';
import { doorId, E, orders } from '../tools/play.ts';
import { calm, put } from './scene.ts';

const FRONT = doorId('Front door');
const order = (c: Command): Step => ({ k: 'order', c });
const me = (S: State) => S.officers[0];
/** Alone: the others stand far away and do nothing. Orders go through the same check as a player's. */
function run(S: State, plan: Step[], turns: number) {
  const log = [];
  for (let t = 0; t < turns; t++) {
    const raw = JSON.parse(JSON.stringify(orders(S, t ? null : plan, t ? null : { k: 'hold' }))),
      r = E.resolveTurn(S, checkOrders(E, S, raw));
    log.push(...r.log);
    S = r.state;
  }
  return { S, log };
}

for (const k of ['open', 'bang', 'kick', 'blow'] as const)
  test(`your officer can ${k} a door and clear the room alone, and marks it`, () => {
    const S0 = calm(E.newMission(3));
    Object.assign(me(S0), { flash: 1, charge: 1 });
    const { S, log } = run(S0, [order({ k, d: FRONT })], 12);
    expect(S.doors[FRONT].open).toBe(true);
    expect(log.some((e) => e.type === 'clear' && e.who === me(S).id && e.text === 'Hall clear')).toBe(true);
    expect(S.sticks?.map((q) => E.zone(q))).toEqual(['Hall']);
    expect(E.zone(me(S))).toBe('Hall');
    expect(me(S).plan).toEqual([]);
    expect(S.sweeps).toEqual({});
    expect([me(S).flash, me(S).charge]).toEqual([k === 'bang' ? 0 : 1, k === 'blow' ? 0 : 1]);
    // The pairs were left alone
    expect(S.task).toEqual({ blue: 'Holding position', green: 'Holding position' });
  });

test('it waits its turn in the plan, and the plan goes on afterwards', () => {
  const S0 = calm(E.newMission(3)),
    from = me(S0),
    away = E.TILES.find((t) => E.zone(t) === 'Outside' && E.far(S0, from, t) > 2 && E.far(S0, from, t) < 4)!,
    { S, log } = run(
      S0,
      [
        { k: 'move', to: away },
        order({ k: 'open', d: FRONT }),
        order({ k: 'sweep', zone: 'Living room' }),
        { k: 'move', to: away },
      ],
      30,
    );
  expect(log.filter((e) => e.type === 'clear').map((e) => e.text)).toEqual(['Hall clear', 'Living room clear']);
  expect(S.sticks?.map((q) => E.zone(q))).toEqual(['Hall', 'Living room']);
  expect(E.same(me(S), away)).toBe(true);
});

test('they arrest whoever has given up and secure hostages on the way', () => {
  const S0 = calm(E.newMission(3)),
    spots = E.ZT['Living room'].filter((t) => !E.CHOKE[E.I(t)]);
  put(me(S0), spots[0]);
  Object.assign(put(S0.suspects[0], spots.at(-1)!), { stun: 0, mode: 'up' });
  // Somebody is still at large elsewhere, so the mission goes on
  Object.assign(S0.suspects[1], { mode: 'calm', stun: 1e6 });
  put(S0.civs[0], spots.at(-3)!);
  const { S } = run(S0, [order({ k: 'sweep', zone: 'Living room' })], 12);
  expect(S.suspects[0].mode).toBe('cuffed');
  expect(S.civs[0].mode).toBe('secured');
});

test('the preview shows them going in', () => {
  const S = calm(E.newMission(3)),
    { state, log } = previewTurn(E, teamView(E, S), orders(S, [order({ k: 'kick', d: FRONT })]));
  expect(log.map((e) => e.text)).toContain('Door kicked in');
  expect(E.zone(state.officers[0])).toBe('Hall');
});

test('what cannot be done is said, and the rest of the plan goes on', () => {
  const S0 = calm(E.newMission(3));
  me(S0).flash = 0;
  const { S, log } = run(S0, [order({ k: 'bang', d: FRONT }), { k: 'stick' }], 2);
  expect(log.filter((e) => e.type === 'cant').map((e) => e.text)).toEqual(['No flashbangs left']);
  expect(S.sticks).toHaveLength(1);
});

test('the host only takes orders that your own officer can be given', () => {
  const S = calm(E.newMission(3)),
    plan = (...l: unknown[]) =>
      checkOrders(E, S, { officers: { [S.player]: { plan: l.map((c) => ({ k: 'order', c })) } } }).officers[S.player]
        .plan;
  expect(plan(null, { k: 'follow' }, { k: 'open', d: 999 }, { k: 'sweep', zone: 'Nowhere' }, { k: 'win' })).toEqual([]);
  expect(plan({ k: 'open', d: FRONT, mark: true, stick: true })).toMatchObject([
    { k: 'order', c: { k: 'open', d: FRONT, mark: false } },
  ]);
});

import { expect, test } from 'vitest';
import { COMING } from '../src/campaign.ts';
import { fitLoadout, ITEMS, LATER, LATER_IDS, NEW_GEAR, usualGear } from '../src/gear.ts';
import { createHost } from '../src/host.ts';
import { house } from '../src/maps/house.ts';
import { WEAPON } from '../src/numbers.ts';
import { checkOrders } from '../src/orders.ts';
import type { Orders, State } from '../src/types.ts';
import { previewTurn, teamView } from '../src/view.ts';
import { E, orders } from '../tools/play.ts';
import { calm, put } from './scene.ts';

const spot = (o: { f: number; x: number; y: number }) => ({ f: o.f, x: o.x, y: o.y });
const start = () => calm(E.newMission(3));
/** A few turns, the first with these orders. */
function after(S: State, first: Orders, turns = 1) {
  let r = E.resolveTurn(S, checkOrders(E, S, JSON.parse(JSON.stringify(first))));
  for (let t = 1; t < turns; t++) r = E.resolveTurn(r.state, orders(r.state));
  return r.state;
}

test('your officer leaves a light stick where the plan ends, with nothing to carry it in', () => {
  const S = start(),
    me = S.officers[0],
    gear = usualGear().map((l) => ({ ...l, items: [] })),
    bare = calm(E.newMission(3, { gear }));
  expect(teamView(E, after(S, orders(S, [{ k: 'stick' }]))).sticks).toEqual([spot(me)]);
  expect(after(bare, orders(bare, [{ k: 'stick' }])).sticks).toHaveLength(1);
  // The preview shows it too, and a second one on the same spot is not needed
  expect(previewTurn(E, teamView(E, S), orders(S, [{ k: 'stick' }])).state.sticks).toEqual([spot(me)]);
  expect(after(S, orders(S, [{ k: 'stick' }, { k: 'stick' }])).sticks).toHaveLength(1);
});

test('a pair drops one and carries on with what it was doing', () => {
  const S = start(),
    N = after(S, orders(S, [], { blue: { k: 'stick' } }));
  expect(N.sticks).toHaveLength(1);
  expect(N.officers.filter((o) => o.el === 'blue').map((o) => o.plan[0]?.k)).toEqual(['follow', 'follow']);
  expect(N.task).toEqual(S.task);
});

test('it can go with another order, and to a place of your choice', () => {
  const S = start(),
    N = after(S, orders(S, [], { green: { k: 'hold', stick: true } }));
  expect(N.sticks).toHaveLength(1);
  expect(N.task.green).toBe('Holding position');
  const from = S.officers[0],
    to = E.TILES.find((t) => t.f === from.f && E.far(S, from, t) > 3 && E.far(S, from, t) < 6 && !E.CHOKE[E.I(t)])!,
    there = after(S, orders(S, [], { blue: { k: 'stick', to: spot(to) } }), 3);
  expect(there.sticks).toEqual([spot(to)]);
});

test('whoever clears a room marks it, once', () => {
  let S = start();
  const spots = E.ZT['Living room'].filter((t) => !E.CHOKE[E.I(t)]);
  S.officers.slice(1).forEach((o, i) => put(o, spots[i * 3]));
  const sweep = () => orders(S, [], { k: 'sweep', zone: 'Living room' });
  S = after(S, sweep(), 6);
  expect(S.task.blue).toBe('Living room clear');
  expect(S.sticks?.map((q) => E.zone(q))).toEqual(['Living room']);
  S = after(S, sweep(), 6);
  expect(S.sticks).toHaveLength(1);
});

test('the team still knows where one lies when nobody can see it', () => {
  const S = start(),
    dark = E.ZT['Kitchen'][0];
  S.sticks = [spot(dark)];
  const V = teamView(E, S);
  expect(previewTurn(E, V, orders(S)).frames[0].vis[E.I(dark)]).toBeFalsy();
  expect(V.sticks).toEqual([spot(dark)]);
});

test('equipment of later versions is listed, and nobody can take it', () => {
  const usual = usualGear()[0];
  expect(LATER_IDS).toHaveLength(12);
  for (const id of LATER_IDS) {
    expect(LATER[id].text, id).not.toBe('');
    expect([...Object.keys(ITEMS), ...Object.keys(WEAPON), ...NEW_GEAR]).not.toContain(id);
    expect(fitLoadout({ ...usual, weapon: id, items: [id] }, usual)).toEqual({ ...usual, items: [] });
  }
  // Each is planned for one mission, and none is left out
  expect(COMING.flatMap((c) => c.gives).sort()).toEqual([...LATER_IDS].sort());
  // Not even with everything open
  const host = createHost({ maps: [house], everything: true, storage: { read: () => null, write: () => true } }),
    answer = host.handle({ type: 'progress' });
  expect(answer.type === 'progress' && answer.unlocked.some((id) => LATER_IDS.includes(id as never))).toBe(false);
});

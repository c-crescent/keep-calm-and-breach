// The nightclub's music, the gallery above its dance floor, and the silence of the lodge
import { expect, test } from 'vitest';
import { checkOrders } from '../src/orders.ts';
import { club } from '../src/maps/club.ts';
import { lodge } from '../src/maps/lodge.ts';
import { shop } from '../src/maps/shop.ts';
import { createRules, type Rules } from '../src/rules.ts';
import type { State, Tile } from '../src/types.ts';
import { believedState, teamView } from '../src/view.ts';
import { orders } from '../tools/play.ts';
import { put } from './scene.ts';

const C = createRules(club),
  L = createRules(lodge),
  P = createRules(shop);
const T = (f: number, x: number, y: number): Tile => ({ f, x, y });
/** Everyone out of the way except one suspect, who stands still. Only the player's officer is on their feet. */
function alone(R: Rules, me: Tile, suspect: Tile): State {
  const S = R.newMission(5);
  S.suspects.forEach((s, i) => (i ? (s.mode = 'cuffed') : Object.assign(s, { think: 0, morale: 90 })));
  S.officers.forEach((o) => o.id !== S.player && Object.assign(o, { hp: 0, plan: [] }));
  for (const d of S.doors) d.locked = d.trapped = false;
  put(S.officers[0], me);
  put(S.suspects[0], suspect);
  Object.assign(S.officers[0], { fx: 0, fy: -1 });
  return S;
}
const walk = (to: Tile) => [{ k: 'move' as const, to }];
const heard = (R: Rules, S: State, to: Tile) =>
  R.resolveTurn(S, orders(S, walk(to))).log.some((e) => /heard footsteps/.test(e.text || ''));

test('footsteps are heard in the club only once the music is off', () => {
  // Walking away from the kitchen door, with the suspect just inside it, back turned
  const S = alone(C, T(0, 30, 10), T(0, 32, 11));
  S.doors.forEach((d) => (d.open = true));
  Object.assign(S.suspects[0], { fx: 1, fy: 0 });
  expect(S.music).toBe('on');
  expect(heard(C, S, T(0, 30, 6))).toBe(false);
  S.music = 'cut';
  expect(heard(C, S, T(0, 30, 6))).toBe(true);
});

test('footsteps carry further in the lodge than in the shop, and crouching hides them', () => {
  // From one end of the corridor. The suspect is in the bunk room, about six metres away
  const S = alone(L, T(1, 16, 14), T(1, 9, 16));
  S.doors.forEach((d) => (d.open = true));
  S.suspects[0].fy = 1;
  S.suspects[0].fx = 0;
  const path = L.far(S, T(1, 13, 14), T(1, 9, 16), 'n');
  expect(path).toBeGreaterThan(4);
  expect(heard(L, S, T(1, 12, 14))).toBe(true);
  const low = L.resolveTurn(S, orders(S, [{ k: 'move', to: T(1, 12, 14), quiet: true }]));
  expect(low.log.some((e) => /heard footsteps/.test(e.text || ''))).toBe(false);
  expect([P.M.CARRY, L.M.CARRY]).toEqual([1, 1.75]);
});

test('cutting the music takes two seconds, puts suspects on their guard and points them at the decks', () => {
  const S = alone(C, T(0, 20, 7), T(0, 34, 18));
  S.suspects[0].mode = 'calm';
  const r = C.resolveTurn(S, orders(S, [{ k: 'cut' }])),
    done = r.log.find((e) => e.type === 'music')!;
  expect(done.t).toBe(20);
  expect(done.seen).toBe(true);
  expect(r.state.music).toBe('cut');
  expect(r.state.suspects[0]).toMatchObject({ mode: 'wary', from: T(0, 20, 7) });
  // Away from the decks, nothing happens
  put(S.officers[0], T(0, 20, 11));
  expect(C.resolveTurn(S, orders(S, [{ k: 'cut' }])).state.music).toBe('on');
});

test('a pair can be sent to cut the music, and only where there is some', () => {
  const S = C.newMission(3);
  S.suspects.forEach((s) => Object.assign(s, { mode: 'calm', stun: 1e6 }));
  S.officers.forEach((o, i) => put(o, T(0, 18 + i, 4)));
  put(S.officers[4], T(0, 21, 3));
  for (const d of S.doors) d.locked = d.trapped = false;
  let r = C.resolveTurn(S, orders(S, [], { k: 'cut' }));
  for (let i = 0; i < 4 && r.state.music === 'on'; i++) r = C.resolveTurn(r.state, orders(r.state, []));
  expect(r.state.music).toBe('cut');
  expect(C.cannot(r.state, r.state.officers, 'cut')).toBeTruthy();
  const shopState = P.newMission(1),
    given = checkOrders(P, shopState, orders(shopState, [{ k: 'cut' }], { k: 'cut' }));
  expect(given.cmd).toEqual({});
  expect(given.officers[shopState.player].plan).toEqual([]);
});

test('listening at a door tells nothing while the music plays', () => {
  const S = alone(C, T(0, 30, 11), T(0, 34, 10)),
    d = C.DOORS.find((q) => q.name === 'Service corridor to kitchen')!.id;
  expect(C.cannot(S, S.officers, 'listen', d)).toBeTruthy();
  expect(C.resolveTurn(S, orders(S, [{ k: 'listen', d }])).state.heard).toEqual([]);
  S.music = 'cut';
  expect(C.cannot(S, S.officers, 'listen', d)).toBeNull();
  expect(C.resolveTurn(S, orders(S, [{ k: 'listen', d }])).log.some((e) => /Hears 1/.test(e.text || ''))).toBe(true);
});

test('from the rail you see the floor below, and from further back you do not', () => {
  const open = () => true,
    M = C.M;
  expect(M.sight(T(1, 20, 8), T(0, 20, 14), open)).toBeTruthy();
  expect(M.sight(T(0, 20, 14), T(1, 20, 8), open)).toBeTruthy();
  expect(M.sight(T(1, 20, 7), T(0, 20, 14), open)).toBeNull();
  // Under the gallery nobody above can see you, and the gallery's far side is in plain view across the drop
  expect(M.sight(T(1, 20, 8), T(0, 20, 18), open)).toBeNull();
  expect(M.sight(T(1, 20, 8), T(1, 20, 17), open)).toBeTruthy();
});

test('the team knows whether the music plays, and maps without music say nothing', () => {
  const S = C.newMission(1);
  expect(teamView(C, S).music).toBe('on');
  expect(believedState(teamView(C, S)).music).toBe('on');
  expect('music' in teamView(P, P.newMission(1))).toBe(false);
  expect(S.civs).toHaveLength(7);
  expect(L.newMission(1).civs).toHaveLength(4);
});

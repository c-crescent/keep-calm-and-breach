/* The corner mirror: it shows what its holder would see one step on, and not a tile more. */
import { expect, test } from 'vitest';
import { usualGear } from '../src/gear.ts';
import { GEAR } from '../src/numbers.ts';
import { checkOrders } from '../src/orders.ts';
import type { State, Step, Tile } from '../src/types.ts';
import { believedState, teamView } from '../src/view.ts';
import { E, doorId, orders } from '../tools/play.ts';
import { calm, put } from './scene.ts';

const DOOR = doorId('Hall to living room'),
  inside = E.SIDES[DOOR].find((t) => E.zone(t) === 'Living room')!,
  // Two metres into the living room
  spot = { ...inside, x: inside.x - 2, y: inside.y - 1 };

/** You in the hall with a mirror, out of sight of one suspect in the living room. Both pairs are upstairs. */
function scene(open = true) {
  const gear = usualGear();
  gear[0] = { weapon: 'smg', armour: 'light', items: ['mirror'] };
  gear[1] = { weapon: 'smg', armour: 'light', items: ['mirror'] };
  const S = calm(E.newMission(3, { start: 0, gear })),
    [me, ...rest] = S.officers,
    hall = E.TILES.find((t) => E.zone(t) === 'Hall' && !E.CHOKE[E.I(t)] && !E.lineIf(t, spot, [DOOR]))!;
  for (const d of S.doors) d.open = d.seen = d.arch || (open && d.id === DOOR);
  put(S.suspects[0], spot);
  put(me, hall);
  rest.forEach((o, i) => {
    put(o, E.ZT['Main bedroom'][i]);
    o.plan = [];
  });
  S.civs.forEach((c) => (c.mode = 'secured'));
  return { S, me, s: S.suspects[0], hall };
}
/** Walks to the corner and holds out the mirror, for as many turns as it takes. */
function look(S: State, more = 0) {
  const c = E.corner(S, S.officers[0], spot)!,
    plan: Step[] = [
      { k: 'move', to: c.at },
      { k: 'mirror', eye: c.eye, to: spot },
    ],
    said: string[] = [];
  let r = E.resolveTurn(S, orders(S, plan));
  said.push(...r.log.map((e) => e.text || ''));
  for (let t = 0; t < 3 + more && (!r.state.officers[0].peek || more-- > 0); t++) {
    r = E.resolveTurn(r.state, orders(r.state));
    said.push(...r.log.map((e) => e.text || ''));
  }
  return { S: r.state, r, c, said };
}

test('it finds someone round the corner while its holder stays out of sight', () => {
  const { S } = scene(),
    { S: T, r, c, said } = look(S),
    me = T.officers[0];
  expect(me).toMatchObject(c.at);
  expect(E.clearLine(T, me, spot)).toBe(false);
  expect(me.peek).toMatchObject(c.eye);
  expect(T.known.s1).toMatchObject({ ...spot, look: 'stunned' });
  expect(said.join()).toMatch(/Mirror: 1 person in view/);
  expect(r.frames.at(-1)!.officers[0].peek).toMatchObject(c.eye);
  expect(teamView(E, T).known.s1.now).toBe(true);
});
test('it shows only what its holder could see from the next tile, and less far', () => {
  const { S: T, r, c } = look(scene().S),
    me = T.officers[0],
    held = { ...c.eye, fx: spot.x - c.eye.x, fy: spot.y - c.eye.y },
    others = T.officers.slice(1),
    vis = r.frames.at(-1)!.vis;
  expect(E.near(me, c.eye)).toBe(true);
  let extra = 0;
  for (const p of E.SHOWN) {
    const own = E.sees(T, me, p) || others.some((o) => E.sees(T, o, p)),
      mirror = E.sees(T, held, p) && E.dist(held, p) <= GEAR.mirror.reach;
    expect(!!vis[E.I(p)], [p.f, p.x, p.y].join()).toBe(own || mirror);
    if (mirror && !own) extra++;
  }
  expect(extra).toBeGreaterThan(5);
});
test('it stays out while its holder waits, and goes away when they walk off', () => {
  const { S: T, c } = look(scene().S, 2);
  expect(T.officers[0].peek).toMatchObject(c.eye);
  const held = E.resolveTurn(believedState(teamView(E, T)), orders(T, []), true).state;
  expect(held.officers[0].peek, 'in the preview').toMatchObject(c.eye);
  const gone = E.resolveTurn(T, orders(T, [{ k: 'move', to: { f: 0, x: 11, y: 8 } }])).state;
  expect(gone.officers[0].peek).toBeUndefined();
});
test('a shut door is no corner, and neither is a place in plain view', () => {
  const { S, hall } = scene(false);
  expect(E.lineIf(hall, spot, [DOOR])).toBe(false);
  expect(
    E.armsReach(
      S,
      E.SIDES[DOOR].find((t) => E.zone(t) === 'Hall')!,
      E.DOORS[DOOR],
    ),
  ).toBe(false);
  const { S: O } = scene();
  for (const to of E.ZT['Living room']) {
    const c = E.corner(O, O.officers[0], to);
    if (!c) continue;
    expect(E.clearLine(O, c.at, to)).toBe(false);
    expect(E.clearLine(O, c.eye, to)).toBe(true);
    expect(E.near(c.at, c.eye)).toBe(true);
  }
});
test('someone calm may notice it', () => {
  let noticed = 0;
  for (let seed = 0; seed < 160; seed++) {
    const { S, s, me } = scene();
    // Already in place, so that no footsteps give them away
    put(me, E.corner(S, me, spot)!.at);
    Object.assign(S, { seed });
    Object.assign(s, { stun: 0, mode: 'calm', think: 1000, fx: inside.x - spot.x, fy: inside.y - spot.y });
    if (look(S).said.some((t) => /notices the mirror/.test(t))) noticed++;
  }
  expect(noticed).toBeGreaterThan(2);
  expect(noticed).toBeLessThan(80);
});
test('a pair with a mirror looks, and the other one waits out of sight', () => {
  const { S, me } = scene();
  const free = E.ZT.Hall.filter((t) => t.f === me.f && !E.same(t, me) && !E.clearLine(S, t, spot));
  put(S.officers[1], free[0]);
  put(S.officers[2], free[1]);
  put(me, E.ZT['Main bedroom'][5]);
  let T = E.resolveTurn(S, orders(S, [], { blue: { k: 'mirror', to: spot } })).state;
  for (let i = 0; i < 2; i++) T = E.resolveTurn(T, orders(T, [])).state;
  expect(T.officers[1].peek).toBeTruthy();
  expect(T.known.s1).toMatchObject(spot);
  expect(E.clearLine(T, T.officers[2], spot)).toBe(false);
  expect(T.task.blue).toBe('Watching in the mirror');
  // Told to hold, they keep it out
  T = E.resolveTurn(T, orders(T, [], { blue: { k: 'hold' } })).state;
  expect(T.officers[1].peek).toBeTruthy();
});
test('the host drops a mirror that is out of reach or makes no sense', () => {
  const { S, me } = scene(),
    plan = (step: unknown) => checkOrders(E, S, { officers: { o1: { plan: [step] } } }).officers.o1.plan!,
    eye: Tile = { f: 0, x: 4, y: 14 };
  expect(plan({ k: 'mirror', eye, to: eye })).toEqual([]);
  expect(plan({ k: 'mirror', eye: { f: 0, x: 0, y: 'a' }, to: spot })).toEqual([]);
  expect(plan({ k: 'mirror', to: spot })).toEqual([]);
  expect(plan({ k: 'mirror', eye: { f: 1, x: 4, y: 12 }, to: spot })).toEqual([]);
  // Well formed, but across the building: nothing comes of it
  const [far] = plan({ k: 'mirror', eye, to: spot });
  const T = E.resolveTurn(S, orders(S, [far])).state;
  expect(E.near(me, eye)).toBe(false);
  expect(T.officers[0].peek).toBeUndefined();
  expect(T.known.s1).toBeUndefined();
});

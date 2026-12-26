import { expect, test } from 'vitest';
import { fitLoadout, gearOf, ITEM_IDS, ITEMS, KITS, NEW_GEAR, SLOTS, usualGear } from '../src/gear.ts';
import { GEAR, WEAPON } from '../src/numbers.ts';
import { checkSetup } from '../src/orders.ts';
import { house } from '../src/maps/house.ts';
import type { ItemId, Loadout, Officer, State, Step, Suspect, WeaponId } from '../src/types.ts';
import { believedState, teamView } from '../src/view.ts';
import { createRules } from '../src/rules.ts';
import { E, doorId, orders } from '../tools/play.ts';
import { around, calm, put } from './scene.ts';

const LIVING = E.ZT['Living room'].filter((t) => !E.CHOKE[E.I(t)]),
  HALL = doorId('Hall to living room');
const load = (items: ItemId[], weapon: WeaponId = 'smg'): Loadout => ({ weapon, armour: 'light', items });

/** You with this gear, alone in the living room with one suspect some metres away. Everyone else is out of the way. */
function duel(items: ItemId[], metres = 2, weapon?: WeaponId, seed = 3): { S: State; me: Officer; s: Suspect } {
  const gear = usualGear();
  gear[0] = load(items, weapon);
  const S = calm(E.newMission(seed, { start: 0, gear })),
    me = S.officers[0],
    s = S.suspects[0],
    [a, b] = LIVING.flatMap((p) => LIVING.map((q) => [p, q] as const)).find(
      ([p, q]) => Math.abs(E.dist(p, q) - metres) < 0.3 && E.clearLine(S, p, q) && p.x < q.x,
    )!;
  put(me, a);
  put(s, b);
  Object.assign(me, { fx: b.x - a.x, fy: b.y - a.y });
  Object.assign(s, { fx: a.x - b.x, fy: a.y - b.y, stun: 0, armour: 'none', hp: 2, max: 2, weapon: 'pistol' });
  for (const o of S.officers.slice(1)) o.plan = [];
  S.known[s.id] = { f: s.f, x: s.x, y: s.y, turn: 1, look: 'armed' };
  return { S, me, s };
}
function run(S: State, plan: Step[] | null, turns = 1) {
  const said: string[] = [];
  let r = E.resolveTurn(S, orders(S, plan));
  for (let t = 1; ; t++) {
    said.push(...r.log.map((e) => e.text || ''));
    if (t === turns) break;
    r = E.resolveTurn(r.state, orders(r.state));
  }
  return { S: r.state, said, r, me: r.state.officers[0], s: r.state.suspects[0] };
}

test('a loadout keeps to three slots and to gear that goes together', () => {
  const usual = usualGear()[0];
  for (const k of Object.values(KITS)) expect(k.items).toHaveLength(SLOTS);
  expect(fitLoadout(load(['flash', 'flash', 'flash', 'flash']), usual).items).toHaveLength(3);
  expect(fitLoadout(load(['ram', 'ram', 'flash']), usual).items).toEqual(['ram', 'flash']);
  expect(fitLoadout(load(['shield'], 'rifle'), usual).weapon).toBe('pistol');
  expect(fitLoadout(load([]), usual).items).toEqual([]);
  expect(fitLoadout({ weapon: 'cannon', armour: 'none', items: ['toString', 4, 'gas'] }, usual)).toEqual({
    weapon: usual.weapon,
    armour: usual.armour,
    items: ['gas'],
  });
});
test('locked gear is dropped from a setup, and the kits of older versions still work', () => {
  const gear = usualGear().map(() => load(['ram', 'flash', 'shield'], 'beanbag')),
    checked = checkSetup(house, { start: 0, gear }, ['ram']);
  for (const l of checked.gear) {
    expect(l.items).toEqual(['ram', 'flash']);
    expect(['pistol', 'beanbag']).not.toContain(l.weapon);
  }
  expect(checkSetup(house, { start: 0, gear }).gear[0].items).toEqual(['ram', 'flash', 'shield']);
  expect(gearOf({ kits: ['breacher', 'tank'] }).map((l) => l.weapon)).toEqual([
    'shotgun',
    ...usualGear()
      .slice(1)
      .map((l) => l.weapon),
  ]);
  for (const id of NEW_GEAR) if (id !== 'ammo' && !(id in WEAPON)) expect(ITEM_IDS).toContain(id);
});
test('officers start with what their slots hold', () => {
  const { me } = duel(['wedge', 'wedge', 'taser']);
  expect(me).toMatchObject({ wedge: 2 * ITEMS.wedge.each, taser: ITEMS.taser.each, flash: 0, ram: 0 });
});

test('the ram opens a locked and wedged door at the first blow, and knocks back whoever is behind it', () => {
  const { S, me, s } = duel(['ram']),
    [a, b] = E.SIDES[HALL],
    hall = E.zone(a) === 'Hall' ? a : b;
  put(me, hall);
  put(s, hall === a ? b : a);
  Object.assign(S.doors[HALL], { locked: true, wedged: true });
  const { r } = run(S, [{ k: 'ram', d: HALL }]);
  expect(r.state.doors[HALL]).toMatchObject({ open: true, locked: false, wedged: false });
  expect(r.frames[GEAR.ram.time + 2].suspects[0].look).toBe('stunned');
});
test('a trap still goes off under the ram', () => {
  const { S, me } = duel(['ram']);
  put(
    me,
    E.SIDES[HALL].find((t) => E.zone(t) === 'Hall')!,
  );
  S.doors[HALL].trapped = true;
  expect(run(S, [{ k: 'ram', d: HALL }]).me.hp).toBeLessThan(me.max);
});

test('pepper spray stuns up close, is used up, and leaves time for the arrest', () => {
  const { S, s } = duel(['pepper'], 4);
  // Nobody gives up at the first shout here
  Object.assign(S, { seed: 5 });
  s.morale = 200;
  const after = run(
    S,
    [
      { k: 'pepper', id: s.id },
      { k: 'arrest', id: s.id },
    ],
    3,
  );
  expect(after.said.join()).toMatch(/blinded by pepper spray/);
  expect(after.s.mode).toBe('cuffed');
  expect(after.me.pepper).toBe(ITEMS.pepper.each - 1);
  expect(after.S.stats).toMatchObject({ shots: 0, bad: 0, arrests: 1 });
});
test('the taser reaches further, but armour stops it', () => {
  for (const armour of ['none', 'light'] as const) {
    const { S, s } = duel(['taser'], 5);
    s.armour = armour;
    // Whatever the roll, one of these seeds hits
    const said = Array.from({ length: 6 }, (_, seed) => run({ ...S, seed }, [{ k: 'taser', id: s.id }]).said).flat();
    expect(said.some((t) => /dropped by the taser/.test(t))).toBe(armour === 'none');
    expect(said.some((t) => /Armour stops the taser/.test(t))).toBe(armour === 'light');
  }
});
test('a pair can be sent in with a taser, and the partner covers', () => {
  const { S, s } = duel(['flash'], 5),
    [, b1, b2] = S.officers;
  const spots = around(s).filter((t) => E.dist(t, s) > 2 && !E.CHOKE[E.I(t)] && !E.same(t, S.officers[0]));
  put(b1, spots[0]);
  put(b2, spots[3]);
  b2.taser = 2;
  let T = S;
  for (let t = 0; t < 5; t++)
    T = E.resolveTurn(T, orders(T, [], t ? null : { blue: { k: 'taser', id: s.id, g: 1 } })).state;
  expect(T.officers[2].taser).toBeLessThan(2);
  expect(E.cannot(S, [b1], 'taser')).toBe('No taser cartridges left');
});

test('a beanbag never kills, and the rules for shooting still hold', () => {
  for (let seed = 0; seed < 8; seed++) {
    const { S, s } = duel([], 2, 'beanbag');
    S.seed = seed;
    S.officers[0].mode = 'aggressive';
    const r = E.resolveTurn(S, orders(S, [], null, 'aggressive'));
    expect(r.state.suspects[0].hp).toBe(s.hp);
    if (r.log.some((e) => e.type === 'bean')) expect(r.state.stats.bad).toBeGreaterThan(0);
  }
});

test('a sensor tells when someone opens the door out of sight, and nothing before that', () => {
  const S = calm(E.newMission(3)),
    s = S.suspects[0],
    [a, b] = E.SIDES[HALL];
  S.doors[HALL].sensor = true;
  put(s, a);
  Object.assign(s, { stun: 0, mode: 'wary', goal: { ...b }, drawn: 9 });
  expect(teamView(E, S).doors[HALL]).toMatchObject({ sensor: true, open: false });
  const { r } = run(S, []);
  expect(r.log.filter((e) => e.type === 'sensor' && e.seen)).toHaveLength(1);
  expect(teamView(E, r.state).doors[HALL].open).toBe(true);
  // The team has not seen who it was
  expect(r.state.known[s.id]).toBeUndefined();
});
test('you get your own sensor back when you open that door quietly', () => {
  const { S, me } = duel(['sensor']);
  put(
    me,
    E.SIDES[HALL].find((t) => E.zone(t) === 'Hall')!,
  );
  const set = run(S, [{ k: 'sensor', d: HALL }]);
  expect(set.S.doors[HALL].sensor).toBe(true);
  expect(set.me.sensor).toBe(ITEMS.sensor.each - 1);
  expect(E.cannot(set.S, set.S.officers, 'sensor', HALL)).toBe('Already has a sensor');
  expect(run(set.S, [{ k: 'open', d: HALL }]).me.sensor).toBe(ITEMS.sensor.each);
});

test('the shield stops shots from the front, but not a rifle and not from behind', () => {
  const hurt = (items: ItemId[], weapon: WeaponId, turned = false) => {
    let hits = 0;
    for (let seed = 0; seed < 12; seed++) {
      const { S, me, s } = duel(items, 3, 'pistol');
      S.seed = seed;
      Object.assign(s, { mode: 'fight', aim: 5, weapon });
      if (turned) Object.assign(me, { fx: -me.fx, fy: -me.fy });
      // Too stunned to turn round, or busy watching the suspect
      const r = E.resolveTurn(
        S,
        orders(S, turned ? [{ k: 'face', to: { f: me.f, x: me.x + me.fx, y: me.y + me.fy } }] : []),
      );
      const first = r.log.find((e) => e.type === 'shot' && e.who === s.id);
      if (first?.hit) hits++;
    }
    return hits;
  };
  expect(hurt(['shield'], 'pistol')).toBe(0);
  expect(hurt([], 'pistol')).toBeGreaterThan(0);
  expect(hurt(['shield'], 'rifle')).toBeGreaterThan(0);
  expect(hurt(['shield'], 'pistol', true)).toBeGreaterThan(0);
});

test('tear gas hangs for ten seconds, wears suspects down and drives them out', () => {
  let left = 0;
  for (let seed = 0; seed < 10; seed++) {
    const { S, me, s } = duel(['gas'], 4);
    S.seed = seed;
    put(
      me,
      E.SIDES[HALL].find((t) => E.zone(t) === 'Hall')!,
    );
    // Thrown already, with nobody there to see
    S.gas = [{ f: s.f, x: s.x, y: s.y, left: GEAR.gas.lasts }];
    s.fx = -1;
    put(me, S.officers[1]);
    put(me, around(S.officers[1])[2]);
    const one = run(S, []);
    expect(one.s.morale).toBeLessThan(s.morale);
    expect(one.r.frames[1].gas).toHaveLength(1);
    const two = run(S, [], 3);
    expect(two.S.gas).toBeUndefined();
    if (E.zone(two.s) !== 'Living room') left++;
  }
  expect(left).toBeGreaterThan(4);
});
test('a pair opens a door, throws tear gas and stays out', () => {
  const S = calm(E.newMission(3)),
    hall = around(E.SIDES[HALL].find((t) => E.zone(t) === 'Hall')!).filter((t) => !E.CHOKE[E.I(t)]);
  S.officers.forEach((o, i) => put(o, hall[i]));
  S.officers[1].gas = 1;
  const plan = orders(S, [], { blue: { k: 'gasin', d: HALL, g: 1 } });
  let T = E.resolveTurn(S, plan).state,
    gas = !!T.gas;
  for (let t = 0; t < 3; t++) {
    T = E.resolveTurn(T, orders(T, [])).state;
    gas ||= !!T.gas;
  }
  expect(gas).toBe(true);
  expect(T.officers[1].gas).toBe(0);
  for (const o of T.officers.slice(1, 3)) expect(E.zone(o)).not.toBe('Living room');
});

test('the preview uses the new gear without giving anything away', () => {
  const { S, s } = duel(['taser', 'gas', 'pepper'], 4);
  const view = teamView(E, S);
  expect(believedState(view).suspects[0].armour).toBe('none');
  const r = E.resolveTurn(believedState(view), orders(S, [{ k: 'taser', id: s.id }]), true);
  expect(r.log.some((e) => /misses|Armour/.test(e.text || ''))).toBe(false);
  expect(r.state.officers[0].taser).toBe(1);
});

test('pepper balls blind through armour, wound nobody and make giving up likelier', () => {
  const { S, s } = duel(['flash'], 5, 'pepperball');
  Object.assign(s, { mode: 'fight', aim: 0, armour: 'light', morale: 60 });
  const { S: T, r } = run(S, []);
  expect(r.log.map((e) => e.text).join()).toMatch(/blinded by pepper powder/);
  expect(T.suspects[0].hp).toBe(s.hp);
  expect(T.suspects[0].morale).toBeLessThan(60);
  expect(T.suspects[0].gassed).toBe(1);
});
test('a first aid kit gets one wounded officer back to full strength, and no more', () => {
  const { S, me } = duel(['firstaid'], 5),
    mate = S.officers[1];
  S.suspects[0].stun = 1e6;
  put(mate, around(me)[1]);
  mate.hp = 1;
  me.hp = 1;
  const { S: T } = run(
    S,
    [
      { k: 'aid', id: mate.id },
      { k: 'aid', id: me.id },
    ],
    3,
  );
  expect(T.officers[1].hp).toBe(mate.max);
  expect(T.officers[0]).toMatchObject({ hp: 1, firstaid: 0 });
  expect(E.cannot(T, [T.officers[0]], 'aid')).toBeTruthy();
});
test('a pair with a kit comes to the wounded officer', () => {
  const { S, me } = duel([], 5);
  S.suspects[0].stun = 1e6;
  S.officers.slice(1).forEach((o, i) => put(o, around(me)[4 + i]));
  S.officers[2].firstaid = 1;
  me.hp = 1;
  let T = E.resolveTurn(S, orders(S, [], { blue: { k: 'aid', id: me.id } })).state;
  T = E.resolveTurn(T, orders(T, [])).state;
  T = E.resolveTurn(T, orders(T, [])).state;
  expect(T.officers[0].hp).toBe(me.max);
});
test('the wall microphone finds people in the next room without a door, but not through music or in the open', () => {
  const { S, me, s } = duel(['wallmic'], 5);
  s.stun = 1e6;
  const hall = E.TILES.find(
    (t) => t.f === s.f && E.zone(t) === 'Hall' && E.byWall(t) && E.dist(t, s) <= GEAR.wallmic.reach,
  )!;
  expect(hall).toBeTruthy();
  put(me, hall);
  for (const o of S.officers.slice(1)) put(o, hall);
  for (const d of S.doors) d.open = d.arch;
  for (const c of S.civs) c.mode = 'secured';
  const { S: T, said } = run(S, [{ k: 'mic' }]);
  expect(said.join()).toMatch(/Microphone: 1 person/);
  expect(T.heard).toContainEqual(expect.objectContaining({ f: s.f, x: s.x, y: s.y }));
  expect(run({ ...S, music: 'on' }, [{ k: 'mic' }]).said.join()).toMatch(/nothing but the music/);
  // Away from any wall it does nothing
  const open = LIVING.find((t) => !E.byWall(t))!;
  put(me, open);
  expect(run(S, [{ k: 'mic' }]).said.join()).not.toMatch(/Microphone/);
});
test('the bomb kit disarms a door faster, and a map can lend it to everyone', () => {
  const took = (items: ItemId[]) => {
    const { S, me } = duel(items);
    put(me, E.SIDES[HALL][0]);
    S.suspects[0].stun = 1e6;
    Object.assign(S.doors[HALL], { trapped: true, knowTrap: true });
    return E.resolveTurn(S, orders(S, [{ k: 'disarm', d: HALL }])).log.find((e) => /disarmed/.test(e.text || ''))!.t;
  };
  expect(took(['bombkit'])).toBe(GEAR.bombkit.disarm);
  expect(took([])).toBe(E.newMission(1).rules.disarm);
  const lent = createRules({ ...house, LENDS: ['bombkit'] }).newMission(1);
  expect(lent.officers.map((o) => o.bombkit)).toEqual([1, 1, 1, 1, 1]);
  expect(lent.officers.map((o) => o.flash)).toEqual(E.newMission(1).officers.map((o) => o.flash));
});

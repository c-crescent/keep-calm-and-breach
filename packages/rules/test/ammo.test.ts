import { expect, test } from 'vitest';
import { fitLoadout, usualGear } from '../src/gear.ts';
import { house } from '../src/maps/house.ts';
import { motel } from '../src/maps/motel.ts';
import { createRules } from '../src/rules.ts';
import type { AmmoId, ArmourId, State, Step, WeaponId } from '../src/types.ts';
import { believedState, teamView } from '../src/view.ts';
import { doorId, E, orders } from '../tools/play.ts';
import { calm, put } from './scene.ts';

const HALL = doorId('Hall to living room'),
  usual = usualGear()[0];

/** Your officer, aggressive, in line with a suspect three metres away who has just drawn. behind: a hostage stands
    past them in the same line. */
function shootout(
  ammo: AmmoId | undefined,
  armour: ArmourId,
  seed: number,
  behind = false,
  weapon: WeaponId = 'pistol',
) {
  const gear = usualGear();
  gear[0] = { weapon, ...(ammo ? { ammo } : {}), armour: 'light', items: [] };
  const S = calm(E.newMission(seed, { start: 0, gear })),
    me = S.officers[0],
    s = S.suspects[0],
    row = (y: number) => E.ZT['Living room'].filter((t) => t.y === y).sort((a, b) => a.x - b.x);
  const line = row(14);
  put(me, line[0]);
  put(s, line[3]);
  Object.assign(me, { fx: 1, fy: 0 });
  const hits = armour === 'none' ? 2 : 3;
  Object.assign(s, { fx: 1, fy: 0, stun: 40, mode: 'fight', armour, hp: hits, max: hits, morale: 500 });
  S.civs.forEach((c) => put(c, E.ZT['Garage'][c.n]));
  if (behind) {
    put(S.civs[0], line[4]);
    S.civs[0].comply = 1;
  }
  for (const o of S.officers.slice(1)) o.plan = [];
  return E.resolveTurn(S, orders(S, [], null, 'aggressive'));
}
/** How many hits it took to put them down, over many seeds. */
function hitsNeeded(ammo: AmmoId | undefined, armour: ArmourId) {
  const l: number[] = [];
  for (let seed = 1; seed < 40; seed++) {
    const { log, state } = shootout(ammo, armour, seed);
    if (state.suspects[0].hp <= 0) l.push(log.filter((e) => e.type === 'shot' && e.hit && e.off).length);
  }
  expect(l.length).toBeGreaterThan(5);
  return [Math.min(...l), Math.max(...l)];
}

test('piercing rounds ignore armour, hollow-points do more without it and less against it', () => {
  expect(hitsNeeded(undefined, 'none')).toEqual([2, 2]);
  expect(hitsNeeded(undefined, 'light')).toEqual([3, 3]);
  expect(hitsNeeded('pierce', 'none')).toEqual([2, 2]);
  expect(hitsNeeded('pierce', 'light')).toEqual([2, 2]);
  expect(hitsNeeded('hollow', 'none')).toEqual([1, 1]);
  expect(hitsNeeded('hollow', 'light')[1]).toBeGreaterThan(3);
});
test('only piercing rounds go through and hurt whoever stands behind', () => {
  const hurt = (ammo?: AmmoId) =>
    Array.from({ length: 25 }, (_, seed) => shootout(ammo, 'light', seed + 1, true)).filter((r) =>
      r.log.some((e) => /goes through/.test(e.text || '')),
    );
  expect(hurt('pierce').length).toBeGreaterThan(3);
  expect(hurt('pierce').some((r) => r.state.civs[0].hp < 2)).toBe(true);
  expect(hurt()).toEqual([]);
  expect(hurt('hollow')).toEqual([]);
});
test('a loadout keeps its rounds, but only known and unlocked ones that fit the gun', () => {
  const load = { ...usual, weapon: 'rifle', ammo: 'pierce' };
  expect(fitLoadout(load, usual).ammo).toBe('pierce');
  expect(fitLoadout(load, usual, ['ram'])).not.toHaveProperty('ammo');
  expect(fitLoadout({ ...load, ammo: 'toString' }, usual)).not.toHaveProperty('ammo');
  expect(fitLoadout({ ...load, weapon: 'beanbag' }, usual)).not.toHaveProperty('ammo');
  // What a locker from before 0.6 holds stays as it was
  expect(fitLoadout(usual, usual)).toEqual(usual);
});

/** Your officer in the hall with this gun, at the living room door. */
function atDoor(weapon: WeaponId, door: object, plan: Step[] = [{ k: 'breach', d: HALL }]) {
  const gear = usualGear();
  gear[0] = { weapon, armour: 'light', items: [] };
  const S: State = calm(E.newMission(3, { start: 0, gear }));
  put(
    S.officers[0],
    E.SIDES[HALL].find((t) => E.zone(t) === 'Hall')!,
  );
  for (const o of S.officers.slice(1)) o.plan = [];
  Object.assign(S.doors[HALL], door);
  return { S, r: E.resolveTurn(S, orders(S, plan)) };
}
test('the breaching shotgun opens a locked door every time, and a wedge stops it', () => {
  expect(atDoor('breachgun', { locked: true }).r.state.doors[HALL]).toMatchObject({ open: true, locked: false });
  expect(atDoor('smg', { locked: true }).r.state.doors[HALL].open).toBe(false);
  const { S, r } = atDoor('breachgun', { locked: true, wedged: true });
  expect(r.state.doors[HALL]).toMatchObject({ open: false, locked: false, wedged: true });
  expect(E.cannot(S, [S.officers[0]], 'breach', HALL)).toMatch(/wedge/);
  expect(E.cannot(S, [S.officers[1]], 'breach', HALL)).toBe('No breaching shotgun');
  expect(atDoor('breachgun', { trapped: true }).r.log.some((e) => e.type === 'blast')).toBe(true);
});
test('a pair goes in behind the breaching shotgun, whoever carries it', () => {
  const gear = usualGear();
  gear[2] = { weapon: 'breachgun', armour: 'light', items: [] };
  const front = doorId('Front door');
  let S = calm(E.newMission(3, { start: 0, gear }));
  S.doors[front].locked = true;
  for (let t = 0; t < 4; t++)
    S = E.resolveTurn(S, orders(S, [], t ? null : { blue: { k: 'breach', d: front, g: 1 } })).state;
  expect(S.doors[front].open).toBe(true);
  expect(S.officers.slice(1, 3).every((o) => E.zone(o) === 'Hall')).toBe(true);
});

test('most suspects at the motel wear armour, few elsewhere, and the team is not told who', () => {
  const share = (R: typeof E) => {
      const all = Array.from({ length: 60 }, (_, seed) => R.newMission(seed).suspects.slice(1)).flat();
      return all.filter((s) => s.armour !== 'none').length / all.length;
    },
    R = createRules(motel);
  expect(share(R)).toBeGreaterThan(0.5);
  expect(share(createRules(house))).toBeLessThan(0.25);
  const V = teamView(R, R.newMission(4));
  expect(JSON.stringify(V)).not.toMatch(/"armoured"/);
  for (const s of believedState(V).suspects) expect(s.armour).toBe('none');
});

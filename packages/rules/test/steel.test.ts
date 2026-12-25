import { expect, test } from 'vitest';
import { bank } from '../src/maps/bank.ts';
import { flats } from '../src/maps/flats.ts';
import { STEEL } from '../src/numbers.ts';
import { createRules, type Rules } from '../src/rules.ts';
import type { State, Step, Tile } from '../src/types.ts';
import { orders } from '../tools/play.ts';
import { calm, put } from './scene.ts';

const B = createRules(bank),
  F = createRules(flats);
const id = (R: Rules, name: string) => R.DOORS.find((d) => d.name === name)!.id;
/** One stunned suspect far from the action keeps the mission going. The steel is shut as it is in play. */
function quiet(R: Rules, seed = 3): State {
  const S = calm(R.newMission(seed));
  for (const c of S.civs) c.mode = 'secured';
  for (const d of R.DOORS) if (d.kind === 'steel') S.doors[d.id].locked = true;
  put(
    S.suspects[0],
    R.TILES.findLast((t) => R.zone(t) === (R === B ? 'Viewing room' : 'Flat 8'))!,
  );
  return S;
}
const you = (S: State) => S.officers.find((o) => o.id === S.player)!;
const steel = B.DOORS.filter((d) => d.kind === 'steel');

test('steel cannot be kicked, rammed, listened at or looked under, and the other ways stay', () => {
  const S = quiet(B);
  for (const o of S.officers) Object.assign(o, { ram: true, sensor: 1 });
  for (const d of steel) {
    for (const k of ['kick', 'ram', 'listen', 'camera'] as const)
      expect(B.cannot(S, S.officers, k, d.id), `${k} at ${d.name}`).toBeTruthy();
    for (const k of ['open', 'blow', 'knock', 'wedge'] as const)
      expect(B.cannot(S, S.officers, k, d.id), `${k} at ${d.name}`).toBeFalsy();
  }
  // A plan written before is turned down too, and the rest of it goes on
  const d = steel[0].id;
  for (const k of ['kick', 'ram'] as const) {
    let T: State = structuredClone(S);
    put(you(T), B.SIDES[d][0]);
    T = B.resolveTurn(T, orders(T, [{ k, d } as Step])).state;
    expect(T.doors[d].open, k).toBe(false);
    expect(you(T).plan.length, k).toBe(0);
  }
});
test('picking steel takes twelve seconds, and work already done stays with the door', () => {
  const d = steel[0].id;
  let S = quiet(B);
  put(you(S), B.SIDES[d][0]);
  S = B.resolveTurn(S, orders(S, [{ k: 'open', d } as Step])).state;
  const before = S.doors[d].picked!;
  expect(before).toBeGreaterThan(0);
  expect(before).toBeLessThan(STEEL.pick);
  // Called off for a turn, then taken up again
  S = B.resolveTurn(S, orders(S, [])).state;
  expect(S.doors[d].picked).toBe(before);
  let turns = 1;
  while (!S.doors[d].open && turns++ < 6) S = B.resolveTurn(S, orders(S, [{ k: 'open', d } as Step])).state;
  expect(S.doors[d].open).toBe(true);
  expect(turns).toBeLessThanOrEqual(4);
});
test('the desk in the security room unlocks every steel door, for you and for a pair', () => {
  const [f, x, y] = bank.RELEASE!,
    near = (t: Tile) => Math.abs(t.x - x) + Math.abs(t.y - y),
    room = B.TILES.filter((t) => B.zone(t) === 'Security room' && t.f === f).sort((a, b) => near(a) - near(b));
  for (const pair of [false, true]) {
    let S = quiet(B);
    S.officers.forEach((o, i) => put(o, room[i]));
    expect(S.steel).toBe('locked');
    const cmd = pair ? { blue: { k: 'release' as const, g: 1 as const } } : {};
    for (let t = 0; t < 4 && S.steel === 'locked'; t++)
      S = B.resolveTurn(S, orders(S, pair || t ? [] : [{ k: 'release' }], t ? {} : cmd)).state;
    expect(S.steel, pair ? 'a pair' : 'you').toBe('released');
    for (const d of steel) expect(S.doors[d.id].locked, d.name).toBe(false);
    expect(B.cannot(S, S.officers, 'release')).toBeTruthy();
  }
});
test('the tunnel leads to the vault without opening any steel, the street does not', () => {
  const shut = new Set(steel.map((d) => d.id));
  const reach = (from: Tile) => {
    const seen = new Set([B.I(from)]),
      queue = [from];
    for (const a of queue)
      for (const t of B.TILES) {
        if (t.f !== a.f || Math.abs(t.x - a.x) + Math.abs(t.y - a.y) !== 1 || seen.has(B.I(t))) continue;
        const d = B.DOORS.find((q) => q.f === t.f && q.x === t.x && q.y === t.y);
        if (d && shut.has(d.id)) continue;
        seen.add(B.I(t));
        queue.push(t);
      }
    return new Set(queue.map((t) => B.zone(t)));
  };
  const S = B.newMission(1, { start: 2 });
  expect(reach(S.officers[0])).toContain('Vault');
  expect(reach(B.newMission(1, { start: 0 }).officers[0])).not.toContain('Vault');
});
test('a thin door gives at the first kick, locked or not', () => {
  const d = id(F, F.DOORS.find((q) => q.kind === 'door')!.name);
  for (let seed = 0; seed < 12; seed++) {
    let S = quiet(F, seed);
    S.doors[d].locked = true;
    put(you(S), F.SIDES[d][0]);
    S = F.resolveTurn(S, orders(S, [{ k: 'kick', d } as Step])).state;
    expect(S.doors[d].open, 'seed ' + seed).toBe(true);
  }
});

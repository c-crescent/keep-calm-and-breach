import { expect, test } from 'vitest';
import { E, orders } from '../tools/play.ts';

test('sight is the same both ways, and agrees with the map', () => {
  let wrong = 0;
  for (let i = 0; i < E.TILES.length; i += 3)
    for (const b of E.TILES) {
      const a = E.TILES[i],
        los = E.los(a, b);
      if (los >= 0 !== !!E.M.sight(a, b, () => true) || los !== E.los(b, a)) wrong++;
    }
  expect(wrong).toBe(0);
});
test('the same orders always give the same result, also through a save, and the input is left alone', () => {
  for (let seed = 0; seed < 12; seed++) {
    let S = E.newMission(seed);
    for (let t = 0; t < 6; t++) {
      const o = orders(S, [], t % 3 ? null : { k: 'open', d: t ? 3 : 0 }),
        before = JSON.stringify(S),
        a = E.resolveTurn(S, o),
        b = E.resolveTurn(JSON.parse(before), JSON.parse(JSON.stringify(o)));
      expect(JSON.stringify(S) === before).toBe(true);
      expect(JSON.stringify(a) === JSON.stringify(b)).toBe(true);
      S = a.state;
    }
  }
});
test('every mission in the house has 4 or 5 suspects, about as often each, and nobody shares a tile', () => {
  const count: Record<number, number> = {};
  for (let i = 0; i < 2000; i++) {
    const S = E.newMission(i * 7919),
      n = S.suspects.length;
    count[n] = (count[n] || 0) + 1;
    if (new Set([...S.suspects, ...S.civs].map(E.I)).size !== n + S.civs.length)
      throw Error('two on a tile, ' + S.seed);
  }
  expect(Object.keys(count)).toEqual(['4', '5']);
  expect(Math.min(count[4], count[5])).toBeGreaterThan(850);
});

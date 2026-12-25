import { createMap } from '../../rules/src/map.ts';
import { MAPS } from '@kcb/rules';
import { expect, test } from 'vitest';
import { bankStory } from '../src/maps/bank.ts';
import { clinicStory } from '../src/maps/clinic.ts';
import { clubStory } from '../src/maps/club.ts';
import { flatsStory } from '../src/maps/flats.ts';
import { houseStory } from '../src/maps/house.ts';
import { lodgeStory } from '../src/maps/lodge.ts';
import { shopStory } from '../src/maps/shop.ts';
import { glow, pool, reachOf, type Flicker } from '../src/shade.ts';

// A room three tiles wide: walls at x = 0 and x = 4
const walls = (x: number) => x === 0 || x === 4;

test('light stops at a wall, a little way in', () => {
  expect(reachOf(2.5, 2.5, 0, 9, walls)).toBeCloseTo(1.8);
  expect(reachOf(2.5, 2.5, Math.PI, 9, walls)).toBeCloseTo(1.8);
  expect(reachOf(2.5, 2.5, 0, 9, walls, 0)).toBeCloseTo(1.5);
  expect(reachOf(2.5, 2.5, Math.PI / 2, 9, walls)).toBe(9);
});
test('a lamp that stands in a wall still shines out of it', () => {
  expect(reachOf(0.5, 2.5, 0, 9, walls)).toBeCloseTo(3.8);
});
test('a beam starts at the torch and stays inside its width', () => {
  const beam = pool(2, 2, 3, () => false, { angle: 0, width: 1 });
  expect(beam[0]).toEqual([2, 2]);
  for (const [x, y] of beam.slice(1)) expect(Math.abs(Math.atan2(y - 2, x - 2))).toBeLessThanOrEqual(0.5001);
});
test('no lamp flashes more than three times a second', () => {
  for (const kind of ['tv', 'tube', 'fire', 'beat', 'sweep', undefined] as (Flicker | undefined)[])
    for (let from = 0; from < 20_000; from += 1000) {
      // A flash: brighter by a fifth or more, and then darker by as much
      let flashes = 0,
        low = 1,
        high = 0;
      for (let ms = from; ms < from + 1000; ms += 10) {
        const v = glow(kind, ms, 1);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
        if (high) {
          high = Math.max(high, v);
          if (v < high - 0.2) {
            flashes++;
            high = 0;
            low = v;
          }
        } else {
          low = Math.min(low, v);
          if (v > low + 0.2) high = v;
        }
      }
      expect(flashes).toBeLessThanOrEqual(3);
    }
});
test.each(
  [houseStory, clinicStory, shopStory, clubStory, lodgeStory, flatsStory, bankStory].map((s) => [s.title, s] as const),
)('the lamps of %s fit it', (_, story) => {
  const data = MAPS.find(
      (m) =>
        m.SPAWNS.squad.length === story.ways.length &&
        Object.keys(story.notes).every((r) => m.ROOMS.some((q) => q[1] === r)),
    )!,
    M = createMap(data);
  for (const [f, x, y, reach, colour] of story.light.lamps) {
    expect([0, 1]).toContain(f);
    expect(x > 0 && x < M.W && y > 0 && y < M.H).toBe(true);
    // Inside a wall it would light nothing but the wall
    expect(M.cell(f, Math.floor(x), Math.floor(y)), `lamp at ${f}, ${x}, ${y}`).not.toBe('#');
    expect(reach).toBeLessThan(12);
    expect(colour).toMatch(/^#[0-9a-f]{6}$/);
  }
});

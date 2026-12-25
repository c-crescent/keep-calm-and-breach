import { expect, test } from 'vitest';
import { MAPS } from '../src/index.ts';
import { createMap } from '../src/map.ts';
import { createRules } from '../src/rules.ts';
import type { Tile } from '../src/types.ts';

// All of these checks run on every map

const key = (p: Tile) => p.f + ',' + p.x + ',' + p.y;

for (const data of MAPS) {
  const M = createMap(data),
    all: Tile[] = [];
  M.each((p) => all.push(p));

  test(data.id + ': every tile can be reached, and every step can be taken back', () => {
    const [f, x, y] = data.SPAWNS.squad[0].at[0],
      seen = new Set([key({ f, x, y })]),
      queue: Tile[] = [{ f, x, y }];
    for (const p of queue)
      for (const [t] of M.steps(p))
        if (!seen.has(key(t))) {
          seen.add(key(t));
          queue.push(t);
        }
    expect(all.filter((p) => !seen.has(key(p)))).toEqual([]);
    for (const p of all)
      for (const [t] of M.steps(p)) if (!M.steps(t).some(([q]) => key(q) === key(p))) throw Error('one way: ' + key(p));
  });
  test(data.id + ': furniture stands inside rooms', () => {
    for (const o of M.FURNITURE)
      for (let y = o.y; y < o.y + o.h; y++)
        for (let x = o.x; x < o.x + o.w; x++) {
          expect('scT').toContain(M.cell(o.f, x, y));
          expect(M.ROOMS.some(([f, , a, b, w, h]) => f === o.f && x >= a && x < a + w && y >= b && y < b + h)).toBe(
            true,
          );
        }
  });
  test(data.id + ': every door joins two rooms and is clear on both sides', () => {
    for (const d of M.DOORS) {
      const [a, b] = M.sides(d);
      expect([M.solid(a.f, a.x, a.y), M.solid(b.f, b.x, b.y)], d.name).toEqual([false, false]);
      expect(M.room(a), d.name).not.toBe(M.room(b));
    }
  });
  test(data.id + ': people start on open floor, each on their own tile', () => {
    const { leader, suspects, civilians, squad } = data.SPAWNS,
      people = [...leader, ...suspects, ...civilians];
    expect(new Set(people.map(String)).size).toBe(people.length);
    for (const [f, x, y] of [...people, ...squad.flatMap((s) => s.at)]) expect('.,').toContain(M.cell(f, x, y));
  });
  test(data.id + ': every mission has as many suspects and hostages as the map says, with places to spare', () => {
    const { count, hostages, suspects } = data.SPAWNS,
      R = createRules(data),
      met = new Set<number>();
    for (let seed = 0; seed < 300; seed++) {
      const S = R.newMission(seed);
      met.add(S.suspects.length);
      expect(S.civs.length, 'seed ' + seed).toBe(hostages);
    }
    expect([Math.min(...met), Math.max(...met)]).toEqual(count);
    // With twice as many places as suspects, a second attempt can't be played from memory
    expect(suspects.length).toBeGreaterThanOrEqual(2 * (count[1] - 1));
  });
  test(data.id + ': if you can see them, they can see you', () => {
    const open = () => true;
    let wrong = 0;
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++)
        if (!M.sight(all[i], all[j], open) !== !M.sight(all[j], all[i], open)) wrong++;
    expect(wrong).toBe(0);
  });
}

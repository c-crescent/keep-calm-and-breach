/* The changed maps of a run: every pairing of doors has to hold together, and every way in that stays open has to work. */
import { expect, test } from 'vitest';
import { changedMap, drawChanges, openWay } from '../src/changes.ts';
import { MAPS } from '../src/index.ts';
import { createMap } from '../src/map.ts';
import { createRules } from '../src/rules.ts';
import { readSave, writeSave } from '../src/saves.ts';
import type { Changes, MapData, Tile } from '../src/types.ts';
import { play } from '../tools/play.ts';

const CHANGING = MAPS.filter((m) => m.CHANGES);
/** Every door walled up with every door knocked through. */
const pairings = ({ CHANGES }: MapData) =>
  CHANGES!.walls.flatMap((walled) =>
    (CHANGES!.doors || [undefined]).map((opened): Changes => ({ walled, ...(opened ? { opened } : {}), shut: 0 })),
  );
const named = (c: Changes) => c.walled + (c.opened ? ' and ' + c.opened[3] : '');
const key = (p: Tile) => p.f + ',' + p.x + ',' + p.y;

test('the house, the shop and the health centre change', () => {
  expect(CHANGING.map((m) => m.id)).toEqual(['house', 'clinic', 'shop']);
});

for (const data of CHANGING) {
  test(data.id + ': the lists name doors that are there, inside the building', () => {
    for (const name of data.CHANGES!.walls) expect(data.DOORS.find((d) => d[3] === name)?.[4], name).toBe('door');
    const M = createMap(data);
    for (const [f, x, y, name] of data.CHANGES!.doors || []) expect(M.cell(f, x, y), name).toBe('#');
  });

  for (const changes of pairings(data)) {
    const changed = changedMap(data, changes);
    test(`${data.id} with ${named(changes)}: every tile can be reached, and every door is clear`, () => {
      const M = createMap(changed),
        all: Tile[] = [];
      M.each((p) => all.push(p));
      const [f, x, y] = changed.SPAWNS.squad[0].at[0],
        seen = new Set([key({ f, x, y })]),
        queue: Tile[] = [{ f, x, y }];
      for (const p of queue)
        for (const [t] of M.steps(p))
          if (!seen.has(key(t))) {
            seen.add(key(t));
            queue.push(t);
          }
      expect(all.filter((p) => !seen.has(key(p)))).toEqual([]);
      for (const d of M.DOORS) {
        const [a, b] = M.sides(d);
        expect([M.solid(a.f, a.x, a.y), M.solid(b.f, b.x, b.y)], d.name).toEqual([false, false]);
        expect(M.room(a), d.name).not.toBe(M.room(b));
      }
    });
    test.each(data.SPAWNS.squad.map((s, i) => [s.name, i] as const))(
      `${data.id} with ${named(changes)}: can be won from the %s`,
      (_, start) => {
        const R = createRules(changed),
          won = [1, 2, 3, 4, 5, 6].some(
            (seed) => play(seed, 'open', 'justified', 300, undefined, R, start).over === 'won',
          );
        expect(won).toBe(true);
      },
      120_000,
    );
  }

  test(data.id + ': the draw is the same every time, and in time uses everything', () => {
    const drawn = Array.from({ length: 300 }, (_, seed) => drawChanges(data, seed)!),
      met = (of: (c: Changes) => unknown) => new Set(drawn.map(of)).size;
    expect(drawChanges(data, 7)).toEqual(drawn[7]);
    expect(met((c) => c.walled)).toBe(data.CHANGES!.walls.length);
    expect(met((c) => c.shut)).toBe(3);
    const dark = drawn.filter((c) => c.dark).length;
    expect(dark).toBeGreaterThan(60);
    expect(dark).toBeLessThan(140);
  });
}

test('a closed way keeps its place, and another is used instead', () => {
  const house = CHANGING[0],
    changed = changedMap(house, { walled: 'Hall to garage', shut: 0 });
  expect(changed.SPAWNS.squad.map((s) => !!s.closed)).toEqual([true, false, false]);
  expect([openWay(changed, 0), openWay(changed, 2)]).toEqual([1, 2]);
  expect(changedMap(house, undefined)).toBe(house);
});

test('a save keeps the changes it was begun with', () => {
  const house = CHANGING[0],
    changed = drawChanges(house, 11)!,
    state = createRules(changedMap(house, changed)).newMission(11, { changed }),
    save = readSave(writeSave({ state, log: [], last: null }, null))!;
  expect(save.state.setup.changed).toEqual(changed);
});

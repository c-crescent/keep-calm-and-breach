/* Maps other than the house: made up here, to test what a map file can ask for. */
import { expect, test } from 'vitest';
import { usualGear } from '../src/gear.ts';
import { createHost } from '../src/host.ts';
import { house } from '../src/maps/house.ts';
import { createRules } from '../src/rules.ts';
import type { MapData, RoomRect } from '../src/types.ts';

/** Forty rooms in a row, three tiles each, with a door between each two. Room 20 has a tall shelf across the middle row. */
const ROW = 40;
const terrace: MapData = {
  id: 'terrace',
  W: ROW * 4 + 5,
  H: 9,
  SHELL: [[0, 2, 2, ROW * 4 + 1, 5]],
  ROOMS: Array.from({ length: ROW }, (_, i): RoomRect => [0, 'Room ' + (i + 1), 3 + i * 4, 3, 3, 3]),
  DOORS: [
    [0, 2, 4, 'Front door', 'outside'],
    ...Array.from({ length: ROW - 1 }, (_, i): MapData['DOORS'][number] => [
      0,
      6 + i * 4,
      4,
      'Door ' + (i + 1),
      'door',
    ]),
  ],
  STAIRS: [],
  HARD: ['shelf'],
  TALL: ['shelf'],
  FURNITURE: [[0, 'shelf', 4 + 19 * 4, 4, 1, 1]],
  SPAWNS: {
    squad: [{ name: 'Street', face: [1, 0], at: [0, 1, 2, 3, 4].map((i) => [0, 1, 2 + i]) }],
    leader: [[0, 3 + 30 * 4, 3]],
    count: [2, 2],
    suspects: [[0, 3 + 35 * 4, 3]],
    civilians: [[0, 5 + 30 * 4, 5]],
  },
};

test('a map can have more than 31 doors, and each one blocks sight and walking by itself', () => {
  const E = createRules(terrace),
    S = E.newMission(1);
  expect(E.DOORS.length).toBeGreaterThan(31);
  for (const d of S.doors) Object.assign(d, { open: true, locked: false, wedged: false });
  const a = { f: 0, x: 3 + 33 * 4, y: 4 },
    b = { f: 0, x: 3 + 39 * 4, y: 4 };
  expect(E.clearLine(S, a, b)).toBe(true);
  const far = E.far(S, a, b);
  // Door 2 shares its place in a 32-bit number with door 34
  S.doors[2].open = false;
  expect(E.clearLine(S, a, b)).toBe(true);
  S.doors[2].open = true;
  S.doors[34].open = false;
  expect(E.clearLine(S, a, b)).toBe(false);
  expect(E.far(S, a, b)).toBeGreaterThan(far);
});

test('nobody sees over tall furniture', () => {
  const E = createRules(terrace),
    S = E.newMission(1),
    x = 3 + 19 * 4;
  expect(E.clearLine(S, { f: 0, x, y: 4 }, { f: 0, x: x + 2, y: 4 })).toBe(false);
  expect(E.clearLine(S, { f: 0, x, y: 3 }, { f: 0, x: x + 2, y: 3 })).toBe(true);
  // The shelf itself can be seen
  expect(E.clearLine(S, { f: 0, x, y: 4 }, { f: 0, x: x + 1, y: 4 })).toBe(true);
});

test('one host plays any of its maps, and a save opens on the map it was made on', () => {
  const saved: Record<string, string> = {},
    host = createHost({
      maps: [house, terrace],
      storage: { read: (slot) => saved[slot] ?? null, write: (slot, text) => ((saved[slot] = text), true) },
      newSeed: () => 1,
    }),
    setup = { start: 0, gear: usualGear() };
  expect(host.handle({ type: 'new', map: 'terrace', setup })).toMatchObject({ view: { map: 'terrace' } });
  expect(host.handle({ type: 'orders', turn: 1, orders: { cmd: {}, officers: {} }, desk: null }).type).toBe('turn');
  host.handle({ type: 'save', slot: 'slot', desk: null });
  host.handle({ type: 'new', map: 'house', setup });
  expect(host.handle({ type: 'saves' })).toMatchObject({ saves: [{ map: 'terrace' }, { map: 'terrace' }] });
  expect(host.handle({ type: 'load', slot: 'slot' })).toMatchObject({ view: { map: 'terrace', turn: 2 } });
});

import { expect, test, vi } from 'vitest';

// Just enough of a browser, with what version 0.5 left in it: five officers and their equipment
const kept: Record<string, string> = {
  'kcb-setup': JSON.stringify({
    start: 1,
    gear: [{ weapon: 'pistol', armour: 'heavy', items: ['camera'] }, ...Array(4).fill('breacher')],
  }),
  'kcb-squad': JSON.stringify([{ name: 'Ann' }]),
};
vi.stubGlobal('matchMedia', () => ({ matches: false }));
vi.stubGlobal('location', { search: '' });
vi.stubGlobal('document', { documentElement: { classList: { toggle() {} } } });
vi.stubGlobal('localStorage', {
  getItem: (k: string) => kept[k] ?? null,
  setItem: (k: string, v: string) => void (kept[k] = v),
});
const { assign, keepSetup, placeOf, readRoster, recordOf, setup } = await import('../src/roster.ts'),
  { readFile, writeFile } = await import('../src/progress-file.ts'),
  { squad } = await import('../src/squad.ts');
const anns = { weapon: 'pistol', armour: 'heavy', items: ['camera'] };

test('the five of version 0.5 keep their names, places and equipment, and three more join', () => {
  expect(setup).toMatchObject({ start: 1, crew: [0, 1, 2, 3, 4] });
  expect(setup.gear[0]).toEqual(anns);
  expect(squad).toHaveLength(8);
  expect(squad[0].name).toBe('Ann');
  expect(placeOf(0)).toBe('You');
  expect(placeOf(7)).toBe('In reserve');
  expect(recordOf(0)).toBe('No missions yet');
});
test('equipment follows the officer, into reserve and back', () => {
  assign(6, 0);
  expect(setup.crew).toEqual([6, 1, 2, 3, 4]);
  expect(setup.gear[0]).not.toEqual(anns);
  setup.gear[0] = { weapon: 'smg', armour: 'light', items: ['wedge', 'wedge'] };
  keepSetup();
  assign(0, 3);
  expect(setup.crew).toEqual([6, 1, 2, 0, 4]);
  expect(setup.gear[3]).toEqual(anns);
  // Two who both go trade places, and take their equipment along
  assign(0, 0);
  expect(setup.crew).toEqual([0, 1, 2, 6, 4]);
  expect(setup.gear[0]).toEqual(anns);
  expect(setup.gear[3].items).toEqual(['wedge', 'wedge']);
});
test('the file brings back who goes and their equipment, and one from 0.5 changes neither', () => {
  const text = writeFile();
  assign(5, 1);
  readRoster(readFile(text).roster);
  expect(setup.crew).toEqual([0, 1, 2, 6, 4]);
  expect(setup.gear[0]).toEqual(anns);
  readRoster(undefined);
  expect(setup.crew).toEqual([0, 1, 2, 6, 4]);
});

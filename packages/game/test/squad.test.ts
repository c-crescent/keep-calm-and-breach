import { expect, test, vi } from 'vitest';

// Just enough of a browser for dom.ts to load
vi.stubGlobal('matchMedia', () => ({ matches: false }));
vi.stubGlobal('location', { search: '' });
vi.stubGlobal('document', { documentElement: { classList: { toggle() {} } } });
const { portrait } = await import('../src/portrait.ts'),
  { readFile, writeFile } = await import('../src/progress-file.ts'),
  { LOOKS, NAME_LENGTH, readSquad, TRAITS, USUAL_SQUAD } = await import('../src/squad.ts');

test('a squad from elsewhere keeps what makes sense', () => {
  for (const nonsense of [null, 'x', {}, [], [null, 3]]) expect(readSquad(nonsense)).toEqual(USUAL_SQUAD);
  const [you, one] = readSquad([
    { name: '  Ann \n  Lee-Montgomery-Smith ', look: { hair: 'bun', skin: 'plaid', face: 'toString' } },
    { name: '   ' },
  ]);
  expect(you.name).toBe('Ann Lee-Montgo');
  expect(you.name.length).toBeLessThanOrEqual(NAME_LENGTH);
  expect(you.look).toEqual({ ...USUAL_SQUAD[0].look, hair: 'bun' });
  expect(one.name).toBe(USUAL_SQUAD[1].name);
});
test('every look can be drawn', () => {
  for (const trait of TRAITS)
    for (const id of Object.keys(LOOKS[trait].of))
      for (const p of USUAL_SQUAD)
        expect(portrait({ ...p, look: { ...p.look, [trait]: id } }, '#fff')).not.toMatch(/undefined|NaN/);
});
test('a progress file reads back, and another file is refused', () => {
  expect(readFile(writeFile())).toMatchObject({ progress: { done: {} }, squad: USUAL_SQUAD });
  for (const text of ['', '{}', 'null', '{"game":"chess","progress":{}}']) expect(() => readFile(text)).toThrow();
});

import { expect, test } from 'vitest';
import { MAPS } from '../src/index.ts';
import { createRules } from '../src/rules.ts';
import { score } from '../src/score.ts';

const ended = (id: string, stats: object) => {
  const S = createRules(MAPS.find((m) => m.id === id)!).newMission(1);
  S.over = 'won';
  Object.assign(S.stats, stats);
  return S;
};

test.each(MAPS.map((m) => m.id))('%s: justified shootings cost by the share of suspects shot', (id) => {
  const n = ended(id, {}).suspects.length,
    total = (killsOk: number) => score(ended(id, { killsOk })).total;
  expect(total(0)).toBe(100);
  expect(total(n)).toBe(76);
  for (let k = 1; k <= n; k++) {
    expect(Number.isInteger(total(k))).toBe(true);
    expect(total(k)).toBeLessThan(total(k - 1));
  }
});
test('an unjustified shooting costs the same everywhere, and the rows add up to the score', () => {
  for (const { id } of MAPS) {
    const S = ended(id, { killsBad: 1, killsOk: 2, bad: 1 });
    S.officers[1].hp = 0;
    S.officers[2].hp = 1;
    S.civs[0].hp = 0;
    const { rows, total } = score(S);
    expect(rows.find(([what]) => what === 'Suspects shot, not justified')![2]).toBe(-25);
    expect(total).toBe(rows.reduce((sum, r) => sum + r[2], 100));
  }
});

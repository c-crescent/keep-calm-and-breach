/* The recording was made on version 0.1. If this fails, the rules play differently from when it was recorded:
   fix that, or, if you meant to change them, record again with npm run record -w @kcb/rules. */
import { expect, test } from 'vitest';
import recording from './recording.json' with { type: 'json' };
import { playRandom, playWhole, RANDOM, WHOLE } from '../tools/recording.ts';

const firstDifference = (a: string[], b: string[]) => {
  const t = a.findIndex((code, i) => code !== b[i]);
  return t < 0 && a.length === b.length ? 'none' : 'turn ' + (t < 0 ? b.length : t + 1);
};
test.each(Array.from({ length: RANDOM }, (_, n) => n))('random mission %i plays as recorded', (n) => {
  expect(firstDifference(playRandom(n), recording.random[n])).toBe('none');
});
test.each(WHOLE.map((m, i) => [i, ...m] as const))('whole mission %i (seed %i, %s, %s) ends as recorded', (i) => {
  const now = playWhole(WHOLE[i]);
  expect(firstDifference(now.turns, recording.whole[i].turns)).toBe('none');
  expect(now.over).toBe(recording.whole[i].over);
});

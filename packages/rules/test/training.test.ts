/* The police training house: corners everywhere, and three ways in that each have to work. */
import { expect, test } from 'vitest';
import { training } from '../src/maps/training.ts';
import { createRules } from '../src/rules.ts';
import { play } from '../tools/play.ts';

const T = createRules(training);

test('there is no long view inside while the doors are shut', () => {
  const S = T.newMission(1),
    rooms = T.TILES.filter((t) => T.zone(t) && T.zone(t) !== 'Outside');
  let longest = 0;
  for (const a of rooms)
    for (const b of rooms) if (a.f === b.f && T.clearLine(S, a, b)) longest = Math.max(longest, T.dist(a, b));
  expect(longest).toBeLessThan(10);
});
test.each(training.SPAWNS.squad.map((s, i) => [s.name, i] as const))(
  'it can be won going in from the %s alone',
  (_, start) => {
    // The plain player loses now and then. One win is enough to show that every room can be got to from here
    const won = [1, 2, 3, 4].some((seed) => play(seed, 'open', 'justified', 300, undefined, T, start).over === 'won');
    expect(won).toBe(true);
  },
  120_000,
);

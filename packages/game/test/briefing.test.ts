import { expect, test } from 'vitest';
import { maps } from '../src/maps/index.ts';

test.each(maps.map((m) => [m.data.id, m] as const))('%s: the briefing covers what the mission can hold', (_, map) => {
  const range = (text: string) => text.split(' to ').map(Number),
    { count, hostages } = map.data.SPAWNS,
    [fewest, most] = range(map.story.intel.suspects),
    [least, greatest] = range(map.story.intel.hostages);
  // The count is rough, but never too low: nobody should be shot by a suspect the briefing left out
  expect(fewest).toBeLessThan(count[0]);
  expect(most).toBe(count[1]);
  expect(least).toBeLessThan(hostages!);
  expect(greatest).toBeGreaterThan(hostages!);
});
test.each(maps.map((m) => [m.data.id, m] as const))('%s: every goal of its own has its sentence', (_, map) => {
  expect(map.story.goals?.length ?? 0).toBe(map.data.GOALS?.length ?? 0);
});

import { expect, test } from 'vitest';
import { readVolumes } from '../src/volumes.ts';

test('volumes kept by an earlier version sound as loud as they did', () => {
  const v = readVolumes({ on: true, vol: 0.5, music: 0.6 });
  expect(v.effects).toBe(0.5);
  expect(v.background).toBe(0.5);
  // It was the volume times the music squared, and is the music squared
  expect(v.music ** 2).toBeCloseTo(0.5 * 0.6 ** 2);
});

test('sound that was turned down to nothing stays off, and can be switched on again', () => {
  const v = readVolumes({ on: false, vol: 0, music: 0.7 });
  expect(v.on).toBe(false);
  expect(v.effects).toBeGreaterThan(0);
});

test('volumes are read back as they were kept', () => {
  const v = { on: false, effects: 0.1, background: 0, music: 1 };
  expect(readVolumes(JSON.parse(JSON.stringify(v)))).toEqual(v);
  expect(readVolumes(null).on).toBe(true);
});

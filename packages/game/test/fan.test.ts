import { expect, test } from 'vitest';
import { layFan, pointed, type Box } from '../src/fan.ts';

const phone = { w: 667, h: 320 },
  orders = (n: number) => Array.from({ length: n }, (_, i) => ({ w: 90 + ((i * 37) % 80), h: 34 })),
  overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test.each([2, 3, 4, 7, 8, 11, 12])('%i orders fit the screen from any spot, and none overlap', (n) => {
  for (const at of [
    { x: 0, y: 0 },
    { x: 667, y: 320 },
    { x: 333, y: 160 },
    { x: 20, y: 300 },
  ]) {
    const { boxes } = layFan(at, orders(n), phone);
    boxes.forEach((b, i) => {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(phone.w);
      expect(b.y + b.h).toBeLessThanOrEqual(phone.h);
      for (const c of boxes.slice(i + 1)) expect(overlap(b, c)).toBe(false);
    });
  }
});
test('the fan opens around the finger when there is room', () => {
  expect(layFan({ x: 333, y: 170 }, orders(6), phone).hub).toEqual({ x: 333, y: 170 });
});
test('a finger points at the order it slides towards, and at none where it started or far away', () => {
  const at = { x: 333, y: 170 },
    { boxes } = layFan(at, orders(8), phone);
  expect(pointed(boxes, at, { x: 336, y: 172 })).toBe(-1);
  boxes.forEach((b, i) => expect(pointed(boxes, at, { x: b.x + b.w / 2, y: b.y + b.h / 2 })).toBe(i));
  expect(boxes[pointed(boxes, at, { x: 300, y: 165 })].x).toBeLessThan(at.x);
  expect(boxes[pointed(boxes, at, { x: 366, y: 165 })].x).toBeGreaterThan(at.x);
  expect(pointed(boxes, at, { x: 660, y: 315 })).toBe(-1);
});

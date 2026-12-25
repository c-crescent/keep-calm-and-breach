import { readdirSync, readFileSync } from 'node:fs';
import { createRules, MAPS, type Setup, DEFAULT_KITS, type Look, type Tile } from '@kcb/rules';
import { expect, test } from 'vitest';
import { hear } from '../src/hearing.ts';
import { LOOPS, OPERATOR, SOUNDS, type Loop, type Take } from '../src/sounds.ts';
import { jolt, tension } from '../src/tension.ts';

const setup: Setup = { start: 0, kits: DEFAULT_KITS },
  E = createRules(MAPS[0]),
  mission = () => E.newMission(7, setup);

test('a closed door muffles, and an open one does not', () => {
  const S = mission(),
    door = S.doors.find((d) => !d.arch)!,
    [a, b] = E.SIDES[door.id];
  for (const d of S.doors) d.open = d.arch;
  const shut = hear(E, S, a, b);
  door.open = true;
  const open = hear(E, S, a, b);
  expect(shut.muffle).toBeGreaterThan(open.muffle);
  expect(shut.far).toBeGreaterThan(open.far);
  expect(open.muffle).toBe(0);
});

test('every place on every map can be heard from anywhere, within bounds', () => {
  for (const map of MAPS) {
    const R = createRules(map),
      S = R.newMission(7, setup),
      ear = S.officers[0];
    for (const t of R.TILES as Tile[]) {
      const h = hear(R, S, ear, t);
      for (const [v, low] of [
        [h.x, -1],
        [h.far, 0],
        [h.muffle, 0],
      ]) {
        expect(v).toBeGreaterThanOrEqual(low);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
    expect(hear(R, S, ear, ear)).toEqual({ x: 0, far: 0, muffle: 0 });
  }
});

test('music rises only with what the team can see', () => {
  const at = (look: Look, now: boolean, gone?: number) =>
    tension({ over: null, officers: [], known: { s1: { f: 0, x: 0, y: 0, turn: 1, look, now, gone } } });
  expect(tension({ over: null, officers: [], known: {} })).toBe(0);
  expect(at('threat', true)).toBe(1);
  expect(at('armed', true)).toBeGreaterThan(at('armed', false));
  expect(at('armed', false, 3)).toBe(0);
  expect(at('cuffed', true)).toBe(0);
  // A faked surrender sounds like a real one
  expect(at('fake', true)).toBe(at('up', true));
  expect(jolt({ type: 'shot', seen: true })).toBe(1);
  expect(jolt({ type: 'shot', seen: false })).toBe(0);
  // Bait and unseen movement are for the player to judge
  for (const type of ['steps', 'call', 'door']) expect(jolt({ type, seen: true })).toBe(0);
});

test('every recording is in the folder, credited and used', () => {
  const audio = new URL('../public/audio/', import.meta.url),
    credits = readFileSync(new URL('CREDITS.md', audio), 'utf8'),
    there = readdirSync(audio)
      .filter((f) => f !== 'CREDITS.md')
      .sort(),
    used = new Set([
      ...Object.values(SOUNDS as Record<string, Take>).flatMap((s) => s.files),
      ...Object.values(LOOPS as Record<string, Loop>).map((l) => l.file),
      ...Object.values(OPERATOR).flat(),
    ]);
  expect([...used].sort()).toEqual(there);
  expect(there.filter((f) => !credits.includes('`' + f + '`'))).toEqual([]);
});

test('club music and the fire are heard past the decks and the hearth they come from', () => {
  for (const id of ['club', 'lodge']) {
    const R = createRules(MAPS.find((m) => m.id === id)!),
      S = R.newMission(7, setup),
      hearth = R.M.FURNITURE.find((o) => o.kind === 'hearth'),
      from = R.M.MUSIC || hearth!,
      beside = R.TILES.filter((t) => t.f === from.f).sort((a, b) => R.dist(a, from) - R.dist(b, from))[0],
      near = hear(R, S, beside, from);
    expect(near.far).toBeLessThan(0.15);
    expect(near.muffle).toBeLessThan(0.1);
    expect(hear(R, S, S.officers[0], from).far).toBeGreaterThan(near.far);
  }
});

import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createHost } from '../src/host.ts';
import { house } from '../src/maps/house.ts';
import { readSave } from '../src/saves.ts';
import { hash } from '../tools/fingerprint.ts';

// Written by version 0.1 in a browser, five turns into a mission
const old = readFileSync(new URL('./save-0.1.json', import.meta.url), 'utf8');

test('a save from version 0.1 opens, with the draft orders, and its last turn can be replayed', () => {
  const S = JSON.parse(old).S,
    host = createHost({ maps: [house], storage: { read: () => old, write: () => true } });
  expect(host.handle({ type: 'saves' })).toMatchObject({ saves: [{ slot: 'auto', turn: S.turn }, { slot: 'slot' }] });
  const m = host.handle({ type: 'load', slot: 'auto' });
  if (m.type !== 'mission') throw Error(m.type);
  expect(m.view).toMatchObject({ map: 'house', turn: S.turn, player: S.player });
  expect(m.desk).toMatchObject({ scope: JSON.parse(old).scope, tog: JSON.parse(old).orders.tog });
  const last = host.handle({ type: 'replay' });
  if (last.type !== 'turn') throw Error(last.type);
  // Replaying the last turn ends where the save stands
  expect(hash(last.report.view.officers)).toBe(hash(m.view.officers));
});
test('anything else is not a save', () => {
  for (const text of [null, '', 'x', '{}', '[]', 'null', '{"v":3}', '{"S":{}}']) expect(readSave(text)).toBeNull();
});

import { expect, test } from 'vitest';
import { E, orders, play } from '../tools/play.ts';
import { calm, put } from './scene.ts';

test('threats, voices, doors left ajar, panic, help from hostages and the radio all happen', () => {
  const count: Record<string, number> = {
    threat: 0,
    call: 0,
    ajar: 0,
    panic: 0,
    comply: 0,
    radio: 0,
    info: 0,
    move: 0,
  };
  for (let seed = 0; seed < 30; seed++)
    play(seed, 'open', 'justified', 60, (r) => {
      for (const e of r.log) if (e.type in count) count[e.type]++;
    });
  for (const [type, n] of Object.entries(count)) expect(n, type).toBeGreaterThan(0);
});
test('a suspect forces a wedged door that is in the way', () => {
  let S = calm(E.newMission(3)),
    forced = 0;
  const goal = { f: 0, x: 12, y: 14 };
  Object.assign(put(S.suspects[0], { f: 0, x: 4, y: 14 }), { stun: 0, mode: 'calm', goal });
  S.doors[3].wedged = S.doors[5].wedged = true;
  for (let t = 0; t < 4; t++) {
    const r = E.resolveTurn(S, orders(S, []));
    S = r.state;
    if (r.log.some((e) => e.type === 'force')) forced++;
    S.suspects[0].goal ||= goal;
  }
  expect(forced).toBeGreaterThan(0);
});

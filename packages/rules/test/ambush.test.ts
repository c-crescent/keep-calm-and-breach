import { expect, test } from 'vitest';
import type { State } from '../src/types.ts';
import { CALLS } from '../src/turn/calls.ts';
import { doorId, E, orders, play } from '../tools/play.ts';
import { calm, put } from './scene.ts';

/** One wary suspect in the living room, who heard something in the hall. The team waits in the hall. */
function wary(seed: number): State {
  const S = calm(E.newMission(seed)),
    s = S.suspects[0];
  Object.assign(put(s, { f: 0, x: 5, y: 14 }), {
    stun: 0,
    mode: 'wary',
    leader: false,
    morale: 60,
    home: 'Living room',
    from: { f: 0, x: 12, y: 13 },
  });
  for (const c of S.civs) c.mode = 'secured';
  S.officers.forEach((o, i) => Object.assign(put(o, { f: 0, x: 11 + i, y: 15 }), { plan: [{ k: 'guard' }] }));
  return S;
}

test('a suspect who expects you does different things on different attempts', () => {
  const did: Record<string, number> = {};
  for (let seed = 0; seed < 80; seed++) {
    const { log } = E.resolveTurn(wary(seed), orders(wary(seed), []));
    for (const e of log)
      for (const w of ['corner beside', 'takes aim', 'open a door', 'falls back', 'goes looking', 'means it'])
        if (e.type !== 'aim' && e.text?.includes(w)) did[w] = (did[w] || 0) + 1;
  }
  for (const w of ['corner beside', 'takes aim', 'open a door', 'falls back', 'goes looking'])
    expect(did[w] || 0, w).toBeGreaterThan(3);
});

test('a door left ajar is a trap you can see: someone hides beside it, and the door was shut before', () => {
  const d = doorId('Hall to living room');
  let trapped = 0;
  for (let seed = 0; seed < 80; seed++) {
    let S = wary(seed),
      noticed = false,
      plans = false;
    for (let t = 0; t < 5; t++) {
      const r = E.resolveTurn(S, orders(S, [{ k: 'face', to: E.DOORS[d] }]));
      if (!t) plans = r.log.some((e) => e.text?.includes('open a door'));
      noticed ||= r.log.some((e) => /^(Door opens|This door was shut before)/.test(e.text!) && e.seen);
      S = r.state;
      if (!plans || noticed) break;
    }
    if (!plans) continue;
    expect(S.doors[d].open, 'seed ' + seed).toBe(true);
    expect(noticed).toBe(true);
    trapped++;
  }
  expect(trapped).toBeGreaterThan(0);
});

test('voices are honest at times and bait at others, in the same words, and lines do not repeat early', () => {
  const kind = (text: string) => Object.entries(CALLS).find(([, l]) => l.includes(text))?.[0],
    count: Record<string, number> = {};
  for (let seed = 0; seed < 24; seed++) {
    const heard: string[] = [];
    play(seed, 'open', 'justified', 60, (r) => {
      for (const e of r.log)
        if (e.type === 'call' && kind(e.text!)) {
          const bait = r.state.heard.some((h) => h.lure && E.same(h, e));
          count[kind(e.text!) + (bait ? ' bait' : ' honest')] =
            (count[kind(e.text!) + (bait ? ' bait' : ' honest')] || 0) + 1;
          heard.push(e.text!);
        }
    });
    for (const l of Object.values(CALLS)) {
      const said = heard.filter((t) => (l as string[]).includes(t));
      expect(new Set(said).size).toBe(Math.min(said.length, l.length));
    }
  }
  for (const k of ['cry honest', 'cry bait', 'yield honest', 'yield bait', 'noise honest', 'noise bait'])
    expect(count[k] || 0, k + ' of ' + JSON.stringify(count)).toBeGreaterThan(0);
});

test('whoever called out that they give up keeps their word, or fakes it with a visible tell', () => {
  for (const word of ['true', 'false'] as const)
    for (let seed = 0; seed < 10; seed++) {
      let S = wary(seed);
      Object.assign(put(S.suspects[0], { f: 0, x: 13, y: 12 }), { word, fx: 0, fy: 1, mode: 'contact', timer: 3 });
      const looks = new Set<string>();
      for (let t = 0; t < 2; t++) {
        const r = E.resolveTurn(S, orders(S, []));
        for (const f of r.frames) looks.add(f.suspects[0].look);
        S = r.state;
      }
      expect(looks.has('fake'), word + ' ' + seed).toBe(word === 'false');
      if (word === 'true') expect(looks.has('up')).toBe(true);
    }
});

test('listening tells whoever hides beside the door from whoever aims at it', () => {
  const d = doorId('Hall to living room');
  for (const [at, clue] of [
    [{ f: 0, x: 9, y: 14 }, 'beside the door'],
    [{ f: 0, x: 4, y: 13 }, 'facing the door'],
  ] as const) {
    let S = wary(1);
    Object.assign(put(S.suspects[0], at), { ambush: d, lured: 3 });
    const said: string[] = [];
    for (let t = 0; t < 3; t++) {
      const r = E.resolveTurn(S, orders(S, [], t ? null : { k: 'listen', d }));
      said.push(...r.log.filter((e) => e.type === 'scout').map((e) => e.text!));
      S = r.state;
    }
    expect(said.join(), JSON.stringify(at)).toContain(clue);
  }
});

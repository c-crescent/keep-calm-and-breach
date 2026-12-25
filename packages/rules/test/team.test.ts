import { expect, test } from 'vitest';
import type { Command, CommandKind, Commands, Element, Pair, State, Step, Tile } from '../src/types.ts';
import { E, orders } from '../tools/play.ts';
import { around, calm, put } from './scene.ts';

test('listening, holding and stacking up leave the camera under the door', () => {
  const S0 = calm(E.newMission(3)),
    at = (k: CommandKind): Command => ({ k, d: 0, g: 1 }),
    team = (k: CommandKind) => ({ blue: at(k), green: at(k) }),
    cams = (S: State) => S.officers.filter((o) => o.cam && o.cam[0] === 0);
  /** Three turns: orders on the first, then carrying on. Also counts how often someone reported what they heard. */
  const run = (S: State, cmd: Commands, plan: Step[] = []): [State, number] => {
    let heard = 0;
    for (let t = 0; t < 3; t++) {
      const r = E.resolveTurn(S, { ...orders(S, t ? null : plan), cmd: t ? {} : cmd });
      heard += r.log.filter((e) => /^Hears/.test(e.text!)).length;
      S = r.state;
    }
    return [S, heard];
  };
  const [S1] = run(S0, team('camera'));
  expect(cams(S1)).toHaveLength(1);
  for (const k of ['listen', 'stack', 'hold'] as const) {
    const [S, heard] = run(S1, team(k));
    expect(
      cams(S).map((o) => o.id),
      k,
    ).toEqual(cams(S1).map((o) => o.id));
    expect(heard, k).toBe(k === 'listen' ? 1 : 0);
  }
  // Camera and Listen given in the same turn: one officer each
  const both: Command = { ...at('listen'), also: 'camera' },
    [S2, heard2] = run(S0, { blue: both, green: both });
  expect([cams(S2).length, heard2]).toEqual([1, 1]);
  // Given to the same pair or to the other one
  const [g] = run(S0, { green: at('camera') });
  for (const el of ['green', 'blue'] as Pair[]) {
    const [S, heard] = run(g, { [el]: at('listen') });
    expect([cams(S).length, heard], el).toEqual([1, 1]);
  }
  // The last one standing of a pair does both
  const one = structuredClone(g);
  one.officers.find((o) => o.el === 'green' && !o.cam)!.hp = 0;
  const [S3, heard3] = run(one, { green: at('listen') });
  expect([cams(S3).length, heard3]).toEqual([1, 1]);
  // You too
  const me = S0.officers[0],
    beside = E.posts(S0, 0, E.sideOf(S0, me, 0)).find((t) => E.near(t, E.DOORS[0]))!,
    [S4, heard4] = run(S0, {}, [
      { k: 'move', to: beside },
      { k: 'camera', d: 0 },
      { k: 'listen', d: 0 },
    ]);
  expect([!!S4.officers[0].cam, heard4]).toEqual([true, 1]);
  const [S5, heard5] = run(S4, {}, [{ k: 'listen', d: 0 }]);
  expect([!!S5.officers[0].cam, heard5]).toEqual([true, 1]);
  // Walking off or opening the door takes the camera away
  expect(run(S4, {}, [{ k: 'move', to: { f: 0, x: 8, y: 18 } }])[0].officers[0].cam).toBeFalsy();
  expect(cams(run(S1, team('open'))[0])).toHaveLength(0);
});

test('a flashbang with no clear line, or too far away, is kept and the rest of the plan goes on', () => {
  const S0 = calm(E.newMission(3)),
    me = S0.officers[0],
    walk = E.TILES.find((t) => t.f === me.f && E.dist(t, me) > 1 && E.dist(t, me) < 3 && E.zone(t) === 'Outside')!;
  for (const to of [
    { f: 0, x: 14, y: 6 },
    { f: 1, x: 12, y: 10 },
  ]) {
    let S = S0,
      said = 0;
    for (let t = 0; t < 2; t++) {
      const r = E.resolveTurn(
        S,
        orders(
          S,
          t
            ? null
            : [
                { k: 'flash', to },
                { k: 'move', to: walk },
              ],
        ),
      );
      said += r.log.filter((e) => e.type === 'cant' && e.who === S.player && /line|far/.test(e.text!)).length;
      S = r.state;
    }
    expect(said).toBe(1);
    expect(S.officers[0]).toMatchObject({ plan: [], flash: me.flash, x: walk.x, y: walk.y });
  }
  const r = E.resolveTurn(S0, orders(S0, [{ k: 'flash', to: { f: me.f, x: walk.x, y: walk.y } }]));
  expect(r.log.some((e) => e.type === 'flash')).toBe(true);
  expect(r.state.officers[0].flash).toBe(me.flash - 1);
});

test('after a clear, the team between them watch nearly all of the room', () => {
  const seen: number[] = [];
  for (const pairs of [['green'], ['blue', 'green']] as Pair[][])
    for (const d of E.DOORS)
      for (const side of [0, 1]) {
        const from = E.SIDES[d.id][side],
          to = E.zone(E.SIDES[d.id][1 - side])!,
          near = around(from);
        if (to === 'Outside' || near.length < 7) continue;
        let S = calm(E.newMission(5));
        const away = E.ZT[from.f ? 'Garage' : 'Teen bedroom'].at(-1)!;
        for (const s of S.suspects) put(s, away);
        for (const c of S.civs) put(Object.assign(c, { mode: 'secured' }), away);
        S.officers.forEach((o, i) => put(o, near[i + 1]));
        const k = d.kind === 'arch' ? 'clear' : 'open',
          cmd = Object.fromEntries(pairs.map((p) => [p, { k, d: d.id, g: 1 }]));
        let r = E.resolveTurn(S, { ...orders(S, []), cmd });
        for (let t = 1; t < 7; t++) {
          S = r.state;
          r = E.resolveTurn(S, orders(S, []));
        }
        const room = E.ZT[to].filter((p) => p.f === from.f),
          part = room.filter((p) => r.frames.at(-1)!.vis[E.I(p)]).length / room.length;
        expect(part, d.name + ' into ' + to).toBeGreaterThan(0.75);
        seen.push(part);
      }
  expect(seen.reduce((a, b) => a + b) / seen.length).toBeGreaterThan(0.95);
});

test('crouching is set for each pair, and changes orders already under way', () => {
  const S0 = calm(E.newMission(5)),
    both = (to: Tile): Commands => ({ blue: { k: 'move', to, g: 1 }, green: { k: 'move', to, g: 1 } });
  const go = (S: State, cmd: Commands, low: Element) => {
    const o = { ...orders(S, []), cmd };
    for (const f of S.officers) if (f.el !== 'lead') o.officers[f.id].quiet = f.el === low;
    return E.resolveTurn(S, o);
  };
  const acts = (r: ReturnType<typeof go>, el: Element) => {
    const ids = S0.officers.filter((o) => o.el === el).map((o) => o.id);
    return new Set(r.frames.flatMap((f) => f.officers.filter((o) => ids.includes(o.id)).map((o) => o.act)));
  };
  const first = go(S0, both({ f: 0, x: 4, y: 17 }), 'blue');
  expect([acts(first, 'blue').has('quiet'), acts(first, 'blue').has('walk')]).toEqual([true, false]);
  expect([acts(first, 'green').has('quiet'), acts(first, 'green').has('walk')]).toEqual([false, true]);
  const underWay = E.resolveTurn(S0, { ...orders(S0, []), cmd: both({ f: 0, x: 1, y: 6 }) }).state,
    second = go(underWay, {}, 'green');
  expect([acts(second, 'green').has('quiet'), acts(second, 'blue').has('quiet')]).toEqual([true, false]);
});

test('the team follows through doors and up the stairs', () => {
  let S = calm(E.newMission(2));
  put(S.suspects[0], { f: 0, x: 15, y: 8 });
  for (const c of S.civs) c.mode = 'secured';
  for (const to of [
    { f: 0, x: 13, y: 13 },
    { f: 1, x: 12, y: 10 },
    { f: 1, x: 5, y: 12 },
    { f: 1, x: 15, y: 12 },
    { f: 0, x: 5, y: 11 },
  ]) {
    for (let t = 0; t < 7; t++) S = E.resolveTurn(S, orders(S, t ? null : [{ k: 'move', to }])).state;
    const me = S.officers[0];
    expect(E.same(me, to)).toBe(true);
    for (const o of S.officers) {
      expect(o.f).toBe(me.f);
      expect(E.far(S, o, me), 'officer ' + o.n + ' left behind').toBeLessThan(6);
    }
  }
});

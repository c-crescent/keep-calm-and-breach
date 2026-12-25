/* The mission clock, and the people outside: the watchers at the windows and the wounded hostage on the phone. */
import { able, civOut, isCivilian, out } from '../people.ts';
import { WOUND } from '../numbers.ts';
import { roll } from '../random.ts';
import type { World } from '../world.ts';
import type { Turn } from './turn.ts';

/** Turns left when the radio gives a warning: two minutes, one minute, half a minute. */
const WARNINGS: Record<number, string> = { 24: 'Two minutes', 12: 'One minute', 6: 'Thirty seconds' };

export function createOutside(w: World, ctx: Turn) {
  const { CHOKE, I, WATCH, ZT, dist, eyesOn, field, watcherOf, zone } = w,
    { S, place, say } = ctx,
    wounded = S.civs.find((c) => c.wounded);

  /** A wounded hostage calls for help when officers are near. A suspect with bait in mind may use the same words. */
  function callOut() {
    if (!wounded || civOut(wounded) || S.officers.some((o) => eyesOn(S, o, wounded))) return;
    const F = field(S, wounded, 'n');
    if (!S.officers.some((o) => able(o) && F.D[I(o)] / 5 < 10) || roll(S, wounded.id, 'call') >= WOUND.callOut) return;
    const spots = ZT[zone(wounded)!].filter((t) => !CHOKE[I(t)] && dist(t, wounded) < 2.5),
      p = spots[((roll(S, wounded.id, 'where') * spots.length) / 100) | 0] || wounded;
    S.heard.push({ f: p.f, x: p.x, y: p.y, lure: 1 });
    say('lure', { f: p.f, x: p.x, y: p.y }, '"Help! I\'m hurt!"');
  }
  /** Watchers name each person once for every room they see them in, unless an officer sees them too. */
  function report() {
    if (!WATCH.length) return;
    S.reported ??= {};
    for (const p of [...S.suspects, ...S.civs]) {
      const z = zone(p);
      if (!z || out(p) || S.reported[p.id] === z || (isCivilian(p) && civOut(p))) continue;
      const by = watcherOf(S, p);
      if (!by) continue;
      S.reported[p.id] = z;
      if (S.officers.some((o) => eyesOn(S, o, p))) continue;
      say('watch', p, by.name + ': ' + (isCivilian(p) ? 'hostage' : 'armed suspect') + ' in ' + place(p));
    }
  }
  /** Called when the turn has been played. */
  function clock() {
    if (!S.clock || S.clock.end || !wounded) return;
    // A death nobody saw stays unknown: the clock runs on
    if (wounded.hp <= 0 && S.officers.some((o) => eyesOn(S, o, wounded))) {
      S.clock.end = 'dead';
      return;
    }
    const left = S.clock.last - S.turn,
      me = S.officers.find((o) => o.id === S.player)!;
    if (left <= 0) {
      wounded.hp = 0;
      S.clock.end = 'dead';
      say('clock', { f: me.f, x: me.x, y: me.y }, 'Too late. The wounded hostage has died');
    } else if (WARNINGS[left])
      say('clock', { f: me.f, x: me.x, y: me.y }, WARNINGS[left] + ' left for the wounded hostage');
  }
  return { callOut, report, clock };
}

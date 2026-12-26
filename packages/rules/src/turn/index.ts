import { callsign, out, secured } from '../people.ts';
import type { Hit, Orders, Shot, State, TurnResult, Want } from '../types.ts';
import { finished, lostGoal, settled } from '../goals.ts';
import type { Commands } from '../commands.ts';
import type { World } from '../world.ts';
import { createContext } from './context.ts';
import { createEvents } from './events.ts';
import { createMovement } from './movement.ts';
import { createGoals } from './goals.ts';
import { createOfficers } from './officers.ts';
import { createOutside } from './outside.ts';
import { createSuspects } from './suspects.ts';
import type { Turn } from './turn.ts';

export function createTurns(w: World, commands: Commands) {
  const { dist } = w,
    { compile } = commands;

  /** Plays five seconds. Has no side effects, and always gives the same result for the same state and orders.
    preview: nobody but the squad acts, and nothing is rolled. */
  function resolveTurn(state: State, orders: Orders, preview = false): TurnResult {
    const ctx = createContext(w, state, preview) as Turn;
    Object.assign(
      ctx,
      createEvents(w, ctx),
      createOfficers(w, ctx, commands),
      createSuspects(w, ctx),
      createMovement(w, ctx),
      createGoals(w, ctx),
    );
    const { S, R, frames, log, say, people } = ctx,
      outside = createOutside(w, ctx);

    S.rolls = {};
    S.heard = [];
    for (const o of S.officers) {
      const ord = orders.officers[o.id];
      o.halt = false;
      o.path = null;
      o.wait = 0;
      if (ord) {
        if (ord.plan) {
          o.plan = JSON.parse(JSON.stringify(ord.plan));
          o.look = o.plan.length ? o.look : null;
        }
        o.mode = ord.mode;
        o.stop = !!ord.stop;
      }
    }
    compile(S, orders, say);
    // Crouching is a setting of each pair, so it also changes orders they are already carrying out
    for (const o of S.officers) {
      const ord = orders.officers[o.id];
      if (o.id === S.player || !ord || ord.quiet === undefined) continue;
      o.low = !!ord.quiet;
      for (const s of o.plan)
        if (
          s.k === 'move' ||
          s.k === 'arrest' ||
          s.k === 'check' ||
          s.k === 'secure' ||
          s.k === 'pepper' ||
          s.k === 'taser' ||
          s.k === 'bag' ||
          s.k === 'defuse' ||
          s.k === 'cover' ||
          s.k === 'sweep'
        )
          s.quiet = o.low;
    }

    if (!preview) {
      for (const c of S.civs) {
        c.jump = 0;
        ctx.cry(c);
      }
      for (const s of S.suspects) if (!out(s) && !s.stun && (s.mode === 'calm' || s.mode === 'wary')) ctx.intend(s);
    }
    ctx.snap();
    if (!preview) {
      ctx.progress();
      outside.callOut();
    }
    for (ctx.tick = 1; ctx.tick <= R.turnTicks; ctx.tick++) {
      const wants: Want[] = [],
        shots: Shot[] = [],
        hits: Hit[] = [];
      S.fire = null;
      for (const o of S.officers) ctx.officer(o, wants, shots);
      if (S.fire)
        for (const o of S.officers) if (o.plan[0] && o.plan[0].k === 'hold' && S.fire[o.plan[0].code]) o.plan.shift();
      if (!preview) {
        for (const s of S.suspects) ctx.suspect(s, wants, shots);
        for (const c of S.civs) ctx.civilian(c, wants);
      }
      ctx.move(wants);
      people().forEach(ctx.advance);
      for (const [a, b] of shots) ctx.shoot(a, b, hits);
      for (const [b, n, a] of hits) ctx.hurt(b, n, a); // all shots in a tick are fired before any land
      for (const f of S.flying)
        if (++f.t >= R.fuse) {
          if (f.cam) ctx.camAt(f);
          else if (f.gas) ctx.gasAt(f, f.theirs);
          else if (f.smoke) ctx.smokeAt(f);
          else ctx.flashAt(f, R.flashRadius, R.flashSuspect, R.flashOfficer, 'Flashbang', f.g);
        }
      S.flying = S.flying.filter((f) => f.t < R.fuse);
      if (S.gas) ctx.fumes();
      if (S.smoke) ctx.clears();
      ctx.snap();
      if (preview) continue;
      outside.report();
      ctx.progress();
      if (finished(S) || (settled(S) && !S.clear) || lostGoal(S) || S.officers.every((o) => o.hp <= 0)) break;
    }
    delete S.fire;
    if (!preview) {
      ctx.spotCams();
      outside.clock();
      ctx.countdown();
      // The result is checked when the turn ends, and failure wins
      if (S.officers.every((o) => o.hp <= 0)) {
        S.over = 'lost';
        S.why = 'All officers are down';
      } else if (S.civs.length && S.civs.every((c) => c.hp <= 0)) {
        S.over = 'lost';
        S.why = 'All hostages are dead';
      } else if (lostGoal(S)) {
        S.over = 'lost';
        S.why = lostGoal(S)!;
      } else if (finished(S)) S.over = 'won';
      const me = S.officers.find((o) => o.id === S.player)!;
      if (!S.over && me.hp <= 0) {
        const nx = S.officers.filter((o) => o.hp > 0).sort((a, b) => dist(a, me) - dist(b, me) || a.n - b.n)[0];
        S.player = nx.id;
        nx.el = 'lead';
        nx.plan = [];
        nx.look = null;
        say('takeover', nx, 'You are down. You now lead as officer ' + callsign(nx));
      }
      if (!S.over && !S.clear && settled(S)) {
        S.clear = 1;
        say('radio', me, 'Radio: suspects are all secured. Finish the mission, or keep looking for what is left');
      }
      S.quiet = log.some(
        (e) => e.seen && ['shot', 'up', 'aim', 'cuff', 'spot', 'alert', 'threat', 'dither'].includes(e.type),
      )
        ? 0
        : S.quiet + 1;
      if (!S.over && S.quiet && S.quiet % 6 === 0) {
        const s = S.suspects.find((s) => !secured(s));
        if (s) {
          S.radio = s.f;
          say(
            'radio',
            me,
            'Radio: someone is still at large ' +
              (!s.f ? 'on the ground floor' : w.M.BASEMENT ? 'in the basement' : 'upstairs'),
          );
        }
      }
      for (const g in S.sweeps)
        if (!S.officers.some((o) => o.plan.some((s) => s.k === 'sweep' && s.g === g))) delete S.sweeps[g];
      S.turn++;
    }
    return { state: S, frames, log };
  }

  return { resolveTurn };
}

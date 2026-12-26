import { able, capital, civOut, danger, handsUp, hasKit, out, reached } from '../people.ts';
import { GEAR, MUSIC, STEEL, TASK, WEAPON, WOUND } from '../numbers.ts';
import { roll } from '../random.ts';
import type { Civilian, DoorState, Officer, Person, Shot, Step, Suspect, Tile, Want } from '../types.ts';
import type { World } from '../world.ts';
import type { Commands } from '../commands.ts';
import type { Officers, Turn } from './turn.ts';

type Facing = { fx: number; fy: number };

export function createOfficers(
  w: World,
  ctx: Turn,
  commands: Pick<Commands, 'refusal' | 'beside' | 'byWall' | 'armsReach' | 'expand'>,
): Officers {
  const {
    CHOKE,
    DIRS,
    DOORS,
    I,
    M,
    NEXT,
    P,
    SIDES,
    TILES,
    ZD,
    ZT,
    at,
    clearLine,
    coverage,
    dist,
    doorAt,
    far,
    field,

    inSight,
    los,
    near,
    path,
    peekSees,
    reaches,
    same,
    sees,
    sideOf,
    squadSees,
    tilesTo,
    worth,
    zone,
  } = w;
  const { R, S, civ, face, name, off, people, place, say, sus, whoAt, preview } = ctx;

  // ---- Officers
  const seenFlag = (s: Suspect): `ms${string}` => `m${s.id as `s${string}`}`;
  const wasChecked = (s: Suspect | Civilian) => sus(s) && !!s.checked;
  // Stop on contact for a pair: one of them sees an armed suspect whom neither has seen since the turn before last
  function pairContact(o: Officer, seen: Suspect[]) {
    const spotted = (S.spotted ||= {});
    let fresh = false;
    for (const s of seen) {
      if (handsUp(s)) continue;
      const k = o.el + ':' + s.id;
      if (S.turn - (spotted[k] ?? -9) > 1) fresh = true;
      spotted[k] = S.turn;
    }
    if (!fresh || !o.stop || o.halt) return;
    for (const q of S.officers) if (q.el === o.el && q.id !== S.player && q.hp > 0) q.halt = true;
    say('stop', o, name(o) + ' stops: contact');
  }
  const codeReady = (c: string, base = 0) =>
    c === 'M'
      ? S.marks > base
      : S.officers.every(
          (o) =>
            o.hp <= 0 ||
            !o.plan.some((s) => s.k === 'hold' && s.code === c) ||
            (o.plan[0].k === 'hold' && o.plan[0].code === c && !o.mv && !o.stun && !o.halt),
        );
  /** How long this officer takes to disarm a door. */
  const disarming = (o: Officer) => (o.bombkit ? GEAR.bombkit.disarm : R.disarm);
  function openWork(o: Officer, st: Step, D: DoorState) {
    if (D.open) return true;
    const need =
      (D.wedged ? R.unwedge : 0) +
      R.open +
      (D.locked && !preview ? R.pick - R.open : 0) +
      (D.trapped && D.knowTrap ? disarming(o) : 0);
    if (st.on !== D.id) {
      st.on = D.id;
      st.n0 = 0;
    }
    // A steel door keeps what has been done to its lock, whoever carries on
    if (D.locked && DOORS[D.id].kind === 'steel') {
      o.act = 'pick';
      D.picked = (D.picked || 0) + 1;
      if (D.picked >= STEEL.pick) {
        D.locked = false;
        say('door', D, 'Steel door unlocked', true, o);
      }
      return false;
    }
    const spent = (st.n0 = (st.n0 || 0) + 1);
    if (D.locked && !D.knowLock && !preview && spent >= 6) {
      D.knowLock = true;
      say('door', D, 'Locked. Picking it quietly', true, o);
    }
    o.act = D.wedged ? 'open' : D.trapped && D.knowTrap ? 'disarm' : D.locked && D.knowLock ? 'pick' : 'open';
    if (spent >= need) {
      ctx.openDoor(D, o, 'open');
      return true;
    }
    return false;
  }
  const passable = (e: Person) => off(e) || civ(e) || handsUp(e) || e.stun > 0;
  const busy = (id: string, k: 'arrest' | 'check' | 'secure' | 'bag' | 'defuse') =>
    S.officers.some((q) => {
      const st = q.hp > 0 && q.plan[0];
      return st && (st.k === k || (k === 'arrest' && (st.k === 'pepper' || st.k === 'taser'))) && st.id === id;
    });
  /** The step under way, if it is to stun this suspect with spray or a taser. */
  const softly = (o: Officer, s: Suspect) => {
    const st = o.plan[0];
    return st && (st.k === 'pepper' || st.k === 'taser') && st.id === s.id && o[st.k] ? st.k : null;
  };
  const within = (o: Officer, s: Tile, k: 'pepper' | 'taser') =>
    o.f === s.f && dist(o, s) <= GEAR[k].range && clearLine(S, o, s);
  function walkTo(o: Officer, to: Tile, quiet: boolean | undefined, wants: Want[]) {
    // returns true when there, or as near as makes sense
    if (o.mv) {
      o.act = quiet ? 'quiet' : 'walk';
      return false;
    }
    if (same(o, to)) return true;
    if (!o.path || !o.path.length || !NEXT[I(o)].some(([j]) => j === I(o.path![0])) || o.pathTo !== I(to)) {
      o.path = path(S, o, to);
      o.pathTo = I(to);
    }
    if (!o.path) return true;
    const n = o.path[0],
      dn = doorAt[I(n)],
      last = same(n, to);
    if (dn >= 0 && !S.doors[dn].open) {
      face(o, n);
      if (
        S.officers.some(
          (q) => q !== o && q.plan[0] && q.plan[0].on === dn && ['open', 'pick', 'disarm'].includes(q.act) && q.n < o.n,
        )
      )
        o.act = 'queue2';
      else openWork(o, o.plan[0], S.doors[dn]);
      return false;
    }
    const w = whoAt(n, o),
      step = o.plan[0],
      solo = step.k,
      must = step.k === 'move' && !!step.must;
    if (w && last && CHOKE[I(to)] < 2 && (handsUp(w) || civ(w)) && solo === 'move') return true;
    if (w && sus(w) && o.id !== S.player && solo !== 'arrest' && (handsUp(w) || w.stun) && !busy(w.id, 'arrest')) {
      o.plan.unshift({ k: 'arrest', id: w.id, auto: 1 });
      o.path = null;
      o.act = 'arrest';
      return false;
    }
    if (w) {
      o.wait++;
      const going = w.mv || (off(w) && w.plan[0] && w.plan[0].k === 'move' && !w.stun);
      if (last && must && off(w) && w.id !== S.player && able(w) && !w.mv && o.wait > 1) {
        o.act = 'pass';
        wants.push({ e: o, to: n, quiet, push: 1 });
        return false;
      }
      if (passable(w) && o.wait > (going ? 6 : 1)) {
        if (last && CHOKE[I(to)] < 2 && !(must && o.wait < 40)) {
          o.wait = 0;
          return true;
        }
        for (let i = 1; i < Math.min(5, o.path.length); i++) {
          const q: Tile = o.path[i],
            b = whoAt(q, o),
            dq = doorAt[I(q)];
          if (dq >= 0 && !S.doors[dq].open) break;
          if (!b) {
            o.act = 'pass';
            wants.push({ e: o, to: q, quiet, via: o.path.slice(0, i) });
            return false;
          }
          if (!passable(b)) break;
        }
        if (o.wait > (must ? 40 : 6) && far(S, o, to) < 4) {
          o.wait = 0;
          return true;
        }
      }
    } else o.wait = 0;
    o.act = w ? 'queue' : quiet ? 'quiet' : 'walk';
    wants.push({ e: o, to: n, quiet });
    return false;
  }
  // Step off a doorway or stairs before settling
  function stepClear(o: Officer, z: string | null, wants: Want[], quiet?: boolean) {
    if (o.mv || !CHOKE[I(o)]) return false;
    const F = field(S, o, 'o'),
      on = doorAt[I(o)];
    let b: [number, Tile] | null = null;
    for (const t of on >= 0 ? SIDES[on].flatMap((p) => ZT[zone(p)!]) : (z && ZT[z]) || []) {
      const d = F.D[I(t)] + (CHOKE[I(t)] ? 30 : 0) + (on >= 0 && zone(t) !== z ? 4 : 0);
      if (d < (on >= 0 ? 80 : 40) && (on >= 0 || !CHOKE[I(t)]) && !whoAt(t, o) && (!b || d < b[0])) b = [d, t];
    }
    if (!b) return false;
    walkTo(o, b[1], quiet, wants);
    return true;
  }
  const reach = (z: string, o: Officer, p: Tile) => {
    const q = zone(p);
    return !q || q === z || q === zone(o);
  };
  // Standing guard: look wherever the team sees least. What no one can cover from here gets a glance during the turn.
  function watch(o: Officer) {
    const z = zone(o);
    if (!z || z === 'Outside') return false;
    if (o.home && (ctx.tick + o.n) % 5 && ctx.tick > 1) return true;
    const v = inSight(S, o),
      mates = S.officers
        .filter((q) => q !== o && able(q))
        .map((q) => ({ ...at(q), ...(q.home || { fx: q.fx, fy: q.fy }) }));
    const list = v.map((p): [tile: Tile, worth: number, covered: boolean] => {
      const up = S.suspects.some((q) => !out(q) && handsUp(q) && same(q, p));
      return [p, up ? 8 : worth(S, z, p), mates.some((q) => sees(S, q, p))];
    });
    const best = (keep: Facing | null, only?: (p: Tile, covered: boolean) => boolean) => {
      let b = { g: -1, fx: o.fx, fy: o.fy };
      for (const d of [...(keep ? [keep] : []), ...DIRS]) {
        let g = d === keep ? 0.5 : 0;
        for (const [p, w, c] of list)
          if (M.inCone({ ...at(o), ...d }, p)) g += only ? (only(p, c) ? w : 0) : c ? w * 0.1 : w;
        if (g > b.g + 1e-9) b = { g, fx: d.fx, fy: d.fy };
      }
      return b;
    };
    const h = best(o.home || { fx: o.fx, fy: o.fy });
    const home = (o.home = { fx: h.fx, fy: h.fy });
    o.fx = h.fx;
    o.fy = h.fy;
    const from = 8 + (o.n % 4) * 8;
    if (ctx.tick >= from && ctx.tick < from + 8) {
      const g = best(null, (p, c) => !c && !M.inCone({ ...at(o), ...home }, p));
      if (g.g >= 2) {
        o.fx = g.fx;
        o.fy = g.fy;
      }
    }
    return true;
  }
  // Clear one room: arrest whoever has given up, watch whoever has not, look everywhere, then see to the wounded and the hostages
  function sweep(o: Officer, st: Extract<Step, { k: 'sweep' }>, wants: Want[]) {
    const W0 = S.sweeps[st.g],
      z = W0.zone,
      team = S.officers.filter((q) => able(q) && q.plan[0] && q.plan[0].k === 'sweep' && q.plan[0].g === st.g);
    if (o.track) {
      o.act = 'cover';
      return;
    }
    const job = (id: string, k: 'arrest' | 'check' | 'secure' | 'bag') => {
      o.plan.unshift({ k, id, auto: 1, quiet: st.quiet });
      o.path = null;
    };
    if (zone(o) === z && doorAt[I(o)] < 0 && CHOKE[I(o)] && !st.off && !o.mv) {
      st.off = 1;
      if (stepClear(o, z, wants, st.quiet)) {
        st.off = 0;
        return;
      }
    }
    const up = S.suspects.filter(
      (s) => !out(s) && (handsUp(s) || s.stun > 6) && reach(z, o, s) && (preview || squadSees(S, s)),
    );
    for (const s of up) {
      if (busy(s.id, 'arrest')) continue;
      const l = team.filter((q) => !q.track).sort((a, b) => far(S, a, s) - far(S, b, s) || a.n - b.n);
      if (l[0] !== o) continue;
      st.alone = S.officers.filter((q) => able(q) && sees(S, q, s)).length < 2 && !s.stun ? (st.alone || 0) + 1 : 99;
      if (st.alone > 10) {
        st.alone = 0;
        job(s.id, 'arrest');
        o.act = 'arrest';
        return;
      }
      face(o, s);
      o.act = 'cover';
      return;
    }
    const guard = up.find(
      (s) =>
        clearLine(S, o, s) &&
        !S.officers.some(
          (q) =>
            q !== o &&
            q.n < o.n &&
            able(q) &&
            q.plan[0] &&
            ['sweep', 'cover'].includes(q.plan[0].k) &&
            clearLine(S, q, s),
        ),
    );
    if (guard && !o.mv && team.length > 1) {
      face(o, guard);
      o.act = 'cover';
      return;
    }
    if (o.mv) {
      o.act = 'search';
      return;
    }
    const unseen = (i: number) => !W0.seen[i],
      F = field(S, o, 'o');
    if (st.to === undefined || !unseen(st.to)) {
      const others = team
        .filter((q) => q !== o)
        .map((q) => q.plan[0])
        .flatMap((s) => (s.k === 'sweep' && s.to !== undefined && unseen(s.to) ? [P(s.to)] : []));
      let b: [number, number] | null = null;
      delete st.to;
      for (const t of ZT[z]) {
        const i = I(t);
        if (!unseen(i) || F.D[i] >= 1e9) continue;
        const c = F.D[i] / 5 + (others.some((u) => dist(u, t) < 3.5) ? 6 : 0) + (doorAt[i] >= 0 ? 3 : 0);
        if (!b || c < b[0]) b = [c, i];
      }
      if (b) st.to = b[1];
    }
    if (st.to !== undefined) {
      const t = P(st.to);
      o.look = clearLine(S, o, t) ? t : null;
      if (o.look) face(o, t);
      const arrived = walkTo(o, t, st.quiet, wants);
      if (o.act === 'walk') o.act = 'search';
      if (arrived) {
        st.jam = (st.jam || 0) + 1;
        if (st.jam > 6) {
          W0.seen[st.to] = 1;
          st.jam = 0;
        }
      }
      return;
    }
    const mineOf = <T extends Person>(list: T[]) =>
      list.find((s) => {
        const l = team.filter((q) => !q.mv || q === o).sort((a, b) => far(S, a, s) - far(S, b, s) || a.n - b.n);
        return l[0] === o;
      });
    const seenBy = (s: Person) => preview || S.known[s.id],
      body = mineOf(
        S.suspects.filter((s) => s.hp <= 0 && !s.checked && reach(z, o, s) && seenBy(s) && !busy(s.id, 'check')),
      );
    if (body) {
      job(body.id, 'check');
      return;
    }
    const c = mineOf(
      S.civs.filter((c) => !reached(c) && zone(c) === z && !c.goal && seenBy(c) && !busy(c.id, 'secure')),
    );
    if (c) {
      job(c.id, 'secure');
      return;
    }
    const thing = S.goals?.find(
      (g) => g.kind === 'evidence' && g.found && !g.end && zone(g.at!) === z && !busy(g.id, 'bag'),
    );
    if (thing) {
      const l = team
        .filter((q) => !q.mv || q === o)
        .sort((a, b) => dist(a, thing.at!) - dist(b, thing.at!) || a.n - b.n);
      if (l[0] === o) {
        job(thing.id, 'bag');
        return;
      }
    }
    if (
      !team.some((q) => q.mv) &&
      !S.officers.some((q) => q.g === o.g && q.plan[0] && ['arrest', 'check', 'secure', 'bag'].includes(q.plan[0].k)) &&
      !up.length
    ) {
      let marks: Officer | undefined;
      if (!W0.done) {
        W0.done = 1;
        say('clear', o, z + ' clear');
        for (const el of ['blue', 'green'] as const)
          if (S.officers.some((q) => q.el === el && q.g === st.g)) S.task[el] = z + ' clear';
        const here = team.filter((q) => zone(q) === z || !zone(q));
        W0.posts = coverage(
          S,
          z,
          here,
          S.officers.filter((q) => able(q) && !here.includes(q)),
          (t) => {
            const w = whoAt(t, null);
            return !w || (off(w) && here.includes(w));
          },
        );
        // One of them marks the room, unless somebody already has
        const marker = here.find((q) => zone(q) === z && !CHOKE[I(q)]) || here.find((q) => zone(q) === z);
        if (marker && !S.sticks?.some((q) => zone(q) === z)) marks = marker;
      }
      o.plan[0] = { k: 'guard', ...(W0.posts?.[o.id] ? { post: W0.posts[o.id].i } : {}) };
      const own = o.id === S.player;
      // The player's own officer goes on with their plan
      if (own) o.plan.shift();
      if (marks) marks.plan.unshift({ k: 'stick' });
      if (own) {
        o.look = null;
        o.act = 'cover';
        return;
      }
    }
    o.look = null;
    o.act = 'cover';
    watch(o);
  }
  const report = (o: Officer, text: string) => {
    if (!o.g) return;
    for (const el of ['blue', 'green'] as const)
      if (S.officers.some((q) => q.el === el && q.g === o.g)) S.task[el] = text;
  };
  function officer(o: Officer, wants: Want[], shots: Shot[]) {
    o.act = 'hold';
    if (o.cd) o.cd--;
    if (o.shout) o.shout--;
    if (o.mv || o.track || !o.plan[0] || !['guard', 'follow', 'sweep'].includes(o.plan[0].k)) o.home = null;
    if (o.hp <= 0) {
      o.act = 'down';
      return;
    }
    if (o.stun) {
      o.stun--;
      o.act = 'stunned';
      o.track = 0;
      return;
    }
    let engaged = false;
    if (!preview) {
      const seen = S.suspects.filter((s) => !out(s) && sees(S, o, s)),
        live = seen
          .filter((s) => !handsUp(s))
          .sort((a, b) => +danger(b) - +danger(a) || dist(o, a) - dist(o, b) || a.n - b.n);
      if (o.id !== S.player) pairContact(o, seen);
      if (seen.some((s) => !o[seenFlag(s)])) {
        for (const s of seen) o[seenFlag(s)] = 1;
        if (o.stop && !o.halt && o.id === S.player) {
          o.halt = true;
          say('stop', o, name(o) + ' stops: contact');
        }
      }
      for (const s of S.suspects) if (!seen.includes(s)) o[seenFlag(s)] = 0;
      const t = live[0];
      if (t) {
        if (o.tgt !== t.id) {
          o.tgt = t.id;
          o.track = 0;
        }
        o.track++;
        face(o, t);
        const soft = softly(o, t),
          line = tilesTo(o, t).slice(0, -1),
          clear = !line.some((c) => {
            const b = whoAt(c, o);
            return b && b !== t;
          }),
          // Sent to spray or tase this one: no shot, unless they turn dangerous while still out of reach
          may = M.DRILL
            ? false
            : soft
              ? danger(t) && (t.aim >= 2 || t.mode === 'threat') && !within(o, t, soft)
              : o.mode === 'aggressive'
                ? !t.stun || t.mode === 'fight'
                : danger(t) && (t.aim >= 2 || t.mode === 'threat');
        if (o.mode === 'justified' && !o.shout && !t.stun && !danger(t)) {
          o.shout = R.shoutEvery;
          say('shout', o, 'Police! Drop it!');
          ctx.noise(o, R.noise.shout, 'a shout');
          for (const s of live) {
            s.challenged = 1;
            if (['calm', 'wary'].includes(s.mode)) ctx.contact(s, o);
          }
        }
        if (may) {
          engaged = true;
          if (clear && !o.cd && o.track >= (o.mode === 'aggressive' ? R.reactAggressive : R.react)) {
            o.cd = WEAPON[o.weapon].rate;
            shots.push([o, t]);
          }
        }
      } else {
        o.track = 0;
        o.tgt = null;
        const c = !o.shout && S.civs.find((c) => !civOut(c) && !c.comply && !c.stun && sees(S, o, c));
        if (c) {
          o.shout = R.shoutEvery + 4;
          say('shout', o, 'Police! Get down!');
          ctx.noise(o, R.noise.shout, 'a shout');
          ctx.told(c);
        }
      }
    }
    if (o.halt && !o.mv) {
      // A teammate who stops in a doorway would block it, so they step off, back towards their partner
      if (o.id !== S.player && o.plan.length && CHOKE[I(o)] === 2) {
        const mate =
          S.officers.find((q) => q !== o && q.el === o.el && q.hp > 0) || S.officers.find((q) => q.id === S.player)!;
        if (stepClear(o, zone(mate), wants)) return;
      }
      o.act = 'stopped';
      return;
    }
    // The camera stays under the door while its holder waits or listens there, and comes out for anything else
    if (
      o.cam &&
      (!near(o, DOORS[o.cam[0]]) ||
        (o.plan.length &&
          !['camera', 'wait', 'guard'].includes(o.plan[0].k) &&
          !(o.plan[0].k === 'listen' && o.plan[0].d === o.cam[0])))
    )
      o.cam = null;
    // The mirror stays out the same way, but not once they need both hands for the gun
    if (
      o.peek &&
      (engaged ||
        o.mv ||
        !commands.armsReach(S, o, o.peek) ||
        (o.plan.length && !['mirror', 'wait', 'guard'].includes(o.plan[0].k)))
    )
      delete o.peek;
    for (let guard = 0; guard < 12; guard++) {
      const st = o.plan[0];
      if (!st) {
        if (o.id !== S.player && !engaged && !o.track) {
          const s = S.suspects.find((q) => !out(q) && handsUp(q) && sees(S, o, q));
          if (s) face(o, s);
        }
        if (o.cam) o.act = 'camera';
        else if (o.peek) o.act = 'mirror';
        else if (engaged) o.act = 'engage';
        return;
      }
      const next = () => {
          o.plan.shift();
          o.path = null;
          o.wait = 0;
        },
        run = (n: number, act: string) => {
          o.act = act;
          st.t = (st.t || 0) + 1;
          return st.t >= n;
        };
      if (st.k === 'move') {
        if (o.track && st.careful && !CHOKE[I(o)]) {
          o.act = 'cover';
          if (!o.mv) return;
        }
        if (walkTo(o, st.to, st.quiet, wants)) {
          next();
          continue;
        }
        return;
      }
      if (o.mv) {
        o.act = 'walk';
        return;
      }
      if (engaged) {
        o.act = 'engage';
        return;
      }
      if (st.k === 'order') {
        const no = commands.expand(S, o, st.c);
        if (no) {
          say('cant', o, no);
          next();
        }
        continue;
      }
      if (st.k === 'hold') {
        // Their door was opened, which releases them alone. The mark itself releases everyone.
        if (st.go) {
          next();
          continue;
        }
        st.w = (st.w || 0) + 1;
        if (codeReady(st.code, st.base) || (st.code !== 'M' && st.w > R.holdPatience)) {
          S.fire = S.fire || {};
          S.fire[st.code] = 1;
        }
        o.act = 'code';
        return;
      }
      if (st.k === 'wait') {
        if (run(st.n, 'wait')) next();
        return;
      }
      if (st.k === 'cut') {
        if (S.music !== 'on' || !M.MUSIC || !near(o, M.MUSIC)) {
          next();
          continue;
        }
        face(o, M.MUSIC);
        if (run(MUSIC.cut, 'cut')) {
          ctx.silence(o);
          next();
        }
        return;
      }
      if (st.k === 'release') {
        if (S.steel !== 'locked' || !M.RELEASE || !near(o, M.RELEASE)) {
          next();
          continue;
        }
        face(o, M.RELEASE);
        if (run(STEEL.release, 'release')) {
          ctx.release(o);
          next();
        }
        return;
      }
      if (st.k === 'face') {
        o.look = st.to;
        face(o, st.to);
        if (run(2, 'face')) {
          if (o.id === S.player || o.plan.length > 1) next();
          else {
            o.act = 'cover';
            if (stepClear(o, zone(o), wants)) return;
          }
        }
        return;
      }
      if (st.k === 'ahead') {
        o.look = null;
        next();
        continue;
      }
      if (st.k === 'mark') {
        S.marks++;
        say('mark', o, 'Go, go, go!');
        next();
        continue;
      }
      if (st.k === 'stick') {
        if (S.sticks?.some((q) => same(q, o))) {
          next();
          continue;
        }
        if (run(GEAR.stick.time, 'stick')) {
          (S.sticks ||= []).push(at(o));
          say('stick', o, 'Light stick down');
          next();
        }
        return;
      }
      if (st.k === 'until') {
        const ok = st.bang ? S.bangs[st.bang] : S.doors[st.d!].open;
        if (
          !ok &&
          !S.flying.length &&
          !S.officers.some(
            (q) =>
              q.hp > 0 &&
              q.plan.some((x) =>
                st.bang
                  ? x.k === 'flash' && x.g === st.bang
                  : (x.k === 'open' ||
                      x.k === 'kick' ||
                      x.k === 'ram' ||
                      x.k === 'breach' ||
                      x.k === 'charge' ||
                      x.k === 'blow') &&
                    x.d === st.d,
              ),
          ) &&
          (st.gone = (st.gone || 0) + 1) > 8
        ) {
          next();
          continue;
        }
        if (ok) {
          if (run(st.n, 'wait')) {
            next();
            continue;
          }
        } else o.act = 'code';
        return;
      }
      if (st.k === 'guard') {
        o.look = null;
        o.act = 'cover';
        if (o.track) return;
        if (st.post !== undefined) {
          st.t = (st.t || 0) + 1;
          if (st.t > 80 || walkTo(o, P(st.post), true, wants)) delete st.post;
          else return;
        }
        if (stepClear(o, zone(o), wants) || watch(o)) return;
        const up = S.suspects.find((q) => !out(q) && handsUp(q) && sees(S, o, q));
        if (up) {
          face(o, up);
          return;
        }
        const ds = (ZD[zone(o)!] || []).filter(
          (d) => DOORS[d].f === o.f && !S.doors[d].wedged && clearLine(S, o, DOORS[d]),
        );
        if (ds.length) face(o, DOORS[ds[o.n % ds.length]]);
        return;
      }
      if (st.k === 'follow') {
        const L = S.officers.find((q) => q.id === S.player);
        if (!L || L === o || L.hp <= 0) {
          o.act = 'cover';
          return;
        }
        const rank =
            S.officers
              .filter((q) => q.id !== S.player && q.hp > 0 && q.plan[0] && q.plan[0].k === 'follow')
              .indexOf(o) + 1,
          to = L.mv && !L.mv.done ? at(L.mv) : at(L),
          p = path(S, o, to);
        if (p && p.length > 1 + rank / 2) {
          walkTo(o, to, !!(o.low || (L.mv && L.plan[0] && 'quiet' in L.plan[0] && L.plan[0].quiet)), wants);
          o.wait = Math.min(o.wait, 7);
          if (!['walk', 'quiet', 'pass', 'open', 'pick', 'disarm'].includes(o.act)) o.act = 'follow';
        } else {
          o.act = 'follow';
          if (!L.mv && CHOKE[I(o)] === 2) stepClear(o, zone(L) || zone(o), wants);
          else if (!o.track && !L.mv && zone(o) === zone(L) && watch(o)) {
            // Watching is all there is to do
          } else if (!o.track && p) {
            const back = [
                [-1, 0],
                [0, 1],
                [0, -1],
                [1, 1],
              ][rank % 4],
              c = L.fx,
              s = L.fy;
            if (rank === 1) face(o, { x: o.x + c, y: o.y + s });
            else face(o, { x: o.x + c * back[0] - s * back[1], y: o.y + s * back[0] + c * back[1] });
          }
        }
        return;
      }
      if (st.k === 'cover') {
        const s = S.suspects.find((q) => q.id === st.id);
        if (!s || out(s) || !busy(s.id, 'arrest')) {
          next();
          continue;
        }
        if (clearLine(S, o, s)) {
          face(o, s);
          o.act = 'cover';
        } else walkTo(o, S.known[s.id] ? at(S.known[s.id]) : at(s), st.quiet, wants);
        return;
      }
      if (st.k === 'sweep') {
        sweep(o, st, wants);
        return;
      }
      if (st.k === 'flash' || st.k === 'gas' || st.k === 'smoke' || st.k === 'throwcam') {
        const what =
          st.k === 'gas'
            ? 'tear gas'
            : st.k === 'smoke'
              ? 'smoke grenade'
              : st.k === 'throwcam'
                ? 'camera'
                : 'flashbang';
        if (!o[st.k]) {
          next();
          continue;
        }
        const far = dist(o, st.to) > R.throwMax;
        // Wait three seconds for a line, in case a colleague opens a door, then keep the flashbang and get on with the rest
        if (far || !reaches(S, o, st.to)) {
          o.act = 'nosight';
          if ((st.t2 = (st.t2 || 0) + 1) > 30) {
            say('cant', o, (far ? 'Too far to throw' : 'No clear line for') + ' the ' + what + ', keeping it');
            next();
          } else if (!far && st.t2 > 2 && o.id !== S.player) {
            // Someone may be standing where they meant to throw from. Take the nearest place that does have a line.
            const F = field(S, o, 'o'),
              spot = TILES.filter(
                (t) =>
                  F.D[I(t)] <= 20 &&
                  zone(t) === zone(o) &&
                  dist(t, st.to) <= R.throwMax &&
                  reaches(S, t, st.to) &&
                  !whoAt(t, o),
              ).sort((a, b) => F.D[I(a)] - F.D[I(b)])[0];
            if (spot) walkTo(o, spot, false, wants);
          }
          return;
        }
        face(o, st.to);
        if (run(R.throwT, st.k)) {
          o[st.k]--;
          S.flying.push({
            ...at(st.to),
            of: o.f,
            ox: o.x,
            oy: o.y,
            t: 0,
            g: st.g,
            ...(st.k === 'gas' ? { gas: 1 } : {}),
            ...(st.k === 'throwcam' ? { cam: 1 } : {}),
            ...(st.k === 'smoke' ? { smoke: 1 } : {}),
          });
          next();
        }
        return;
      }
      if (st.k === 'pepper' || st.k === 'taser') {
        const s = S.suspects.find((q) => q.id === st.id),
          known = S.known[st.id],
          { chance, noise, stun, time } = GEAR[st.k];
        if (!s || out(s) || handsUp(s) || s.stun > time || !o[st.k]) {
          next();
          continue;
        }
        const seen = preview || squadSees(S, s) || !known,
          goal: Tile = seen ? s : known; // where they were last seen, not where they are
        if (!seen && near(o, goal)) {
          say('lost', o, name(s) + ' is no longer there');
          next();
          continue;
        }
        if (!seen || !within(o, s, st.k)) {
          st.t = 0;
          if (walkTo(o, at(goal), st.quiet, wants) && (st.no2 = (st.no2 || 0) + 1) > 20) next();
          return;
        }
        face(o, s);
        if (!run(time, st.k)) return;
        o[st.k]--;
        if (!preview) {
          const what = st.k === 'pepper' ? 'pepper spray' : 'taser',
            miss = roll(S, o.id, st.k) >= chance,
            vest = st.k === 'taser' && s.armour !== 'none';
          say(
            st.k,
            s,
            miss
              ? 'The ' + what + ' misses ' + name(s)
              : vest
                ? 'Armour stops the ' + what + ' on ' + name(s)
                : name(s) + (st.k === 'pepper' ? ' is blinded by ' : ' is dropped by the ') + what,
            true,
            o,
          );
          ctx.noise(o, noise, 'a struggle');
          if (!miss && !vest) {
            s.held = null;
            ctx.daze(s, stun);
          } else if (['calm', 'wary'].includes(s.mode)) ctx.contact(s, o);
        }
        // Missed: try again while there is any left
        if (preview || s.stun || !o[st.k]) next();
        else st.t = 0;
        return;
      }
      if (st.k === 'aid') {
        const p = S.officers.find((q) => q.id === st.id);
        if (!p || p.hp <= 0 || p.hp >= p.max || !o.firstaid) {
          next();
          continue;
        }
        if (p !== o && (!near(o, p) || !clearLine(S, o, p))) {
          if (walkTo(o, at(p), st.quiet, wants) && (st.no2 = (st.no2 || 0) + 1) > 20) next();
          return;
        }
        if (p.mv) {
          o.act = 'wait';
          return;
        }
        if (p !== o) face(o, p);
        if (run(GEAR.firstaid.time, 'aid')) {
          o.firstaid--;
          p.hp = p.max;
          delete (p as Officer).hurt;
          say('aid', p, name(p) + ' is patched up', true, o);
          report(o, 'Patched up, holding');
          next();
        }
        return;
      }
      if (st.k === 'mic') {
        if (!o.wallmic || !commands.byWall(o)) {
          next();
          continue;
        }
        if (run(GEAR.wallmic.time, 'mic')) {
          if (S.music === 'on') say('scout', o, 'Hears nothing but the music');
          else if (!preview) {
            const there = [...S.suspects, ...S.civs].filter(
              (s) =>
                !out(s) &&
                s.mode !== 'secured' &&
                s.f === o.f &&
                zone(s) !== zone(o) &&
                dist(s, o) <= GEAR.wallmic.reach &&
                !squadSees(S, s),
            );
            for (const s of there) S.heard.push({ ...at(s), calm: s.mode === 'calm' });
            report(o, 'Listened, holding');
            say(
              'scout',
              o,
              there.length
                ? 'Microphone: ' + there.length + (there.length > 1 ? ' people' : ' person') + ' behind the walls'
                : 'Microphone: nobody near',
            );
          }
          next();
        }
        return;
      }
      if (st.k === 'mirror') {
        if (!o.mirror || !commands.armsReach(S, o, st.eye)) {
          if (o.mirror) say('cant', o, 'No room for the mirror from here');
          next();
          continue;
        }
        delete o.peek;
        face(o, st.eye);
        if (run(GEAR.mirror.time, 'mirror')) {
          const eye = st.eye;
          o.peek = { ...at(eye), fx: st.to.x - eye.x, fy: st.to.y - eye.y };
          report(o, 'Watching in the mirror');
          if (!preview) {
            const there = [...S.suspects, ...S.civs].filter(
              (s) => !out(s) && s.mode !== 'secured' && peekSees(S, o, s),
            ).length;
            say(
              'scout',
              o,
              'Mirror: ' + (there ? there + (there > 1 ? ' people' : ' person') + ' in view' : 'nobody in view'),
            );
            for (const s of S.suspects)
              if (
                s.mode === 'calm' &&
                !s.stun &&
                s.f === eye.f &&
                dist(s, eye) < GEAR.mirror.near &&
                sees(S, s, eye) &&
                roll(S, s.id, 'mirror') < GEAR.mirror.notice
              ) {
                s.mode = 'wary';
                s.from = at(o);
                s.think = 6;
                say('alert', s, name(s) + ' notices the mirror');
              }
          }
          next();
        }
        return;
      }
      if (st.k === 'arrest' || st.k === 'check' || st.k === 'secure') {
        const list: (Suspect | Civilian)[] = st.k === 'secure' ? S.civs : S.suspects,
          s = list.find((q) => q.id === st.id),
          k = S.known[st.id];
        if (!s || (st.k === 'arrest' ? out(s) : st.k === 'check' ? s.hp > 0 || wasChecked(s) : civ(s) && reached(s))) {
          if (s && st.k === 'arrest' && s.hp <= 0 && !wasChecked(s)) {
            o.plan[0] = { ...st, k: 'check', t: 0 };
            continue;
          }
          next();
          continue;
        }
        if (st.auto && st.k === 'arrest' && !handsUp(s) && !s.stun && (st.no = (st.no || 0) + 1) > 6) {
          next();
          continue;
        }
        const goal: Tile = preview || squadSees(S, s) || !k ? s : k; // walk to where they were last seen, not where they are
        if (!near(o, goal) || !clearLine(S, o, goal) || goal !== s) {
          if (goal !== s && near(o, goal)) {
            say('lost', o, name(s) + ' is no longer there');
            next();
            continue;
          }
          const F = field(S, o, 'o');
          let b: [number, Tile] | null = null;
          for (let dx = -1; dx < 2; dx++)
            for (let dy = -1; dy < 2; dy++) {
              const p = { f: goal.f, x: goal.x + dx, y: goal.y + dy };
              if (
                (!dx && !dy) ||
                M.solid(p.f, p.x, p.y) ||
                (los(p, goal) !== 0 && !clearLine(S, p, goal)) ||
                whoAt(p, o)
              )
                continue;
              const d = F.D[I(p)] + (CHOKE[I(p)] ? 4 : 0);
              if (d < 1e9 && (!b || d < b[0])) b = [d, p];
            }
          if (!b) {
            o.act = 'queue';
            st.no2 = (st.no2 || 0) + 1;
            if (st.no2 > 40) next();
            return;
          }
          walkTo(o, b[1], st.quiet, wants);
          return;
        }
        face(o, s);
        if (st.k === 'arrest' && !handsUp(s) && !s.stun && !preview) {
          o.act = 'wait';
          return;
        }
        if (st.k === 'secure' && s.goal) {
          o.act = 'wait';
          return;
        }
        const wounded = civ(s) && s.wounded;
        if (run(wounded ? (o.firstaid ? GEAR.firstaid.treat : WOUND.treat) : R[st.k], wounded ? 'treat' : st.k)) {
          if (st.k === 'arrest' && sus(s)) {
            s.mode = 'cuffed';
            s.stun = 0;
            s.mv = null;
            if (!preview) {
              S.stats.arrests++;
              o.arrests = (o.arrests || 0) + 1;
              say('cuff', s, name(s) + ' is under arrest');
              ctx.shaken(s);
            }
          } else if (st.k === 'check' && sus(s)) {
            s.checked = 1;
            if (!preview) say('cuff', s, name(s) + ' is checked and secured');
          } else if (civ(s)) {
            s.mode = s.name ? 'leaving' : 'secured';
            s.stun = 0;
            s.goal = null;
            if (!preview) {
              s.by = o.id;
              say(
                'safe',
                s,
                name(s) + (wounded ? ' is bandaged and safe' : s.name ? ' is ready to walk out' : ' is secured'),
              );
              if (wounded) {
                delete s.wounded;
                if (S.clock) S.clock.end = 'safe';
              }
              const q = S.suspects.filter((q) => !out(q)).sort((a, b) => far(S, s, a, 'n') - far(S, s, b, 'n'))[0];
              if (q && roll(S, s.id, 'info') < 80) {
                S.heard.push({ ...at(q), told: 1 });
                say('info', s, '"I think one of them is in ' + place(q) + '"');
              }
            }
          }
          next();
        }
        return;
      }
      if (st.k === 'bag' || st.k === 'defuse') {
        const g = S.goals?.find((q) => q.id === st.id),
          to = g?.at;
        if (!g || !to || g.end || (st.k === 'defuse' && !hasKit(o))) {
          next();
          continue;
        }
        if (!near(o, to) || !clearLine(S, o, to)) {
          const spot = commands.beside(S, o, to, (t) => !whoAt(t, o));
          if (spot) walkTo(o, spot, st.quiet, wants);
          else {
            o.act = 'queue';
            if ((st.no2 = (st.no2 || 0) + 1) > 40) next();
          }
          return;
        }
        face(o, to);
        if (st.k === 'defuse') {
          o.act = 'defuse';
          g.t = (g.t || 0) + 1;
          if (g.t < TASK.defuse) return;
        } else if (!run(TASK.bag, 'bag')) return;
        g.end = 'done';
        if (!preview)
          say('goal', to, capital(g.name) + (st.k === 'defuse' ? ' has been made safe' : ' is bagged'), true, o);
        next();
        return;
      }
      // Door work
      const D = S.doors[st.d];
      if (!D || D.arch || !near(o, D) || (D.open && !['listen', 'wedge', 'knock'].includes(st.k))) {
        next();
        continue;
      }
      const no = !D.open && commands.refusal(D, st.k);
      if (no) {
        say('cant', o, no);
        next();
        continue;
      }
      face(o, D);
      if (st.k === 'knock') {
        if (run(R.knock, 'knock')) {
          say('knock', o, 'Knock, knock');
          ctx.draw(o);
          next();
        }
        return;
      }
      if (st.k === 'wedge') {
        if (whoAt(D, null) || !o.wedge) {
          if (!o.wedge) {
            next();
            continue;
          }
          o.act = 'wait';
          return;
        }
        if (run(R.wedge, 'wedge')) {
          o.wedge--;
          D.open = false;
          D.wedged = true;
          say('door', D, 'Door wedged shut', true, o);
          report(o, 'Door wedged, holding');
          next();
        }
        return;
      }
      if (st.k === 'sensor') {
        if (!o.sensor || D.sensor) {
          next();
          continue;
        }
        if (run(GEAR.sensor.time, 'sensor')) {
          o.sensor--;
          D.sensor = true;
          say('door', D, 'Sensor on the door', true, o);
          report(o, 'Sensor on the door, holding');
          next();
        }
        return;
      }
      if (st.k === 'camera') {
        if (!o.camera) {
          next();
          continue;
        }
        if (run(R.camera, 'camera')) {
          o.cam = [st.d, 1 - sideOf(S, o, st.d)];
          report(o, 'Watching under the door');
          D.knowLock = D.knowTrap = true;
          say(
            'scout',
            D,
            D.trapped
              ? 'Camera in: the door is trapped'
              : D.locked
                ? 'Camera in: the door is locked'
                : 'Camera in: door is unlocked, no trap',
            true,
            o,
          );
          for (const s of preview ? [] : S.suspects)
            if (
              s.mode === 'calm' &&
              s.f === D.f &&
              dist(s, D) < 5 &&
              sees(S, s, SIDES[st.d][o.cam![1]]) &&
              roll(S, s.id, 'cam') < 25
            ) {
              s.mode = 'wary';
              s.from = at(o);
              s.think = 6;
              say('alert', s, name(s) + ' notices the camera');
            }
          next();
        }
        return;
      }
      if (st.k === 'listen') {
        if (run(R.listen, 'listen')) {
          if (S.music === 'on') say('scout', o, 'Hears nothing but the music');
          else if (!preview) {
            const z = zone(SIDES[st.d][1 - sideOf(S, o, st.d)]),
              F = field(S, o, 'n');
            let any = 0;
            for (const s of [...S.suspects, ...S.civs])
              if (!out(s) && s.mode !== 'secured' && (zone(s) === z || F.D[I(s)] / 5 < 9) && zone(s) !== zone(o)) {
                any++;
                const j = roll(S, s.id, 'ear'),
                  l = ZT[zone(s)!] ? ZT[zone(s)!].filter((t) => dist(t, s) < 1.6) : [at(s)];
                S.heard.push({ ...l[((j * l.length) / 100) | 0], calm: s.mode === 'calm' });
                if (sus(s) && s.ambush === st.d) {
                  const inside = SIDES[st.d][1 - sideOf(S, o, st.d)],
                    beside = los(SIDES[st.d][1 - SIDES[st.d].indexOf(inside)], s) < 0;
                  say(
                    'scout',
                    inside,
                    beside
                      ? (s.luredAt && S.turn - s.luredAt < 4 ? 'That came from' : 'Slow breathing') +
                          ' right beside the door'
                      : 'A gun is cocked, facing the door',
                    true,
                    o,
                  );
                }
              }
            report(o, S.officers.some((q) => q.g === o.g && q.cam) ? 'Listened, camera still in' : 'Listened, holding');
            say('scout', o, any ? 'Hears ' + any + (any > 1 ? ' people' : ' person') : 'Hears nothing');
          }
          next();
        }
        return;
      }
      if (st.k === 'disarm') {
        // Only a trap the team has found, and only once: someone else may have got there first
        if (!D.knowTrap || !D.trapped) {
          report(o, 'Holding at the door');
          next();
          continue;
        }
        st.on = D.id; // whoever wants through this door waits
        if (run(disarming(o), 'disarm')) {
          D.trapped = false;
          say('door', D, 'Trap disarmed', true, o);
          report(o, 'Trap disarmed, holding');
          next();
        }
        return;
      }
      if (st.k === 'open') {
        if (openWork(o, st, D)) next();
        return;
      }
      if (st.k === 'kick') {
        if (run(R.kick, 'kick')) {
          ctx.noise(D, R.noise.kick, 'a kick at the door');
          if (
            D.locked &&
            !preview &&
            !(M.THIN && DOORS[D.id].kind === 'door') &&
            roll(S, o.id, 'kick') >= R.kickLocked
          ) {
            D.knowLock = true;
            st.t = 0;
            say('door', D, 'The lock holds. Kicking again', true, o);
          } else {
            ctx.openDoor(D, o, 'kick');
            next();
          }
        }
        return;
      }
      if (st.k === 'ram') {
        if (!o.ram) {
          next();
          continue;
        }
        if (run(GEAR.ram.time, 'ram')) {
          const behind = SIDES[st.d][1 - sideOf(S, o, st.d)];
          ctx.noise(D, R.noise.kick, 'a door being rammed');
          ctx.openDoor(D, o, 'ram');
          const who = whoAt(behind, o);
          if (who && !preview) {
            say('bean', who, name(who) + ' is knocked back by the door');
            if (sus(who)) ctx.daze(who, GEAR.ram.stun);
            else who.stun = Math.max(who.stun, GEAR.ram.stun);
          }
          next();
        }
        return;
      }
      if (st.k === 'breach') {
        if (o.weapon !== 'breachgun') {
          next();
          continue;
        }
        if (run(GEAR.breachgun.time, 'breach')) {
          ctx.noise(D, GEAR.breachgun.noise, 'a shotgun at the door');
          if (D.wedged) {
            D.locked = false;
            D.knowLock = true;
            say('door', D, 'The lock is shot out, but the wedge holds', true, o);
          } else ctx.openDoor(D, o, 'breach');
          next();
        }
        return;
      }
      if (st.k === 'charge') {
        if (!o.charge) {
          next();
          continue;
        }
        if (run(R.charge, 'charge')) {
          o.charge--;
          D.charge = true;
          say('door', D, 'Charge set', true, o);
          next();
        }
        return;
      }
      if (st.k === 'blow') {
        if (!D.charge) {
          next();
          continue;
        }
        if (run(R.blow, 'blow')) {
          const s = sideOf(S, o, st.d);
          ctx.openDoor(D, o, 'charge');
          ctx.noise(D, R.noise.blast, 'an explosion');
          ctx.flashAt(SIDES[st.d][1 - s], 3.2, 26, 0, 'Breach');
          if (!preview)
            for (const e of people())
              if (e.hp > 0) {
                if (SIDES[st.d].some((p) => same(e, p))) {
                  ctx.hurt(e, 1, o);
                  e.stun = Math.max(e.stun, 22);
                }
              }
          next();
        }
        return;
      }
      next();
    }
  }
  return { officer };
}

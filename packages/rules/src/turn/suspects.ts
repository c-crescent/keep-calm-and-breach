import { able, civOut, handsUp, out } from '../people.ts';
import { pick, roll } from '../random.ts';
import { GEAR, MUSIC, WEAPON } from '../numbers.ts';
import type { Civilian, Officer, Person, Shot, Suspect, Tile, Want } from '../types.ts';
import type { World } from '../world.ts';
import { CALLS, type Call } from './calls.ts';
import type { Suspects, Turn } from './turn.ts';

export function createSuspects(w: World, ctx: Turn): Suspects {
  const {
    CHOKE,
    DOORS,
    I,
    M,
    SIDES,
    TILES,
    ZD,
    ZT,
    at,
    clearLine,
    dist,
    doorAt,
    field,
    lineIf,
    los,
    near,
    path,
    same,
    sees,
    squadSees,
    tilesTo,
    zone,
  } = w;
  const { R, S, civ, face, name, off, place, say, sus, whoAt } = ctx;

  // ---- Suspects: an intention chosen as the turn starts, and reactions during it
  function contact(s: Suspect, o: Person) {
    if (['contact', 'fight', 'threat'].includes(s.mode) || handsUp(s)) return;
    const ready = s.mode === 'wary';
    s.mode = 'contact';
    s.goal = null;
    s.timer =
      ((s.drawn || 0) >= S.turn ? 12 : s.ambush !== undefined && s.ambush !== null ? 2 : ready ? 4 : 8) +
      (roll(S, s.id, 'react') % 6);
    s.ambush = s.ajar = null;
    if (o) {
      face(s, o);
      s.from = at(o);
    }
  }
  const mates = (s: Suspect) =>
    S.suspects.filter((q) => q !== s && (out(q) || q.mode === 'up') && q.f === s.f && dist(q, s) < 12).length;
  function decide(s: Suspect, seen: Officer[]) {
    const pressure =
        Math.min(4, seen.length) * 8 +
        ((s.drawn || 0) >= S.turn ? 15 : 0) +
        (s.challenged ? 10 : 0) +
        (S.turn - (s.gassed ?? -9) < 2 ? GEAR.gas.pressure : 0) +
        (s.flashed ? 28 : 0) +
        (s.hp < s.max ? 15 : 0) +
        mates(s) * 12,
      chance = Math.max(4, Math.min(90, R.nerve + pressure - s.morale)),
      r = roll(S, s.id, 'nerve');
    const c = !s.flashed && S.civs.find((c) => !civOut(c) && c.f === s.f && dist(c, s) < 3.3 && clearLine(S, s, c));
    const flashed = s.flashed;
    s.flashed = 0;
    s.challenged = 0;
    // Those who called out that they give up do so, and those who lied go through with the trick
    const word = flashed ? undefined : s.word;
    s.word = undefined;
    if (r < chance || word || M.DRILL) {
      if (M.DRILL ? false : word ? word === 'false' : s.morale > 45 && roll(S, s.id, 'fake') < 25) {
        s.mode = 'fake';
        s.timer = 15 + (roll(S, s.id, 'fakewait') % 20);
      } else s.mode = 'up';
      s.mv = s.mv && s.mv.done ? s.mv : null;
      s.aim = 0;
      s.goal = null;
      say('up', s, name(s) + ' raises their hands', squadSees(S, s));
    } else if (c && roll(S, s.id, 'threat') < (s.leader ? 70 : 35)) {
      s.mode = 'threat';
      s.held = c.id;
      s.timer = 40 + (roll(S, s.id, 'threatwait') % 30);
      say('threat', s, name(s) + ' turns the gun on a hostage', squadSees(S, s));
    } else if (r < chance + (100 - chance) * 0.3) {
      s.timer = 9 + (roll(S, s.id, 'dither') % 7);
      say('dither', s, name(s) + ' hesitates, gun in hand', squadSees(S, s));
    } else {
      s.mode = 'fight';
      s.aim = 0;
      say('aim', s, name(s) + ' takes aim', squadSees(S, s));
    }
  }
  const byDecks = (s: Suspect, z: string) => ZT[z].some((t) => near(t, M.MUSIC!)) && !s.leader;
  const inHouse = (z: string | null) => !!z && z !== 'Outside';
  /** The team is close enough to be worth talking to, and can't see this person. */
  const inEarshot = (e: Suspect | Civilian, metres = 14) => {
    if (squadSees(S, e)) return false;
    const F = field(S, e, 'n');
    return S.officers.some((o) => able(o) && F.D[I(o)] / 5 < metres);
  };
  function call(who: Suspect | Civilian, from: Tile, kind: Call, bait = false) {
    const said = (S.said ||= []),
      fresh = CALLS[kind].filter((l) => !said.includes(l)),
      line = pick(S, who.id, 'line', fresh.length ? fresh : CALLS[kind]);
    said.push(line);
    S.heard.push({ ...at(from), ...(bait ? { lure: 1 } : {}) });
    say('call', at(from), line);
  }
  function cry(c: Civilian) {
    if (civOut(c) || c.comply || c.stun || c.goal || c.cried || !inEarshot(c, 10) || roll(S, c.id, 'cry') >= 10) return;
    c.cried = 1;
    call(c, c, 'cry');
  }
  /** Where to wait for whoever comes through door d into this room: out of sight beside it, or aiming at it. */
  function lairs(z: string, d: number) {
    const i = SIDES[d].findIndex((p) => zone(p) === z),
      inside = SIDES[d][i],
      here = ZT[z].filter((t) => !CHOKE[I(t)] && t.f === inside.f),
      aim = here.filter((t) => lineIf(t, DOORS[d], [d])),
      cover = aim.filter((t) =>
        tilesTo(DOORS[d], t)
          .slice(0, -1)
          .some((c) => near(c, t) && 'sc'.includes(M.cell(c.f, c.x, c.y))),
      );
    return {
      inside,
      corner: here.filter((t) => dist(t, inside) < 3.4 && los(SIDES[d][1 - i], t) < 0 && los(inside, t) >= 0),
      aim: cover.length ? cover : aim,
    };
  }
  // Waiting in ambush: every few turns, something to draw the team in
  function bait(s: Suspect, z: string) {
    if ((s.lured || 0) > 2 || S.turn - (s.luredAt ?? -9) < 4 || !inEarshot(s) || roll(S, s.id, 'lure') >= 30)
      return false;
    s.lured = (s.lured || 0) + 1;
    s.luredAt = S.turn;
    const hostage = S.civs.find((c) => !civOut(c) && zone(c) === z),
      kind = pick(
        S,
        s.id,
        'bait',
        S.music === 'on' ? (['cry', 'yield'] as const) : (['cry', 'yield', 'noise', 'noise'] as const),
      );
    if (kind === 'yield') {
      s.word = 'false';
      call(s, s, 'yield', true);
    } else {
      // A voice or a thrown thing that seems to come from the far end, or from where a hostage really is
      const F = ZT[z].filter((t) => !CHOKE[I(t)] && clearLine(S, s, t)).sort((a, b) => dist(b, s) - dist(a, s));
      call(s, kind === 'cry' && hostage ? hostage : F[0] || s, kind, true);
    }
    say('alert', s, name(s) + ' is baiting you from ' + place(s), false);
    return true;
  }
  function intend(s: Suspect) {
    if (M.DRILL) return;
    const r = roll(S, s.id, 'plan'),
      z = zone(s) || s.home,
      here = ZT[z].filter((t) => !CHOKE[I(t)]);
    if ((s.drawn || 0) >= S.turn && s.goal) return;
    if (typeof s.ajar === 'number' || s.mute) return;
    if (typeof s.ambush === 'number') {
      if (!s.goal && !bait(s, z) && roll(S, s.id, 'tire') < 12) {
        s.ambush = null;
        s.word = undefined;
      }
      return;
    }
    if (!ZD[z]) {
      // Open ground without a door to wait at, such as a car park: back to the nearest place that has one
      const F = field(S, s, 's');
      s.goal = TILES.filter((t) => ZD[zone(t)!] && inHouse(zone(t)) && !CHOKE[I(t)] && F.D[I(t)] < 1e9).sort(
        (a, b) => F.D[I(a)] - F.D[I(b)],
      )[0];
      return;
    }
    if (s.mode === 'calm') {
      if (S.turn > 6 && r >= 94) {
        s.mode = 'wary';
        say('alert', s, name(s) + ' grows restless', squadSees(S, s));
        return;
      }
      if (S.music !== 'on' && inEarshot(s, 10) && roll(S, s.id, 'clumsy') < 4) call(s, s, 'noise');
      if (r < 45 || (s.leader && r < 75)) {
        const d = pick(S, s.id, 'look', [
          [0, 1],
          [1, 0],
          [-1, 0],
          [0, -1],
          [-1, 1],
          [1, 1],
        ]);
        s.fx = d[0];
        s.fy = d[1];
      } else if (r < 78 || s.leader || S.turn < 3) s.goal = pick(S, s.id, 'go', here);
      else {
        // They have the codes of the steel doors, but don't go through one for no reason
        const ways = ZD[z].filter((d) => S.doors[d].open || DOORS[d].kind !== 'steel');
        if (!ways.length) {
          s.goal = pick(S, s.id, 'go', here);
          return;
        }
        const d = pick(S, s.id, 'door', ways),
          q = zone(SIDES[d].find((p) => zone(p) !== z)!);
        if (inHouse(q))
          s.goal = pick(
            S,
            s.id,
            'room',
            ZT[q!].filter((t) => !CHOKE[I(t)]),
          );
      }
      return;
    }
    // Wary. They expect company through the door nearest to the noise.
    const src = s.from || SIDES[ZD[z][0]][0],
      F = field(S, src, 'n'),
      into = ZD[z]
        .map((d): [number, number] => [Math.min(...SIDES[d].map((p) => F.D[I(p)])), d])
        .sort((a, b) => a[0] - b[0])
        .map((q) => q[1]),
      d = into[0],
      D = S.doors[d],
      { inside, corner, aim } = lairs(z, d),
      by = (l: Tile[], n = 4) =>
        l
          .slice()
          .sort((a, b) => dist(s, a) - dist(s, b))
          .slice(0, n);
    s.watch = at(DOORS[d]);
    if (s.word === 'true') return;
    if (s.morale < 55 && !s.leader && !s.word && inEarshot(s) && roll(S, s.id, 'enough') < 12) {
      s.word = 'true';
      s.goal = null;
      call(s, s, 'yield');
      say('alert', s, name(s) + ' has had enough and means it', false);
      return;
    }
    // They can't hear the team coming either, and may do something about it
    if (S.music === 'on' && byDecks(s, z) && roll(S, s.id, 'mute') < MUSIC.suspect) {
      s.mute = 1;
      s.goal = pick(
        S,
        s.id,
        'decks',
        TILES.filter((t) => near(t, M.MUSIC!) && zone(t) === z),
      );
      say('move', s, name(s) + ' heads for the decks', squadSees(S, s));
      return;
    }
    // What this room allows, and how tempting each is
    const back = into.slice(1).filter((e) => {
        const q = zone(SIDES[e].find((p) => zone(p) !== z)!);
        return !S.doors[e].wedged && !S.doors[e].trapped && inHouse(q) && lairs(q!, e).corner.length;
      }),
      plans: [how: 'corner' | 'aim' | 'ajar' | 'back' | 'hunt' | 'stay', weight: number][] = [
        ['corner', corner.length ? 32 : 0],
        ['aim', aim.length ? 24 : 0],
        ['ajar', corner.length && !D.open && !D.locked && !D.trapped && !D.wedged && DOORS[d].kind === 'door' ? 14 : 0],
        ['back', back.length && !s.leader && s.from ? 14 : 0],
        ['hunt', !s.leader && s.from && s.morale > 50 ? 14 : 0],
        ['stay', 10],
      ];
    let left = (r * plans.reduce((a, p) => a + p[1], 0)) / 100;
    const how = plans.find((p) => (left -= p[1]) < 0)![0];
    s.goal = null;
    if (how === 'corner') {
      s.goal = pick(S, s.id, 'corner', by(corner));
      s.ambush = d;
      say('move', s, name(s) + ' slips into a corner beside the door in ' + place(s), squadSees(S, s));
    } else if (how === 'aim') {
      s.goal = pick(S, s.id, 'cover', by(aim));
      s.ambush = d;
      say('move', s, name(s) + ' takes aim at the door in ' + place(s), squadSees(S, s));
    } else if (how === 'ajar') {
      s.goal = at(inside);
      s.ajar = d;
      say('move', s, name(s) + ' goes to open a door and wait behind it, in ' + place(s), squadSees(S, s));
    } else if (how === 'back') {
      const e = pick(S, s.id, 'back', back),
        q = zone(SIDES[e].find((p) => zone(p) !== z)!)!;
      s.goal = pick(S, s.id, 'corner', by(lairs(q, e).corner));
      s.ambush = e;
      if (inEarshot(s)) call(s, s, 'run', true);
      say('move', s, name(s) + ' falls back to wait in the next room', squadSees(S, s));
    } else if (how === 'hunt') {
      const from = s.from!;
      const G = field(S, s, 's'),
        l = TILES.filter((t) => inHouse(zone(t)) && !CHOKE[I(t)] && dist(t, from) < 5 && G.D[I(t)] < 160);
      if (l.length) {
        s.goal = pick(S, s.id, 'hunt', l);
        say('move', s, name(s) + ' goes looking for the noise', squadSees(S, s));
      }
    }
  }
  // At the door they mean to leave ajar: open it, then hide beside it
  function setAjar(s: Suspect) {
    const D = S.doors[s.ajar!],
      z = zone(s),
      side = z && SIDES[D.id].some((p) => same(p, s)) ? lairs(z, D.id) : null;
    if (!side || !side.corner.length) {
      s.ajar = null;
      return;
    }
    face(s, D);
    if (!D.open) {
      s.work = (s.work || 0) + 1;
      if (s.work <= 10) return;
      ctx.openDoor(D, s, 'open');
      if (S.music !== 'on' && inEarshot(s, 9)) {
        S.heard.push(at(D));
        say('call', at(D), 'A door creaks');
      }
    }
    s.work = 0;
    s.ajar = null;
    s.ambush = D.id;
    s.goal = pick(S, s.id, 'corner', side.corner);
  }
  function mute(s: Suspect) {
    if (S.music === 'on' && near(s, M.MUSIC!)) {
      face(s, M.MUSIC!);
      s.work = (s.work || 0) + 1;
      if (s.work <= MUSIC.cut) return;
      ctx.silence(s);
    }
    s.work = 0;
    s.mute = 0;
    s.think = 5;
  }
  // Suspects and civilians walk the same way; a wedged door has to be forced
  function stroll(e: Suspect | Civilian, wants: Want[]) {
    if (e.mv) return false;
    if (!e.goal || same(e, e.goal)) {
      e.goal = null;
      return true;
    }
    const p = path(S, e, e.goal, 's'),
      n = p && p[0];
    if (!p || !n) {
      e.goal = null;
      return true;
    }
    const d = doorAt[I(n)],
      D = S.doors[d];
    if (d >= 0 && !D.open) {
      face(e, D);
      e.work = (e.work || 0) + 1;
      if (civ(e) && (D.wedged || DOORS[d].kind === 'steel')) {
        e.goal = null;
        return true;
      }
      if (D.wedged) {
        if (e.work === 5) {
          say('force', D, 'Someone is forcing the wedged door');
          ctx.noise(D, R.noise.force, 'a door being forced');
        }
        if (e.work > R.force) {
          e.work = 0;
          ctx.openDoor(D, e, 'force');
        }
        return false;
      }
      if (e.work > 7) {
        e.work = 0;
        ctx.openDoor(D, e, 'open');
      }
      return false;
    }
    const w = whoAt(n, e);
    if (w && !off(w)) {
      e.wait = (e.wait || 0) + 1;
      if (e.wait > 4) {
        e.wait = 0;
        for (let i = 1; i < Math.min(4, p.length); i++) {
          const dq = doorAt[I(p[i])];
          if (dq >= 0 && !S.doors[dq].open) break;
          if (!whoAt(p[i], e)) {
            wants.push({ e, to: p[i], via: p.slice(0, i) });
            return false;
          }
        }
        e.goal = null;
      }
      return false;
    }
    if (w && off(w) && civ(e)) {
      e.goal = null;
      return true;
    }
    wants.push({ e, to: n });
    return false;
  }
  // Told to get out of a doorway: step to the nearest clear tile
  function aside(e: Person, wants: Want[]) {
    if (!CHOKE[I(e)] || e.mv || !S.officers.some((o) => able(o) && sees(S, o, e))) return false;
    let b: [number, Tile[]] | null = null;
    const F = field(S, e, 's');
    for (const t of TILES) {
      const d = F.D[I(t)];
      if (CHOKE[I(t)] || d > 24 || whoAt(t, e) || (b && d >= b[0])) continue;
      const p = path(S, e, t, 's')!;
      if (
        p.some((q) => {
          const k = doorAt[I(q)],
            w = whoAt(q, e);
          return (k >= 0 && !S.doors[k].open) || (w && sus(w) && !handsUp(w));
        })
      )
        continue;
      b = [d, p];
    }
    if (!b) return false;
    wants.push({ e, to: b[1].at(-1)!, via: b[1].length > 1 ? b[1].slice(0, -1) : null });
    return true;
  }
  function told(c: Civilian) {
    c.calls++;
    const r = roll(S, c.id, 'told');
    if (r < 45 + c.calls * 15 - c.nerve / 5) {
      c.comply = 1;
      c.goal = null;
      say('comply', c, name(c) + ' gets down');
    } else if (r > 88) ctx.bolt(c);
    else if (c.calls === 1) say('refuse', c, name(c) + ' is too scared to move');
  }
  function civilian(c: Civilian, wants: Want[]) {
    if (civOut(c) || c.wounded) return;
    if (c.stun) {
      c.stun--;
      return;
    }
    if (c.goal) {
      if (stroll(c, wants)) say('panic', c, name(c) + ' stops running', squadSees(S, c));
      return;
    }
    if (c.mode === 'leaving') return ctx.leave(c, wants);
    if (c.comply) {
      if (aside(c, wants)) return;
      c.unseen = squadSees(S, c) ? 0 : c.unseen + 1;
      if (c.unseen > 70) {
        c.unseen = 0;
        if (roll(S, c.id, 'wander') < 15) ctx.bolt(c);
      }
    }
  }
  function suspect(s: Suspect, wants: Want[], shots: Shot[]) {
    if (out(s)) return;
    if (s.cd) s.cd--;
    if (s.stun) {
      s.stun--;
      if (!s.stun && !handsUp(s)) {
        s.mode = 'contact';
        s.timer = 3 + (roll(S, s.id, 'recover') % 5);
      }
      return;
    }
    const seen = S.officers
      .filter((o) => o.hp > 0 && sees(S, s, o))
      .sort((a, b) => dist(s, a) - dist(s, b) || a.n - b.n);
    if (handsUp(s) && aside(s, wants)) return;
    if (s.mode === 'up') {
      const w = S.officers.some((o) => able(o) && sees(S, o, s));
      s.unseen = w ? 0 : s.unseen + 1;
      if (s.unseen > 35 && !M.DRILL) {
        s.unseen = 0;
        if (roll(S, s.id, 'relapse') < 30) {
          s.mode = 'wary';
          s.think = 1;
          s.morale += 8;
          say('alert', s, name(s) + ' was left unwatched and picks the gun back up', false);
        }
      }
      return;
    }
    if (s.mode === 'fake') {
      const eyes = S.officers.filter((o) => able(o) && sees(S, o, s)).length;
      if (eyes >= 2) {
        s.pinned = (s.pinned || 0) + 1;
        if (s.pinned > 20) {
          s.mode = 'up';
          say('up', s, name(s) + ' drops the hidden gun: two officers had them covered');
        }
      } else if (--s.timer <= 0 && seen.length) {
        s.mode = 'fight';
        s.aim = 1;
        say('aim', s, name(s) + ' was faking and draws!');
      }
      return;
    }
    if (s.mode === 'calm' || s.mode === 'wary') {
      if (seen.length) {
        say('spot', s, name(s) + ' spots ' + name(seen[0]), squadSees(S, s));
        contact(s, seen[0]);
      } else {
        if (s.think && !--s.think) intend(s);
        if (s.mute && !s.goal && !s.mv) return mute(s);
        if (typeof s.ajar === 'number' && !s.goal && !s.mv) return setAjar(s);
        const eye = typeof s.ambush === 'number' ? SIDES[s.ambush].find((p) => zone(p) === zone(s)) : s.watch;
        if (s.goal) {
          if (stroll(s, wants) && s.mode === 'wary' && eye) face(s, eye);
        } else if (s.mode === 'wary' && !s.mv && eye) face(s, eye);
        return;
      }
    }
    if (s.mode === 'contact') {
      if (seen.length) face(s, seen[0]);
      if (--s.timer <= 0) {
        if (seen.length || s.flashed || s.challenged) decide(s, seen);
        else {
          s.mode = 'wary';
          s.think = 4;
        }
      }
      return;
    }
    if (s.mode === 'threat') {
      const c = S.civs.find((q) => q.id === s.held);
      if (!c || civOut(c) || !clearLine(S, s, c)) {
        s.mode = 'contact';
        s.timer = 3;
        s.held = null;
        return;
      }
      face(s, c);
      if (!S.officers.some((o) => o.hp > 0 && sees(S, o, s))) {
        s.away = (s.away || 0) + 1;
        if (s.away > 60) {
          s.away = 0;
          s.mode = 'wary';
          s.think = 3;
          s.held = null;
        }
        return;
      }
      if (--s.timer <= 0) {
        s.held = null;
        if (roll(S, s.id, 'yield') < 55 + mates(s) * 10 - (s.morale - 50) / 2) {
          s.mode = 'up';
          say('up', s, name(s) + ' lets the hostage go and surrenders');
        } else {
          shots.push([s, c]);
          s.mode = 'fight';
          s.aim = 0;
          s.cd = 6;
        }
      }
      return;
    }
    if (s.mode === 'fight') {
      if (!seen.length) {
        s.aim = Math.max(0, s.aim - 1);
        s.lost = (s.lost || 0) + 1;
        if (s.lost > 15) {
          s.lost = 0;
          s.mode = 'wary';
          s.think = 4;
        }
        return;
      }
      s.lost = 0;
      face(s, seen[0]);
      // Their own tear gas, at whoever stands far enough off not to be in it with them
      const far = dist(s, seen[0]);
      if (s.gas && !s.cd && far >= GEAR.gas.least && far <= R.throwMax && roll(S, s.id, 'lob') < GEAR.gas.thrown) {
        s.gas--;
        s.cd = R.throwT + R.fuse;
        S.flying.push({ ...at(seen[0]), of: s.f, ox: s.x, oy: s.y, t: 0, gas: 1, theirs: 1 });
        say('alert', s, name(s) + ' throws tear gas', squadSees(S, s));
        return;
      }
      s.aim++;
      if (s.aim >= R.suspectAim && !s.cd) {
        s.cd = WEAPON[s.weapon].rate;
        shots.push([s, seen[0]]);
      }
    }
  }
  return { contact, told, call, cry, intend, suspect, civilian };
}

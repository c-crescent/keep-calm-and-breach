import { hyp } from '../tables.ts';
import { believed, civOut, danger, handsUp, out } from '../people.ts';
import { pick, roll } from '../random.ts';
import { WEAPON } from '../numbers.ts';
import type { Civilian, DoorState, GameEvent, Hit, Officer, Person, Suspect, Tile } from '../types.ts';
import type { World } from '../world.ts';
import type { Events, Turn } from './turn.ts';

export function createEvents(w: World, ctx: Turn): Events {
  const { CHOKE, I, M, TILES, at, clearLine, dist, field, near, squadSees, tilesTo, zone } = w;
  const { R, S, civ, face, log, name, off, people, say, sus, preview } = ctx;

  // ---- Sound travels along the floor plan: round corners freely, through closed doors with a loss
  function noise(p: Tile, radius: number, why: string) {
    if (preview) return;
    const F = field(S, p, 'n');
    for (const s of S.suspects) {
      if (out(s) || s.stun || !['calm', 'wary'].includes(s.mode) || F.D[I(s)] / 5 > radius) continue;
      s.from = at(p);
      if (s.mode === 'wary') continue;
      s.mode = 'wary';
      s.goal = null;
      s.think = 5 + (roll(S, s.id, 'startle') % 6);
      say('alert', s, name(s) + ' heard ' + why, squadSees(S, s));
    }
    if (radius > 15)
      for (const c of S.civs)
        if (!civOut(c) && !c.stun && !c.goal && F.D[I(c)] / 5 < 10 && !c.jump) {
          c.jump = 1;
          if (roll(S, c.id, 'jump') + (c.comply ? 25 : 0) < 22) bolt(c);
        }
  }
  function silence(by: Person) {
    if (preview || S.music !== 'on') return;
    S.music = 'cut';
    say('music', M.MUSIC!, 'The music stops', true, by);
    for (const s of S.suspects) {
      if (s === by || out(s) || !['calm', 'wary'].includes(s.mode)) continue;
      s.from = at(by);
      if (s.mode === 'wary') continue;
      s.mode = 'wary';
      s.goal = null;
      s.think = 5 + (roll(S, s.id, 'hush') % 15);
      say('alert', s, name(s) + ' notices that the music has stopped', squadSees(S, s));
    }
  }
  function release(by: Person) {
    if (S.steel !== 'locked') return;
    S.steel = 'released';
    for (const D of S.doors)
      if (w.DOORS[D.id].kind === 'steel') {
        D.locked = false;
        if (D.thought) D.thought.locked = false;
      }
    say('release', M.RELEASE!, 'The steel doors are released', true, by);
  }
  function bolt(c: Civilian) {
    if (c.wounded) return;
    const z = zone(c),
      F = field(S, c, 's'),
      opts = TILES.filter(
        (t) =>
          F.D[I(t)] > 10 &&
          F.D[I(t)] < 60 &&
          !CHOKE[I(t)] &&
          zone(t) !== 'Outside' &&
          (zone(t) !== z || roll(S, c.id, 'x') < 50),
      );
    if (!opts.length) return;
    c.goal = pick(S, c.id, 'run', opts);
    c.comply = 0;
    say('panic', c, name(c) + ' panics and runs', squadSees(S, c));
  }
  // Officers knock: some come to look, some get ready, some ignore it. It works less well each time.
  function draw(o: Officer) {
    if (preview) return;
    const F = field(S, o, 'n'),
      k = S.knocks++ * 15;
    const list = S.suspects
      .filter((s) => !out(s) && !s.stun && !s.leader && ['calm', 'wary'].includes(s.mode) && F.D[I(s)] / 5 < 16)
      .sort((a, b) => F.D[I(a)] - F.D[I(b)] || a.n - b.n);
    let taken = false,
      answered = false;
    for (const s of list) {
      s.think = 0;
      s.from = at(o);
      if (!taken && roll(S, s.id, 'bait') < (s.mode === 'calm' ? 75 : 35) - k) {
        taken = true;
        s.goal = at(o);
        s.drawn = S.turn + 1;
        s.ambush = null;
        say('alert', s, name(s) + ' takes the bait and comes to look', squadSees(S, s));
      } else if (s.mode === 'calm' && roll(S, s.id, 'ignore') >= k) {
        s.mode = 'wary';
        s.think = 6;
        if (!answered && !squadSees(S, s) && roll(S, s.id, 'reply') < 50) {
          answered = true;
          ctx.call(s, s, 'reply');
        }
        say('alert', s, name(s) + ' hears the knock and does not trust it', squadSees(S, s));
      }
    }
  }
  function openDoor(D: DoorState, by: Person, how: 'open' | 'kick' | 'charge' | 'force') {
    if (D.open) return;
    const boom = D.trapped && how !== 'charge' && !(how === 'open' && D.knowTrap) && off(by);
    if (!off(by) && !squadSees(S, D)) D.thought = believed(D);
    D.open = true;
    D.charge = D.wedged = false;
    if (off(by)) D.knowLock = D.knowTrap = true;
    if (boom && !preview) {
      say('blast', D, 'The door was trapped');
      noise(D, R.noise.blast, 'the trap go off');
      for (const e of people())
        if (e.hp > 0 && near(e, D)) {
          hurt(e, 1);
          e.stun = Math.max(e.stun, 20);
        }
    }
    D.trapped = false;
    D.locked = false;
    say(
      'door',
      D,
      how === 'charge' ? 'The charge blows the door in' : how === 'kick' ? 'Door kicked in' : 'Door opens',
      off(by) || squadSees(S, D),
      by,
    );
    // Opening a door yourself is the mark for everyone waiting for it at that door
    if (by.id !== S.player) return;
    let went = false;
    for (const o of S.officers)
      for (const s of o.plan)
        if (o.hp > 0 && s.k === 'hold' && s.code === 'M' && s.d === D.id && !s.go) {
          s.go = 1;
          went = true;
        }
    if (went) say('mark', by, 'Go, go, go!');
  }
  function flashAt(p: Tile, radius: number, len: number, offLen: number, label: string, g?: string) {
    if (g) S.bangs[g] = 1;
    say('flash', p, label);
    noise(p, R.noise.flash, 'a flashbang');
    if (preview) return;
    for (const e of people()) {
      if (e.hp <= 0 || e.f !== p.f || dist(e, p) > radius || !clearLine(S, p, e)) continue;
      const n = off(e) ? offLen : len;
      if (!n) continue;
      e.stun = Math.max(e.stun, n);
      e.aim = 0;
      e.track = 0;
      if (sus(e)) {
        e.flashed = 1;
        if (!handsUp(e) && e.mode !== 'cuffed') e.mode = 'wary';
        e.timer = 0;
        e.goal = null;
      } else if (off(e)) say('stun', e, name(e) + ' is caught by the flash');
      else e.goal = null;
    }
  }
  function hurt(e: Person, n: number, by?: Person) {
    if (e.hp <= 0) return;
    e.hp = Math.max(0, e.hp - n);
    const down = !e.hp;
    if (off(e)) say('hit', e, name(e) + (down ? ' is down' : ' is hit but still up'));
    else if (civ(e)) {
      say('hit', e, name(e) + (down ? ' has been killed' : ' is wounded'), squadSees(S, e));
      if (down && by && off(by)) S.stats.civBySquad++;
      if (!down && e.mode !== 'secured') bolt(e);
    } else {
      say('hit', e, name(e) + (down ? ' is down' : ' is hit'), squadSees(S, e));
      if (down) {
        S.stats[e.lastBad ? 'killsBad' : 'killsOk']++;
        shaken(e);
      } else {
        e.morale -= 20;
        if (by) face(e, by);
        if (danger(e)) {
          e.mode = 'contact';
          e.timer = 3;
          e.held = null;
        }
      }
    }
    if (down) {
      e.mv = null;
      if (off(e)) e.cam = null;
      else e.goal = null;
    }
  }
  const shaken = (who: Person) => {
    for (const s of S.suspects) if (s !== who && !out(s) && s.f === who.f && dist(s, who) < 12) s.morale -= 15;
  };

  function shoot(a: Officer | Suspect, b: Person, hits: Hit[]) {
    if (!clearLine(S, a, b)) return;
    const w = WEAPON[a.weapon],
      d = dist(a, b);
    let p = w.acc - w.fall * d - (off(a) ? 0 : 6);
    if (a.mv) p -= 18;
    if (b.mv) p -= 10;
    let cover = 0;
    for (const c of tilesTo(a, b))
      if (near(c, b)) {
        const k = M.cell(c.f, c.x, c.y);
        if (k === 's') cover = Math.max(cover, R.softCover);
        if (k === 'c') cover = Math.max(cover, R.hardCover);
      }
    p = Math.max(8, Math.min(95, p - cover));
    const hit = roll(S, a.id, 'shot') < p,
      mine = off(a),
      shot: GameEvent = {
        type: 'shot',
        t: ctx.tick,
        turn: S.turn,
        who: a.id,
        at: b.id,
        gun: a.weapon,
        f: a.f,
        x: a.x,
        y: a.y,
        tf: b.f,
        tx: b.x,
        ty: b.y,
        hit,
        off: mine,
        seen: mine || off(b) || squadSees(S, a) || squadSees(S, b),
      };
    let bad = false;
    if (mine) {
      S.stats.shots++;
      if (sus(b)) bad = b.lastBad = !danger(b);
      if (bad) S.stats.bad++;
    }
    shot.text =
      name(a) +
      ' fires at ' +
      name(b) +
      (bad ? ', who was not a threat' : '') +
      (hit ? '' : ' and misses') +
      (cover ? ' (cover)' : '');
    ctx.ev.push(shot);
    log.push(shot);
    if (hit) hits.push([b, w.dmg(d), a]);
    else if (!mine || a.mode === 'aggressive') {
      // officers' misses are only dangerous when aggressive; suspects' always are
      const dx = b.x - a.x,
        dy = b.y - a.y,
        len = hyp(dx, dy) || 1;
      // How far someone is from the line of fire. An officer's miss strays further when hostages are about.
      const wideOf = (e: Person) => Math.abs((e.x - a.x) * dy - (e.y - a.y) * dx) / len,
        loose = (e: Person) => mine && civ(e);
      const risk = people()
        .filter(
          (e) =>
            e !== a &&
            e !== b &&
            e.hp > 0 &&
            e.f === b.f &&
            (e.x - a.x) * dx + (e.y - a.y) * dy > len * 1.5 &&
            wideOf(e) < (loose(e) ? R.stray.wideHostage : R.stray.wide) &&
            dist(a, e) < d + 6 &&
            clearLine(S, a, e),
        )
        .sort((e, q) => wideOf(e) - wideOf(q))[0];
      if (risk && roll(S, a.id, 'stray') < (loose(risk) ? R.stray.chanceHostage : R.stray.chance)) {
        say('stray', risk, 'Stray shot from ' + name(a) + ' hits ' + name(risk));
        if (sus(risk)) risk.lastBad = !danger(risk);
        hits.push([risk, w.dmg(dist(a, risk)), a]);
      }
    }
    if (!mine && off(b) && b.hp > 0 && !b.stun && !b.track) face(b, a);
    noise(a, R.noise.shot, 'gunfire');
  }
  return { noise, silence, release, bolt, draw, openDoor, flashAt, hurt, shaken, shoot };
}

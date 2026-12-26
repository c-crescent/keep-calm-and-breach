import { hyp } from '../tables.ts';
import { believed, civOut, danger, handsUp, out, shielding } from '../people.ts';
import { pick, roll } from '../random.ts';
import { ARMOUR, GEAR, HEARING, HIT, WEAPON } from '../numbers.ts';
import type { Civilian, Cloud, DoorState, GameEvent, Hit, Officer, Person, Suspect, Tile } from '../types.ts';
import type { World } from '../world.ts';
import type { Events, Turn } from './turn.ts';

export function createEvents(w: World, ctx: Turn): Events {
  const { CHOKE, DOORS, I, M, TILES, at, clearLine, dist, field, near, reaches, sees, squadSees, tilesTo, zone } = w;
  const { R, S, civ, face, log, name, off, people, say, sus, preview } = ctx;
  const masked = (e: Person) => !!(e as { mask?: number }).mask;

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
      .filter(
        (s) => !out(s) && !s.stun && !s.leader && ['calm', 'wary'].includes(s.mode) && F.D[I(s)] / 5 < HEARING.knock,
      )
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
  function openDoor(D: DoorState, by: Person, how: 'open' | 'kick' | 'ram' | 'breach' | 'charge' | 'force') {
    if (D.open) return;
    const boom = D.trapped && how !== 'charge' && !(how === 'open' && D.knowTrap) && off(by);
    if (D.sensor) {
      if (!off(by)) {
        say('sensor', D, 'Sensor: someone opened a door, ' + DOORS[D.id].name.toLowerCase());
        D.seen = true;
      } else if (how === 'open') by.sensor++; // taken off again on the way in
    } else if (!off(by) && !squadSees(S, D)) D.thought = believed(D);
    delete D.sensor;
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
      how === 'charge'
        ? 'The charge blows the door in'
        : how === 'kick'
          ? 'Door kicked in'
          : how === 'ram'
            ? 'Door rammed in'
            : how === 'breach'
              ? 'Lock shot out'
              : 'Door opens',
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
  function daze(s: Suspect, ticks: number) {
    s.stun = Math.max(s.stun, ticks);
    s.aim = 0;
    s.flashed = 1;
    if (!handsUp(s) && s.mode !== 'cuffed') s.mode = 'wary';
    s.timer = 0;
    s.goal = null;
  }
  const inCloud = (g: Cloud, p: Tile) => g.f === p.f && dist(g, p) <= GEAR.gas.radius && reaches(S, g, p);
  const inGas = (p: Tile) => !!S.gas?.some((g) => inCloud(g, p));
  function gasAt(p: Tile, theirs?: 1) {
    (S.gas ||= []).push({ ...at(p), left: GEAR.gas.lasts, ...(theirs ? { theirs } : {}) });
    say('gas', p, 'Tear gas');
    noise(p, GEAR.gas.noise, 'something hissing');
  }
  function smokeAt(p: Tile) {
    (S.smoke ||= []).push({ ...at(p), left: GEAR.smoke.lasts });
    say('smoke', p, 'Smoke');
    noise(p, GEAR.smoke.noise, 'something hissing');
  }
  function clears() {
    for (const c of S.smoke!) c.left--;
    S.smoke = S.smoke!.filter((c) => c.left > 0);
    if (!S.smoke.length) delete S.smoke;
  }
  /** An officer without a mask coughs and stands still for a moment, every few seconds. */
  function choke(o: Officer) {
    if (o.hp <= 0 || masked(o) || !S.gas?.some((g) => g.theirs && inCloud(g, o))) {
      delete o.fumes;
      return;
    }
    o.fumes = (o.fumes || 0) + 1;
    if (o.fumes % 30 !== GEAR.gas.bite) return;
    o.stun = Math.max(o.stun, GEAR.gas.choke);
    say('cough', o, name(o) + ' is choking on the gas');
  }
  function fumes() {
    for (const g of S.gas!) g.left--;
    S.gas = S.gas!.filter((g) => g.left > 0);
    if (!S.gas.length) delete S.gas;
    if (preview) return;
    S.officers.forEach(choke);
    for (const e of [...S.suspects, ...S.civs]) {
      if (out(e) || masked(e) || !inGas(e)) {
        delete e.fumes;
        continue;
      }
      e.fumes = (e.fumes || 0) + 1;
      if (sus(e)) {
        e.gassed = S.turn;
        if (e.fumes % 10 === 0) e.morale -= GEAR.gas.morale;
      }
      if (e.fumes % 30 === GEAR.gas.bite && !squadSees(S, e)) {
        S.heard.push(at(e));
        say('cough', at(e), 'Coughing');
      }
      if (e.fumes !== GEAR.gas.bite || e.stun) continue;
      if (civ(e)) {
        if (!civOut(e) && !e.goal && roll(S, e.id, 'gas') < GEAR.gas.panic) bolt(e);
      } else if (['calm', 'wary'].includes(e.mode) && roll(S, e.id, 'gas') < GEAR.gas.leave) flee(e);
    }
  }
  /** Out of the gas by the nearest way there is, where they wait for a while. */
  function flee(s: Suspect) {
    const F = field(S, s, 's'),
      way = TILES.filter(
        (t) => F.D[I(t)] < 150 && !CHOKE[I(t)] && zone(t) !== zone(s) && zone(t) !== 'Outside' && !inGas(t),
      ).sort((a, b) => F.D[I(a)] - F.D[I(b)])[0];
    if (!way) return;
    s.mode = 'wary';
    s.ambush = s.ajar = null;
    s.mute = 0;
    s.goal = way;
    s.drawn = S.turn + 1;
    say('move', s, name(s) + ' is driven out by the gas', squadSees(S, s));
  }
  /** A thrown camera comes to rest. */
  function camAt(p: Tile) {
    (S.cams ||= []).push(at(p));
    say('camdown', p, 'The camera is sending a picture');
    // Whoever sees it come down may break it before the noise of it puts them on guard
    spotCams([at(p)]);
    noise(p, GEAR.throwcam.land, 'something land');
  }
  /** Someone calm who sees a thrown camera close by may break it. The team loses the picture. */
  function spotCams(list = S.cams || []) {
    if (preview) return;
    const { near: close, notice } = GEAR.throwcam;
    for (const c of list.slice())
      for (const s of S.suspects) {
        if (out(s) || s.stun || s.mode !== 'calm' || s.f !== c.f || dist(s, c) > close || !sees(S, s, c)) continue;
        if (roll(S, s.id, 'throwcam') >= notice) continue;
        S.cams = S.cams!.filter((q) => q.f !== c.f || q.x !== c.x || q.y !== c.y);
        if (!S.cams.length) delete S.cams;
        s.mode = 'wary';
        s.from = at(c);
        s.think = 6;
        say('cambroken', c, 'A camera goes dark: somebody broke it');
        break;
      }
  }
  function flashAt(p: Tile, radius: number, len: number, offLen: number, label: string, g?: string) {
    if (g) S.bangs[g] = 1;
    say('flash', p, label);
    noise(p, R.noise.flash, 'a flashbang');
    if (preview) return;
    for (const e of people()) {
      if (e.hp <= 0 || e.f !== p.f || dist(e, p) > radius || !reaches(S, p, e)) continue;
      const n = off(e) ? offLen : len;
      if (!n) continue;
      e.stun = Math.max(e.stun, n);
      e.aim = 0;
      e.track = 0;
      if (sus(e)) daze(e, n);
      else if (off(e)) say('stun', e, name(e) + ' is caught by the flash');
      else e.goal = null;
    }
  }
  function hurt(e: Person, n: number, by?: Person) {
    if (e.hp <= 0 || M.DRILL) return;
    if (by && off(by) && WEAPON[by.weapon].soft) {
      const powder = by.weapon === 'pepperball',
        time = powder ? GEAR.pepperball.stun : e.armour === 'none' ? GEAR.beanbag.stun : GEAR.beanbag.armoured;
      say(
        'bean',
        e,
        name(e) + (powder ? ' is blinded by pepper powder' : ' is knocked over by a beanbag'),
        off(e) || squadSees(S, e),
      );
      if (sus(e)) {
        e.morale -= powder ? GEAR.pepperball.morale : GEAR.beanbag.morale;
        if (powder) e.gassed = S.turn;
        e.held = null;
        daze(e, time);
      } else e.stun = Math.max(e.stun, time);
      return;
    }
    const ammo = by && off(by) ? by.ammo : undefined;
    // Armour is the hits it adds. A piercing round takes them away before it does its own harm
    if (ammo === 'pierce') e.hp = Math.min(e.hp, ARMOUR.none.hits);
    if (ammo === 'hollow') {
      if (e.armour === 'none') n += GEAR.hollow.more;
      else if (roll(S, by!.id, 'hollow') < GEAR.hollow.stopped) {
        say('vest', e, 'Armour stops the round on ' + name(e), off(e) || squadSees(S, e));
        n = 0;
      }
    }
    if (!n) {
      // It still knocks the wind out of them
      if (sus(e) && danger(e)) {
        face(e, by!);
        e.mode = 'contact';
        e.timer = 3;
        e.held = null;
      }
      return;
    }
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
        if (by && off(by) && by.downed !== undefined) {
          by.downed++;
          if (e.lastBad) by.wrongly = (by.wrongly || 0) + 1;
        }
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
      if (off(e)) {
        e.cam = null;
        delete e.peek;
      } else e.goal = null;
    }
  }
  const shaken = (who: Person) => {
    for (const s of S.suspects) if (s !== who && !out(s) && s.f === who.f && dist(s, who) < 12) s.morale -= 15;
  };

  /** The officer whose shield stops a shot from a at b. It covers its holder and whoever stands behind, not the sides. */
  function behindShield(a: Officer | Suspect, b: Person): Officer | undefined {
    if (off(a) || a.weapon === 'rifle') return undefined;
    const line = tilesTo(a, b);
    return S.officers.find((o) => {
      if (
        !shielding(o, o.shield) ||
        o.f !== a.f ||
        (o !== b && !line.some((p) => p.x === o.x && p.y === o.y && p.f === o.f))
      )
        return false;
      const dx = a.x - o.x,
        dy = a.y - o.y;
      // Up to 45 degrees to either side of where they face
      return o.fx * dx + o.fy * dy >= Math.SQRT1_2 * hyp(o.fx, o.fy) * hyp(dx, dy) - 1e-9;
    });
  }
  /** A piercing round does not stop in the one it hits. Whoever stands close behind, in line, may be hit as well. */
  function through(a: Officer, b: Person, hits: Hit[]) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = hyp(dx, dy) || 1,
      along = (e: Person) => ((e.x - a.x) * dx + (e.y - a.y) * dy) / len - len,
      next = people()
        .filter(
          (e) =>
            e !== a &&
            e !== b &&
            e.hp > 0 &&
            e.f === b.f &&
            along(e) > 0 &&
            along(e) <= GEAR.pierce.deep &&
            Math.abs((e.x - a.x) * dy - (e.y - a.y) * dx) / len < GEAR.pierce.wide &&
            reaches(S, a, e),
        )
        .sort((e, q) => along(e) - along(q))[0];
    if (!next || roll(S, a.id, 'through') >= GEAR.pierce.chance) return;
    say('stray', next, `The round goes through ${name(b)} and hits ${name(next)}`);
    if (sus(next)) next.lastBad = !danger(next);
    hits.push([next, 1, a]);
  }
  function shoot(a: Officer | Suspect, b: Person, hits: Hit[]) {
    if (!clearLine(S, a, b)) return;
    const w = WEAPON[a.weapon],
      d = dist(a, b);
    let p = w.acc - w.fall * d - (off(a) ? 0 : 6);
    if (inGas(a) && !masked(a)) p -= GEAR.gas.aim;
    if (a.mv) p -= 18;
    if (b.mv) p -= 10;
    let cover = 0;
    for (const c of tilesTo(a, b))
      if (near(c, b)) {
        const k = M.cell(c.f, c.x, c.y);
        if (k === 's') cover = Math.max(cover, R.softCover);
        if (k === 'c') cover = Math.max(cover, R.hardCover);
      }
    p = Math.max(HIT.least, Math.min(HIT.most, p - cover));
    const mine = off(a),
      lucky = roll(S, a.id, 'shot') < p,
      wall = lucky ? behindShield(a, b) : undefined,
      hit = lucky && !wall,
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
      (hit ? '' : wall ? ' and hits the shield' : ' and misses') +
      (cover ? ' (cover)' : '');
    ctx.ev.push(shot);
    log.push(shot);
    if (hit) {
      hits.push([b, w.dmg(d), a]);
      if (mine && a.ammo === 'pierce') through(a, b, hits);
    } else if (wall) say('block', wall, 'The shield stops a shot');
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
            reaches(S, a, e),
        )
        .sort((e, q) => wideOf(e) - wideOf(q))[0];
      if (
        risk &&
        roll(S, a.id, 'stray') < (loose(risk) ? R.stray.chanceHostage : R.stray.chance) &&
        !behindShield(a, risk)
      ) {
        say('stray', risk, 'Stray shot from ' + name(a) + ' hits ' + name(risk));
        if (sus(risk)) risk.lastBad = !danger(risk);
        hits.push([risk, w.dmg(dist(a, risk)), a]);
      }
    }
    if (!mine && off(b) && b.hp > 0 && !b.stun && !b.track) face(b, a);
    noise(a, WEAPON[a.weapon].noise ?? R.noise.shot, 'gunfire');
  }
  return {
    noise,
    silence,
    release,
    bolt,
    draw,
    openDoor,
    flashAt,
    gasAt,
    camAt,
    spotCams,
    smokeAt,
    clears,
    fumes,
    daze,
    hurt,
    shaken,
    shoot,
  };
}

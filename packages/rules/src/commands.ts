import { GEAR } from './numbers.ts';
import { believed, hasKit } from './people.ts';
import { hyp } from './tables.ts';
import type {
  Command,
  CommandKind,
  DoorState,
  DoorWork,
  Officer,
  Orders,
  Pair,
  Say,
  State,
  Step,
  Tile,
} from './types.ts';
import type { World } from './world.ts';

// ---- Commands: { k, d, to, id, zone, quiet, mark, g }. Both elements act as one when g matches.
export const COMMANDS: Record<CommandKind, string> = {
  stack: 'Stack up',
  open: 'Open and clear',
  disarm: 'Disarm',
  bang: 'Open, bang and clear',
  kick: 'Kick and clear',
  ram: 'Ram and clear',
  breach: 'Shoot the lock and clear',
  blow: 'Blow the door and clear',
  camera: 'Check under the door',
  listen: 'Listen at the door',
  draw: 'Knock and wait in ambush',
  wedge: 'Wedge shut',
  sensor: 'Put a sensor on it',
  clear: 'Move in and clear',
  bangin: 'Bang and clear',
  gasin: 'Open, gas and hold',
  sweep: 'Clear this room',
  move: 'Move here',
  look: 'Cover this spot',
  flash: 'Flashbang here',
  gas: 'Tear gas here',
  throwcam: 'Throw a camera here',
  smoke: 'Smoke here',
  cut: 'Cut the music',
  release: 'Release the steel doors',
  pepper: 'Pepper spray and arrest',
  taser: 'Taser and arrest',
  aid: 'First aid',
  mic: 'Listen through the wall',
  mirror: 'Look here with the mirror',
  arrest: 'Challenge and arrest',
  check: 'Check the body',
  secure: 'Secure',
  bag: 'Bag the evidence',
  defuse: 'Make the bomb safe',
  stick: 'Drop a light stick',
  follow: 'Follow',
  hold: 'Hold here',
};
/** Commands that end with the pair inside the room. */
export const ENTRY: CommandKind[] = ['open', 'bang', 'kick', 'ram', 'breach', 'blow', 'clear', 'bangin'];
/** What the player's own officer can be told to do as a pair would. The rest they do step by step. */
export const OWN: CommandKind[] = [...ENTRY, 'sweep'];
const AROUND = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => [x, y])).filter(([x, y]) => x || y);
export type Commands = ReturnType<typeof createCommands>;
export function createCommands(w: World) {
  const {
    CHOKE,
    DOORS,
    I,
    M,
    SIDES,
    TILES,
    ZT,
    at,
    clearLine,
    dist,
    doorAt,
    far,
    field,
    lineIf,
    near,
    same,
    sideOf,
    zone,
  } = w;

  const doing = (c: Command, room: string | null): string =>
    (
      ({
        stack: 'Stacking up',
        follow: 'Following you',
        hold: 'Holding position',
        camera: 'Checking under the door',
        listen: 'Listening at the door',
        draw: 'Waiting in ambush',
        disarm: 'Disarming the trap',
        wedge: 'Wedging the door',
        sensor: 'Putting a sensor on the door',
        gasin: 'Opening the door for tear gas',
        move: 'Moving',
        look: 'Covering',
        flash: 'Throwing a flashbang',
        gas: 'Throwing tear gas',
        throwcam: 'Throwing a camera',
        smoke: 'Throwing smoke',
        pepper: 'Closing in with pepper spray',
        taser: 'Closing in with the taser',
        aid: 'Giving first aid',
        mic: 'Listening through the wall',
        mirror: 'Looking round with the mirror',
        cut: 'Cutting the music',
        release: 'Releasing the steel doors',
        arrest: 'Making an arrest',
        check: 'Checking a suspect',
        secure: 'Securing a hostage',
        bag: 'Bagging the evidence',
        defuse: 'Making the bomb safe',
      }) as Partial<Record<CommandKind, string>>
    )[c.k] || (room ? 'Clearing the ' + room[0].toLowerCase() + room.slice(1) : COMMANDS[c.k]);
  // Why a group cannot do something, or null
  function cannot(S: State, men: Officer[], k: CommandKind | DoorWork, d?: number): string | null {
    if (!men.length) return 'Nobody left to do it';
    const D: DoorState | undefined = S.doors[d!];
    if (['bang', 'bangin', 'flash'].includes(k) && !men.some((o) => o.flash)) return 'No flashbangs left';
    if (k === 'blow' && !men.some((o) => o.charge) && !(D && D.charge)) return 'No breaching charge';
    if (k === 'defuse' && !men.some(hasKit)) return 'No bomb disposal kit';
    if (k === 'cut' && S.music !== 'on') return 'The music is off';
    if (k === 'release' && S.steel !== 'locked') return 'Already released';
    const steel = D && !D.open && refusal(D, k);
    if (steel) return steel;
    if ((k === 'listen' || k === 'mic') && S.music === 'on') return 'The music is too loud';
    if (k === 'camera' && !men.some((o) => o.camera)) return 'No camera';
    if ((k === 'gas' || k === 'gasin') && !men.some((o) => o.gas)) return 'No tear gas left';
    if (k === 'throwcam' && !men.some((o) => o.throwcam)) return 'No camera left to throw';
    if (k === 'smoke' && !men.some((o) => o.smoke)) return 'No smoke grenade left';
    if (k === 'ram' && !men.some((o) => o.ram)) return 'No ram';
    if (k === 'breach' && !men.some((o) => o.weapon === 'breachgun')) return 'No breaching shotgun';
    if (k === 'breach' && D && !D.open && believed(D).wedged) return 'The wedge would hold it';
    if (k === 'pepper' && !men.some((o) => o.pepper)) return 'No pepper spray left';
    if (k === 'aid' && !men.some((o) => o.firstaid)) return 'No first aid kit left';
    if (k === 'mic' && !men.some((o) => o.wallmic)) return 'No wall microphone';
    if (k === 'mirror' && !men.some((o) => o.mirror)) return 'No corner mirror';
    if (k === 'taser' && !men.some((o) => o.taser)) return 'No taser cartridges left';
    if (k === 'sensor' && D && (D.sensor || D.arch || D.seen))
      return D.sensor ? 'Already has a sensor' : 'It only works on a shut door';
    if (k === 'sensor' && !men.some((o) => o.sensor)) return 'No sensors left';
    if (k === 'wedge' && !men.some((o) => o.wedge)) return 'No wedges left';
    if (k === 'wedge' && D && (D.wedged || D.arch)) return D.arch ? 'There is no door to wedge' : 'Already wedged';
    if (k === 'disarm' && D && !believed(D).trapped) return 'No trap found';
    return null;
  }
  /** What a shut steel door does not allow, whatever the team carries, or null. */
  const refusal = (d: Tile & { id: number }, k: string): string | null =>
    DOORS[d.id].kind !== 'steel'
      ? null
      : k === 'kick' || k === 'ram' || k === 'breach'
        ? "Steel won't give"
        : k === 'listen'
          ? 'Steel lets no sound out'
          : k === 'camera'
            ? 'No gap under steel'
            : null;
  /** Whether there is a wall right beside this spot to put a microphone on. */
  const byWall = (p: Tile) =>
    [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ].some(([x, y]) => M.cell(p.f, p.x + x, p.y + y) === '#');
  /** Whether someone here can hold a mirror out over that tile: a step away, or in an open doorway they stand beside. */
  const armsReach = (S: State, from: Tile, eye: Tile) => {
    const d = doorAt[I(eye)];
    return (
      near(from, eye) &&
      !same(from, eye) &&
      !M.solid(eye.f, eye.x, eye.y) &&
      (d >= 0 ? S.doors[d].open : M.steps(from).some(([t]) => same(t, eye)))
    );
  };
  /** The nearest place to look at this tile with a mirror from, out of sight of it, and where to hold the mirror. */
  function corner(S: State, from: Tile, to: Tile, free: (t: Tile) => boolean = () => true) {
    const F = field(S, from, 'o');
    let best: { cost: number; at: Tile; eye: Tile } | null = null;
    for (const t of TILES) {
      // Not in a doorway, and rather beside a door than in front of it
      const walk = F.D[I(t)] / 5 + (CHOKE[I(t)] ? 0.5 : 0);
      if (t.f !== to.f || CHOKE[I(t)] === 2 || F.D[I(t)] >= 1e9 || (best && walk >= best.cost)) continue;
      if (clearLine(S, t, to) || !free(t)) continue;
      for (const [x, y] of AROUND) {
        const eye = { f: t.f, x: t.x + x, y: t.y + y },
          cost = walk + dist(eye, to) / 2 + (x && y ? 0.4 : 0);
        if (best && cost >= best.cost) continue;
        if (dist(eye, to) <= GEAR.mirror.reach && !same(eye, to) && armsReach(S, t, eye) && clearLine(S, eye, to))
          best = { cost, at: t, eye };
      }
    }
    return best;
  }
  /** Where to stand to work the decks or the panel that releases the doors, nearest first. */
  const decks = (S: State, from: Tile, what: Tile | null = M.MUSIC || M.RELEASE) => {
    const F = field(S, from, 'o');
    return TILES.filter((t) => what && near(t, what)).sort((a, b) => F.D[I(a)] - F.D[I(b)]);
  };
  /** The nearest place to work on something from, which may stand on furniture. */
  const beside = (S: State, from: Tile, what: Tile, free: (t: Tile) => boolean = () => true): Tile | undefined => {
    const F = field(S, from, 'o');
    return TILES.filter((t) => near(t, what) && clearLine(S, t, what) && F.D[I(t)] < 1e9 && free(t)).sort(
      (a, b) => F.D[I(a)] - F.D[I(b)],
    )[0];
  };
  // Where a door's group stands: beside it, not in front of it. lat = offset along the wall, dep = distance from it.
  function frame(d: number, i: number) {
    const D = DOORS[d],
      a = SIDES[d][i],
      v = a.x === D.x;
    return {
      a,
      lat: (p: Tile) => (v ? p.x - D.x : p.y - D.y),
      dep: (p: Tile) => (v ? (p.y - D.y) * (a.y - D.y) : (p.x - D.x) * (a.x - D.x)),
    };
  }
  function posts(S: State, d: number, i: number, wing = 0) {
    const { a, lat, dep } = frame(d, i),
      z = zone(a)!,
      F = field(S, a, 'o');
    return ZT[z]
      .filter((p) => p.f === a.f && !same(p, a) && dep(p) > 0 && F.D[I(p)] <= 26 && dist(p, a) < 4.3)
      .map((p): [number, Tile] => {
        const l = lat(p);
        return [
          hyp(l, dep(p) - 1) +
            (l === 0 ? 3 : 0) +
            (wing && l * wing < 0 ? 1.2 : 0) +
            (CHOKE[I(p)] ? 1.4 : 0) +
            (F.D[I(p)] / 5 > dist(p, a) + 2 ? 3 : 0),
          p,
        ];
      })
      .sort((x, y) => x[0] - y[0])
      .map((x) => x[1]);
  }
  // Where each officer goes on entering, and the corner to check on the way in
  function beats(S: State, d: number, i: number, n: number) {
    const { a, lat, dep } = frame(d, i),
      z = zone(a)!,
      F = field(S, a, 'o'),
      taken = new Set<number>(),
      out: { spot: Tile | null; corner: Tile }[] = [];
    const free = ZT[z].filter((p) => p.f === a.f && dep(p) > 0 && CHOKE[I(p)] < 1 && F.D[I(p)] <= 30),
      all = ZT[z].filter((p) => p.f === a.f);
    for (let q = 0; q < n; q++) {
      const s = q % 2 ? 1 : -1,
        wl = q < 2 ? 2 : 1,
        wd = q < 2 ? 1.6 : 3.4;
      let best: [number, Tile] | null = null;
      for (const p of free) {
        if (taken.has(I(p))) continue;
        const c = hyp(lat(p) - s * wl, dep(p) - wd) + (lat(p) * s < 0 ? 1.5 : 0);
        if (!best || c < best[0]) best = [c, p];
      }
      if (best) taken.add(I(best[1]));
      const corner =
        all.filter((p) => lat(p) * s > 0).sort((x, y) => dep(x) - dep(y) || Math.abs(lat(y)) - Math.abs(lat(x)))[0] ||
        all[0];
      out.push({ spot: best && best[1], corner });
    }
    return out;
  }

  const watching = (o: Officer, d?: number) =>
    !!o.cam && (d === undefined || o.cam[0] === d) && near(o, DOORS[o.cam[0]]);
  /** Gives these officers the steps of one order. used: places that are taken. task: hears what they are doing. */
  function assign(S: State, c: Command, men: Officer[], used: Set<number>, task: (text: string) => void) {
    const me = S.officers.find((o) => o.id === S.player)!;
    const g = 'g' + ++S.cmdN,
      q = !!c.quiet,
      set = (o: Officer, plan: Step[]) => {
        o.plan = plan;
        o.look = null;
        o.path = null;
        o.cam = null;
        delete o.peek;
        o.g = g;
      };
    const by = (p: Tile) => men.slice().sort((a, b) => far(S, a, p) - far(S, b, p) || a.n - b.n),
      take = (list: Tile[]) => {
        const t = list.find((p) => !used.has(I(p)));
        if (t) used.add(I(t));
        return t;
      };
    const d = c.d!,
      D = S.doors[d],
      to = c.to!,
      name = (z: string | null) => task(doing(c, z));
    name(null);
    if (c.k === 'follow') {
      men.forEach((o) => set(o, [{ k: 'follow' }]));
      return;
    }
    if (c.k === 'hold') {
      men.forEach((o) => (watching(o) || o.peek ? (o.plan = []) : set(o, [{ k: 'guard' }])));
      return;
    }
    if (c.k === 'look') {
      men.forEach((o) => set(o, [{ k: 'face', to }]));
      return;
    }
    if (c.k === 'move') {
      const F = field(S, to, 'o'),
        z = zone(to),
        spots = TILES.filter((t) => F.D[I(t)] < 22 && (same(t, to) || (zone(t) === z && !CHOKE[I(t)]))).sort(
          (a, b) => F.D[I(a)] - F.D[I(b)],
        );
      by(to).forEach((o) => set(o, [{ k: 'move', to: take(spots) || to, quiet: q }, { k: 'guard' }]));
      return;
    }
    if (c.k === 'flash' || c.k === 'gas' || c.k === 'smoke' || c.k === 'throwcam') {
      const k = c.k,
        o = by(to).find((o) => o[k])!;
      set(o, [{ k, to: to, g }, ...o.plan.filter((s) => s.k !== k)]);
      return;
    }
    if (c.k === 'cut' || c.k === 'release') {
      const o = by(decks(S, men[0])[0])[0],
        z = zone(decks(S, o)[0]),
        posts = decks(S, o).concat(ZT[z!].filter((t) => dist(t, (M.MUSIC || M.RELEASE)!) < 5 && !CHOKE[I(t)]));
      set(o, [{ k: 'move', to: take(posts)!, quiet: q, must: 1 }, { k: c.k }, { k: 'guard' }]);
      for (const p of men) if (p !== o) set(p, [{ k: 'move', to: take(posts) || posts[0], quiet: q }, { k: 'guard' }]);
      return;
    }
    if (c.k === 'pepper' || c.k === 'taser') {
      const id = c.id!,
        k = c.k,
        l = by(S.known[id] || me),
        o = l.find((o) => o[k])!;
      for (const p of l)
        if (p === o) set(p, [{ k, id, quiet: q }, { k: 'arrest', id, quiet: q }, { k: 'guard' }]);
        else if (p === l.find((p) => p !== o)) set(p, [{ k: 'cover', id, quiet: q }, { k: 'guard' }]);
      return;
    }
    if (c.k === 'aid') {
      const id = c.id!,
        patient = S.officers.find((o) => o.id === id)!,
        o = by(patient).find((o) => o.firstaid)!;
      for (const p of men) set(p, [...(p === o ? [{ k: 'aid', id, quiet: q } as const] : []), { k: 'guard' }]);
      return;
    }
    if (c.k === 'mic') {
      const F = field(S, to, 'o'),
        spots = TILES.filter((t) => F.D[I(t)] < 22 && zone(t) === zone(to) && (same(t, to) || CHOKE[I(t)] < 2)).sort(
          (a, b) => F.D[I(a)] - F.D[I(b)],
        ),
        o = by(to).find((o) => o.wallmic)!;
      for (const p of [o, ...men.filter((p) => p !== o)])
        set(p, [
          { k: 'move', to: take(p === o ? spots.filter(byWall) : spots) || to, quiet: q, must: p === o ? 1 : 0 },
          ...(p === o ? [{ k: 'mic' } as const] : []),
          { k: 'guard' },
        ]);
      return;
    }
    if (c.k === 'mirror') {
      const o = by(to).find((o) => o.mirror)!,
        spot = corner(S, o, to, (t) => !used.has(I(t)));
      if (!spot) return task('No corner to look round');
      used.add(I(spot.at));
      const F = field(S, spot.at, 'o'),
        // The others wait behind them, where whoever is round the corner can't see them either
        spots = TILES.filter((t) => F.D[I(t)] < 22 && !CHOKE[I(t)] && !clearLine(S, t, to)).sort(
          (a, b) => F.D[I(a)] - F.D[I(b)],
        );
      set(o, [
        { k: 'move', to: spot.at, quiet: q, must: 1 },
        { k: 'mirror', eye: spot.eye, to },
      ]);
      for (const p of men)
        if (p !== o)
          set(p, [
            { k: 'move', to: take(spots) || at(p), quiet: q },
            { k: 'face', to: spot.eye },
          ]);
      return;
    }
    if (c.k === 'arrest' || c.k === 'check' || c.k === 'secure') {
      const id = c.id!,
        l = by(S.known[id] || me);
      set(l[0], [{ k: c.k, id, quiet: q }, { k: 'guard' }]);
      if (l[1]) set(l[1], [...(c.k === 'arrest' ? [{ k: 'cover', id, quiet: q } as const] : []), { k: 'guard' }]);
      return;
    }
    if (c.k === 'bag' || c.k === 'defuse') {
      const k = c.k,
        id = c.id!,
        at = S.goals?.find((g) => g.id === id)?.at || me,
        l = men.filter((o) => k === 'bag' || hasKit(o)).sort((a, b) => dist(a, at) - dist(b, at) || a.n - b.n);
      for (const o of men) set(o, [...(o === l[0] ? [{ k, id, quiet: q } as const] : []), { k: 'guard' }]);
      return;
    }
    if (c.k === 'sweep') {
      name(c.zone!);
      S.sweeps[g] = { zone: c.zone!, seen: {} };
      men.forEach((o) => set(o, [{ k: 'sweep', g, quiet: q }]));
      return;
    }
    // Everything else happens at a door
    for (const o of S.officers) if (o.hp > 0 && !men.includes(o) && watching(o)) used.add(I(o));
    if (['camera', 'listen', 'stack'].includes(c.k) && !D.open && scout(S, c, men, D, set, used, watching, by, g, q))
      return;
    const side = sideOf(S, by(D)[0], d),
      front = SIDES[d][side],
      back = SIDES[d][1 - side],
      target = zone(back)!,
      post: Record<string, Tile> = {};
    const L: Record<string, Tile[]> = {
      lead: posts(S, d, side),
      blue: posts(S, d, side, -1),
      green: posts(S, d, side, 1),
    };
    const go = (o: Officer): Step => ({ k: 'move', to: post[o.id], quiet: q, must: o === w ? 1 : 0 }),
      beside = (o: Officer) => near(post[o.id], D);
    const need =
        c.k === 'camera' || c.k === 'wedge' || c.k === 'sensor' || c.k === 'ram' || c.k === 'breach'
          ? c.k
          : c.k === 'blow' && !D.charge
            ? 'charge'
            : null,
      line = by(front),
      fit = line.filter((o) => !need || (need === 'breach' ? o.weapon === 'breachgun' : o[need])),
      w = fit.find((o) => !o.shield) || fit[0]; // whoever works the door gets the first place beside it
    for (const o of [w, ...line.filter((o) => o !== w)])
      post[o.id] =
        (o === w && take(L[o.el].concat(L[o.el === 'blue' ? 'green' : 'blue']).filter((p) => near(p, D)))) ||
        take(L[o.el]) ||
        take(L.blue.concat(front)) ||
        front;
    const wGo: Step[] = beside(w) ? [go(w)] : [go(w), { k: 'move', to: front, quiet: q, must: 1 }],
      face: Step = { k: 'face', to: at(D) };
    if (
      c.k === 'stack' ||
      c.k === 'camera' ||
      c.k === 'listen' ||
      c.k === 'wedge' ||
      c.k === 'sensor' ||
      c.k === 'disarm'
    ) {
      men.forEach((o) => set(o, [go(o), face]));
      if (c.k !== 'stack') set(w, [...wGo, { k: c.k, d }, ...(c.k === 'camera' ? [] : [face])]);
      return;
    }
    const code: Step = { k: 'hold', code: g },
      mark: Step[] = c.mark ? [{ k: 'hold', code: 'M', base: S.marks, d }] : [];
    if (c.k === 'draw') {
      men.forEach((o) => set(o, [go(o), code, ...(o === w ? [{ k: 'knock', d } as const] : []), face]));
      return;
    }
    if (c.k !== 'gasin') {
      name(target);
      S.sweeps[g] = { zone: target, seen: {} };
    }
    const throws = c.k === 'gasin' ? ('gas' as const) : c.k === 'bang' || c.k === 'bangin' ? ('flash' as const) : null,
      work: DoorWork = c.k === 'kick' || c.k === 'ram' || c.k === 'breach' ? c.k : c.k === 'blow' ? 'charge' : 'open',
      open: Step[] = D.open ? [] : [{ k: work, d }];
    let thrower: Officer | null | undefined = null,
      aim: [number, Tile] | null = null,
      step = false;
    if (throws) {
      thrower =
        men
          .filter((o) => o !== w)
          .concat(w)
          .find((o) => o[throws] && near(post[o.id], D)) || men.find((o) => o[throws]);
      const known = [...S.suspects]
          .map((s) => S.known[s.id])
          .filter((k) => k && !['down', 'cuffed'].includes(k.look) && zone(k) === target),
        tiles = ZT[target].filter((t) => t.f === D.f),
        mid = (list: Tile[]) => ({
          x: list.reduce((a, k) => a + k.x, 0) / list.length,
          y: list.reduce((a, k) => a + k.y, 0) / list.length,
        }),
        goal = mid(known.length ? known : tiles);
      for (const from of [post[thrower!.id], front]) {
        for (const t of tiles)
          if (lineIf(from, t, [d]) && dist(t, D) >= 2.2 && dist(t, from) <= S.rules.throwMax) {
            const e = hyp(t.x - goal.x, t.y - goal.y);
            if (!aim || e < aim[0]) aim = [e, t];
          }
        if (aim) {
          step = from === front;
          break;
        }
      }
      if (!aim) thrower = null;
    }
    if (c.k === 'gasin') {
      // Nobody goes in: the gas is there to bring them out
      for (const o of men)
        set(o, [
          ...(o === w ? wGo : [go(o)]),
          code,
          ...(o === w ? open : []),
          ...(o === thrower
            ? ([
                { k: 'until', d, n: 1 },
                ...(step ? [{ k: 'move', to: front } as const] : []),
                { k: 'gas', to: aim![1], g },
                go(o),
              ] as Step[])
            : o === w && step
              ? [go(o)]
              : []),
          face,
        ]);
      return;
    }
    // Whoever has the shield goes in first
    const first = (o: Officer) => (o.shield ? -1 : o === w ? 1 : o === thrower ? 2 : 0),
      order = men.slice().sort((a, b) => first(a) - first(b) || b.n - a.n),
      B = beats(S, d, 1 - side, order.length);
    order.forEach((o, i) => {
      const p: Step[] = o === w ? [...wGo] : [go(o)];
      p.push(code);
      if (c.k === 'blow' && o === w && !D.open)
        p.push(...(D.charge ? [] : open), { k: 'move', to: post[w.id] }, ...mark, { k: 'blow', d });
      else p.push(...mark, ...(o === w ? open : []));
      if (o === thrower) {
        p.push({ k: 'until', d: d, n: 1 });
        if (step) p.push({ k: 'move', to: front });
        p.push({ k: 'flash', to: aim![1], g });
        if (step) p.push(go(o));
      }
      p.push(thrower ? { k: 'until', bang: g, n: 1 + i * 6 } : { k: 'until', d: d, n: 1 + i * 6 });
      if (B[i].spot)
        p.push(
          { k: 'move', to: back },
          { k: 'face', to: B[i].corner },
          { k: 'move', to: B[i].spot!, careful: 1 },
          { k: 'ahead' },
        );
      p.push({ k: 'sweep', g });
      set(o, p);
    });
  }

  function compile(S: State, orders: Orders, say: Say) {
    const cmd = orders.cmd,
      me = S.officers.find((o) => o.id === S.player)!,
      live = (el: Pair) => S.officers.filter((o) => o.el === el && o.id !== S.player && o.hp > 0),
      jobs: [Command, Pair[]][] = [];
    if (cmd.blue && cmd.green && cmd.blue.g === cmd.green.g) jobs.push([cmd.blue, ['blue', 'green']]);
    else for (const el of ['blue', 'green'] as const) if (cmd[el]) jobs.push([cmd[el], [el]]);
    let mine: Tile = me;
    for (const s of me.plan) if (s.k === 'move') mine = s.to;
    const used = new Set([I(mine)]);
    for (const [c, els] of jobs) {
      if (c.k === 'stick') continue; // see below
      const men = els.flatMap(live);
      if (!men.length) continue;
      const no = cannot(S, men, c.k, c.d);
      if (no) {
        for (const el of els) S.task[el] = no;
        say(
          'cant',
          men[0],
          (els.length > 1 ? 'Team' : els[0] === 'blue' ? 'Blue' : 'Green') + " can't do that: " + no.toLowerCase(),
        );
        continue;
      }
      assign(S, c, men, used, (text) => {
        for (const el of els) S.task[el] = text;
      });
    }
    // Light sticks come on top of whatever a pair is doing: one of them leaves it, then carries on
    for (const el of ['blue', 'green'] as const) {
      const c = cmd[el];
      if (!c || (c.k !== 'stick' && !c.stick)) continue;
      const to = c.k === 'stick' ? c.to : undefined,
        men = live(el).sort(
          (a, b) =>
            +!!(a.cam || a.peek) - +!!(b.cam || b.peek) || (to ? far(S, a, to) - far(S, b, to) : 0) || a.n - b.n,
        ),
        o = men[0];
      if (!o) continue;
      o.plan = [...(to ? [{ k: 'move', to, quiet: !!c.quiet } as const] : []), { k: 'stick' }, ...o.plan];
      o.path = null;
    }
  }

  /** Turns an order that the player's own officer has come to into steps, ahead of whatever else they were told.
      Returns why it can't be done, or null. */
  function expand(S: State, o: Officer, c: Command): string | null {
    const no = cannot(S, [o], c.k, c.d);
    if (no) return no;
    const rest = o.plan.slice(1),
      used = new Set<number>();
    for (const q of S.officers)
      if (q !== o && q.hp > 0) {
        used.add(I(q));
        const s = q.plan[0];
        if (s?.k === 'move') used.add(I(s.to));
      }
    assign(S, c, [o], used, () => {});
    o.plan.push(...rest);
    return null;
  }

  // Camera and listening work together at one door. Whoever already has the camera under it stays put. Returns false if there is only one job to do.
  function scout(
    S: State,
    c: Command,
    men: Officer[],
    D: DoorState,
    set: (o: Officer, plan: Step[]) => void,
    used: Set<number>,
    watching: (o: Officer, d?: number) => boolean,
    by: (p: Tile) => Officer[],
    g: string,
    q: boolean,
  ) {
    const d = c.d!,
      due = (k: 'camera' | 'listen') =>
        c.k === k || c.also === k || men.some((o) => o.plan.some((s) => s.k === k && s.d === d));
    const holder = men.find((o) => watching(o, d)),
      cam = !holder && due('camera') && men.some((o) => o.camera),
      ear = due('listen');
    if (!holder && !(cam && ear)) return false;
    const side = sideOf(S, holder || by(D)[0], d),
      front = SIDES[d][side],
      face: Step = { k: 'face', to: at(D) },
      rest = men.filter((o) => o !== holder),
      post: Record<string, Tile> = {};
    if (holder) {
      holder.g = g;
      holder.look = null;
      holder.path = null;
      holder.plan = [];
      used.add(I(holder));
    }
    const near1 = by(front).filter((o) => o !== holder),
      spots = [...new Set([posts(S, d, side, -1), posts(S, d, side, 1)].flat())],
      take = (beside?: boolean) => {
        const p = spots.find((p) => !used.has(I(p)) && (!beside || near(p, D)));
        if (p) used.add(I(p));
        return p;
      };
    const w = cam ? near1.find((o) => o.camera) : null;
    if (w) post[w.id] = take(true) || front;
    let l = ear ? near1.find((o) => o !== w) : null;
    if (l) {
      const p = take(true);
      if (p) post[l.id] = p;
      else l = null;
    } // no room beside the door: the camera officer does both
    for (const o of rest) if (!post[o.id]) post[o.id] = take() || front;
    for (const o of rest)
      set(o, [
        { k: 'move', to: post[o.id], quiet: q, must: o === w || o === l ? 1 : 0 },
        ...(o === w ? [{ k: 'camera', d } as const] : []),
        ...(ear && (o === l || (o === w && !l)) ? [{ k: 'listen', d } as const] : []),
        ...(o === w ? [] : [face]),
      ]);
    if (holder && ear && !l) holder.plan = [{ k: 'listen', d }];
    return true;
  }
  return {
    doing,
    cannot,
    refusal,
    byWall,
    armsReach,
    corner,
    decks,
    beside,
    frame,
    posts,
    beats,
    compile,
    expand,
    scout,
  };
}

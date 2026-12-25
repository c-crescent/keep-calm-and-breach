/* A player who gives random but possible orders, chosen only from what the team knows. The same number always gives
   the same orders. Used to record how the rules play: see record.ts. */
import { ENTRY } from '../src/commands.ts';
import { KITS, loadoutOf } from '../src/gear.ts';
import { believed } from '../src/people.ts';
import type { CommandKind, Command, DoorWork, KitId, Orders, Pair, Setup, State, Step, Tile } from '../src/types.ts';
import { E } from './play.ts';

type Who = 'you' | Pair;
type Switches = Record<Who, { quiet: boolean; mark: boolean }>;

/** Random numbers from 0 to 1 (mulberry32). */
function numbers(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomPlayer(seed: number): { setup: Setup; orders: (S: State) => Orders } {
  const r = numbers(seed),
    pick = <T>(l: readonly T[]): T => l[(r() * l.length) | 0],
    copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)),
    switches: Switches = {
      you: { quiet: false, mark: false },
      blue: { quiet: false, mark: false },
      green: { quiet: false, mark: false },
    },
    setup: Setup = {
      start: (r() * 3) | 0,
      gear: Array.from({ length: 5 }, () => loadoutOf((Object.keys(KITS) as KitId[])[(r() * 3) | 0])),
    };

  function orders(S: State): Orders {
    const me = S.officers.find((o) => o.id === S.player)!,
      out: Orders = { cmd: {}, officers: {} };
    for (const o of S.officers)
      out.officers[o.id] = { mode: r() < 0.06 ? (o.mode === 'justified' ? 'aggressive' : 'justified') : o.mode };
    const plan: Step[] = r() < 0.1 ? [] : copy(me.plan);
    out.officers[S.player].plan = plan;
    out.officers[S.player].stop = r() < 0.1 ? !me.stop : me.stop;
    for (const q of ['you', 'blue', 'green'] as const)
      for (const a of ['quiet', 'mark'] as const) if (r() < 0.08) switches[q][a] = !switches[q][a];
    for (const o of S.officers) out.officers[o.id].quiet = switches[o.el === 'lead' ? 'you' : o.el].quiet;

    /** Where your officer's plan ends. */
    const end = (): Tile => {
      let p: Tile = me.mv || me;
      for (const s of plan) {
        if (s.k === 'move') p = s.to;
        if ((s.k === 'arrest' || s.k === 'check' || s.k === 'secure') && S.known[s.id]) p = S.known[s.id];
      }
      return { f: p.f, x: p.x, y: p.y };
    };
    const tile = () => {
      const e = end(),
        near = E.TILES.filter((t) => E.dist(t, e) < 7);
      return copy(pick(near.length ? near : E.TILES));
    };
    const doors = (p: Tile) =>
      E.DOORS.map((d) => [E.far(S, p, d), d.id])
        .sort((a, b) => a[0] - b[0])
        .slice(0, 5)
        .map((x) => x[1]);
    const rigged = (d: number) => believed(S.doors[d]).trapped;
    const known = Object.entries(S.known).filter(([, k]) => !k.gone);
    const handle = (id: string, look: string) =>
      id[0] === 'c' ? 'secure' : ['down', 'checked'].includes(look) ? 'check' : 'arrest';

    if (me.hp > 0 && plan.length < 5)
      for (let n = (r() * 3) | 0; n > 0; n--) {
        const z = r(),
          { quiet } = switches.you,
          e = end();
        if (z < 0.45) {
          const beside = E.M.steps(e).map((x) => x[0]);
          if (r() < 0.3 && beside.length) plan.push({ k: 'move', to: copy(pick(beside)), quiet, key: 1 });
          else plan.push({ k: 'move', to: tile(), quiet });
        } else if (z < 0.52) plan.push({ k: 'face', to: tile() });
        else if (z < 0.6 && me.flash) plan.push({ k: 'flash', to: tile() });
        else if (z < 0.65) plan.push({ k: 'wait', n: 10 });
        else if (z < 0.75 && known.length) {
          const [id, k] = pick(known);
          plan.push({ k: handle(id, k.look), id });
        } else if (z < 0.95) {
          const d = pick(doors(e)),
            side = E.sideOf(S, e, d);
          let k: DoorWork = S.doors[d].seen
            ? pick(['listen', 'knock', 'wedge'] as const)
            : pick([
                'camera',
                'listen',
                'knock',
                'open',
                'kick',
                S.doors[d].charge ? 'blow' : 'charge',
                'wedge',
              ] as const);
          if (k === 'open' && rigged(d) && r() < 0.5) k = 'disarm';
          if (S.doors[d].arch || E.cannot(S, [me], k === 'charge' ? 'blow' : k, d)) continue;
          const there = E.near(e, E.DOORS[d]) && E.CHOKE[E.I(e)] < 2,
            free = (t: Tile) => !S.officers.some((o) => o.hp > 0 && o.id !== S.player && E.same(o, t)),
            at = E.posts(S, d, side).find((t) => E.near(t, E.DOORS[d]) && free(t)) || E.SIDES[d][side];
          if (!there) plan.push({ k: 'move', to: copy(at), quiet });
          plan.push({ k, d });
        } else plan.push({ k: 'mark' });
      }

    let g = 0;
    const groups: Pair[][] = r() < 0.5 ? [['blue', 'green']] : [['blue'], ['green']];
    for (const pairs of groups) {
      const men = S.officers.filter((o) => o.el !== 'lead' && pairs.includes(o.el) && o.hp > 0);
      if (!men.length) continue;
      if (men.some((o) => o.plan[0] && !['guard', 'follow'].includes(o.plan[0].k)) && r() < 0.8) continue;
      const z = r();
      let c: Command;
      if (z < 0.62) {
        const d = pick(doors(men[0])),
          door = S.doors[d];
        let k: CommandKind = door.seen
          ? pick(['stack', 'clear', 'clear', 'bangin', 'listen', 'wedge'] as const)
          : pick(['stack', 'open', 'open', 'bang', 'kick', 'blow', 'camera', 'listen', 'draw', 'wedge'] as const);
        if (door.arch && ['listen', 'wedge'].includes(k)) k = 'clear';
        if (k === 'open' && rigged(d) && r() < 0.5) k = 'disarm';
        c = { k, d };
        if (k === 'camera' && r() < 0.5) c.also = 'listen';
      } else if (z < 0.7) c = { k: 'follow' };
      else if (z < 0.74) c = { k: 'hold' };
      else if (z < 0.8) c = { k: 'move', to: tile() };
      else if (z < 0.84) c = { k: 'look', to: tile() };
      else if (z < 0.88) c = { k: 'flash', to: tile() };
      else if (z < 0.94 || !known.length) {
        const zone = E.zone(men[0]);
        if (!zone || zone === 'Outside') continue;
        c = { k: 'sweep', zone };
      } else {
        const [id, k] = pick(known);
        c = { k: handle(id, k.look), id };
      }
      if (E.cannot(S, men, c.k, c.d) && r() < 0.9) continue;
      g++;
      for (const el of pairs)
        if (S.officers.some((o) => o.el === el && o.hp > 0))
          out.cmd[el] = {
            ...c,
            quiet: switches[el].quiet,
            mark: switches[el].mark && ENTRY.includes(c.k),
            g: (pairs.length > 1 ? 'team' : pairs[0]) + g,
          };
    }
    return out;
  }
  return { setup, orders };
}

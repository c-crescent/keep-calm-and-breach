/* Checks orders that arrive from a player. The host trusts nothing in them: anything that is not a legal order is
   dropped, and the progress of a step already under way (how far a lock is picked, say) comes from the host. */
import { COMMANDS, ENTRY, OWN } from './commands.ts';
import type { Rules } from './rules.ts';
import { gearOf, NEW_GEAR } from './gear.ts';
import { crewOf } from './roster.ts';
import type {
  Command,
  CommandKind,
  MapData,
  Officer,
  OfficerOrders,
  Orders,
  Setup,
  State,
  Step,
  Tile,
} from './types.ts';

const MOST_STEPS = 200;
type Loose = Record<string, unknown>;
const loose = (v: unknown): Loose => (v && typeof v === 'object' ? (v as Loose) : {});
const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const x = a as Loose,
    y = b as Loose,
    keys = new Set([...Object.keys(x), ...Object.keys(y)]);
  return [...keys].every((k) => same(x[k], y[k]));
};

/** A way in that the map has, and equipment that exists and is allowed. Anything else falls back to the usual choice.
    allowed: which of the gear that missions unlock may be used. Everything, unless the host says otherwise. */
export function checkSetup(map: MapData, raw: unknown, allowed: readonly string[] = NEW_GEAR): Setup {
  const { start } = loose(raw);
  return {
    start: typeof start === 'number' && map.SPAWNS.squad[start] ? start : 0,
    gear: gearOf(raw, allowed),
    crew: crewOf(loose(raw).crew),
  };
}

export function checkOrders(rules: Rules, S: State, raw: unknown): Orders {
  const { DOORS, M, W, H, ZT } = rules,
    input = loose(raw),
    given = loose(input.officers);
  const tile = (v: unknown): Tile | null => {
    const { f, x, y } = loose(v) as Partial<Tile>;
    return (f === 0 || f === 1) && Number.isInteger(x) && Number.isInteger(y) && x! >= 0 && x! < W && y! >= 0 && y! < H
      ? { f, x: x!, y: y! }
      : null;
  };
  const standable = (v: unknown) => {
    const t = tile(v);
    return t && !M.solid(t.f, t.x, t.y) ? t : null;
  };
  const door = (v: unknown) => (typeof v === 'number' && DOORS[v] ? v : null);
  // Only someone the team has seen can be picked. Anything else would tell the player whether they exist.
  const person = (v: unknown, kind: 's' | 'c') =>
    typeof v === 'string' && v[0] === kind && Object.hasOwn(S.known, v) ? v : null;

  const officer = (v: unknown) => S.officers.find((o) => o.id === v)?.id ?? null;
  // The same goes for things
  const thing = (v: unknown, k: 'bag' | 'defuse') =>
    S.goals?.find((g) => g.id === v && g.found && g.kind === (k === 'bag' ? 'evidence' : 'bomb'))?.id ?? null;

  function freshStep(v: unknown): Step | null {
    const s = loose(v);
    switch (s.k) {
      case 'move': {
        const to = standable(s.to);
        return to && { k: 'move', to, quiet: !!s.quiet, ...(s.key ? { key: 1 } : {}) };
      }
      case 'face': {
        const to = tile(s.to);
        return to && { k: 'face', to };
      }
      case 'flash':
      case 'gas':
      case 'smoke':
      case 'throwcam': {
        const to = standable(s.to);
        return to && { k: s.k, to };
      }
      case 'wait':
        return { k: 'wait', n: 10 };
      case 'mirror': {
        const eye = standable(s.eye),
          to = tile(s.to);
        return eye && to && eye.f === to.f && !(eye.x === to.x && eye.y === to.y) ? { k: 'mirror', eye, to } : null;
      }
      case 'mark':
      case 'mic':
      case 'stick':
        return { k: s.k };
      case 'order': {
        const c = command(s.c);
        if (!c || !OWN.includes(c.k)) return null;
        // Your officer needs no mark of your own, and drops light sticks as a step
        return { k: 'order', c: { ...c, mark: false, stick: false } };
      }
      case 'cut':
        return M.MUSIC ? { k: 'cut' } : null;
      case 'release':
        return M.RELEASE ? { k: 'release' } : null;
      case 'arrest':
      case 'pepper':
      case 'taser':
      case 'check': {
        const id = person(s.id, 's');
        return id ? { k: s.k, id } : null;
      }
      case 'aid': {
        const id = officer(s.id);
        return id ? { k: 'aid', id } : null;
      }
      case 'bag':
      case 'defuse': {
        const id = thing(s.id, s.k);
        return id ? { k: s.k, id, quiet: !!s.quiet } : null;
      }
      case 'secure': {
        const id = person(s.id, 'c');
        return id ? { k: 'secure', id } : null;
      }
      case 'camera':
      case 'listen':
      case 'knock':
      case 'open':
      case 'disarm':
      case 'kick':
      case 'ram':
      case 'breach':
      case 'charge':
      case 'blow':
      case 'wedge':
      case 'sensor': {
        const d = door(s.d);
        return d === null ? null : { k: s.k, d };
      }
      default:
        return null;
    }
  }
  // The start of a plan is usually what is left of the last one. Keep the host's copy of those steps. A walk may be sent elsewhere.
  function plan(o: Officer, v: unknown): Step[] {
    const out: Step[] = [];
    (Array.isArray(v) ? v : []).slice(0, MOST_STEPS).forEach((raw, i) => {
      const had = o.plan[i],
        s = loose(raw);
      if (had && same(had, s)) return out.push(had);
      const step = freshStep(s);
      if (
        step &&
        step.k === 'move' &&
        had?.k === 'move' &&
        same({ ...had, to: 0, quiet: 0 }, { ...s, to: 0, quiet: 0 })
      )
        return out.push({ ...had, to: step.to, quiet: step.quiet });
      if (step) out.push(step);
      return 0;
    });
    return out;
  }
  function command(v: unknown): Command | null {
    if (!v) return null;
    const c = loose(v),
      k = c.k as CommandKind;
    if (typeof k !== 'string' || !Object.hasOwn(COMMANDS, k)) return null;
    const base: Command = {
      k,
      quiet: !!c.quiet,
      mark: !!c.mark && ENTRY.includes(k),
      ...(c.stick ? { stick: true } : {}),
      g: typeof c.g === 'string' ? c.g.slice(0, 20) : '',
    };
    if (k === 'follow' || k === 'hold') return base;
    if (k === 'stick') {
      const to = standable(c.to);
      return { ...base, ...(to ? { to } : {}) };
    }
    if (k === 'cut') return M.MUSIC ? base : null;
    if (k === 'release') return M.RELEASE ? base : null;
    if (
      k === 'move' ||
      k === 'flash' ||
      k === 'gas' ||
      k === 'smoke' ||
      k === 'throwcam' ||
      k === 'look' ||
      k === 'mic' ||
      k === 'mirror'
    ) {
      const to = k === 'look' ? tile(c.to) : standable(c.to);
      return to && { ...base, to };
    }
    if (k === 'arrest' || k === 'check' || k === 'secure' || k === 'pepper' || k === 'taser') {
      const id = person(c.id, k === 'secure' ? 'c' : 's');
      return id ? { ...base, id } : null;
    }
    if (k === 'aid') {
      const id = officer(c.id);
      return id ? { ...base, id } : null;
    }
    if (k === 'bag' || k === 'defuse') {
      const id = thing(c.id, k);
      return id ? { ...base, id } : null;
    }
    if (k === 'sweep')
      return typeof c.zone === 'string' && c.zone !== 'Outside' && Object.hasOwn(ZT, c.zone)
        ? { ...base, zone: c.zone }
        : null;
    const d = door(c.d);
    return d === null ? null : { ...base, d, ...(c.also === 'camera' || c.also === 'listen' ? { also: c.also } : {}) };
  }

  const cmd = loose(input.cmd),
    blue = command(cmd.blue),
    green = command(cmd.green),
    officers: Record<string, OfficerOrders> = {};
  for (const o of S.officers) {
    const g = loose(given[o.id]),
      own = o.id === S.player;
    officers[o.id] = {
      mode: g.mode === 'aggressive' || g.mode === 'justified' ? g.mode : o.mode,
      ...(typeof g.quiet === 'boolean' ? { quiet: g.quiet } : {}),
      ...(own || typeof g.stop === 'boolean' ? { stop: !!g.stop } : {}),
      ...(own ? { plan: 'plan' in g ? plan(o, g.plan) : o.plan } : {}),
    };
  }
  return { cmd: { ...(blue ? { blue } : {}), ...(green ? { green } : {}) }, officers };
}

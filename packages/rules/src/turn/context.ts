import { nameOf, isCivilian as civ, isOfficer as off, isSuspect as sus } from '../people.ts';
import type { Frame, GameEvent, Person, Say, State, Tile } from '../types.ts';
import type { World } from '../world.ts';

export type Context = ReturnType<typeof createContext>;
export function createContext(w: World, state: State, preview: boolean) {
  const { same, zone } = w;

  const S: State = JSON.parse(JSON.stringify(state)),
    R = S.rules,
    frames: Frame[] = [],
    log: GameEvent[] = [];
  const say: Say = (type, p, text, seen = true, by = null) => {
    const e: GameEvent = {
      t: ctx.tick,
      turn: S.turn,
      type,
      f: p.f,
      x: p.x,
      y: p.y,
      who: by ? by.id : typeof p.id === 'string' ? p.id : undefined,
      text,
      seen,
    };
    ctx.ev.push(e);
    log.push(e);
  };
  const people = () => [...S.officers, ...S.suspects, ...S.civs];
  const blocks = (e: Person) => e.hp > 0 && e.mode !== 'cuffed' && e.mode !== 'secured';
  const holds = (e: Person, p: Tile) => blocks(e) && (same(e, p) || (e.mv && !e.mv.done && same(e.mv, p)));
  const whoAt = (p: Tile, me: Person | null): Person | undefined => {
    for (const l of [S.officers, S.suspects, S.civs]) for (const e of l) if (e !== me && holds(e, p)) return e;
  };
  const name = (e: Person) => nameOf(e, S.player);
  const face = (e: Person, p: { x: number; y: number }) => {
    if (p.x !== e.x || p.y !== e.y) {
      e.fx = p.x - e.x;
      e.fy = p.y - e.y;
    }
  };
  const place = (p: Tile) => {
    const z = zone(p);
    return z ? 'the ' + z[0].toLowerCase() + z.slice(1) : 'a doorway';
  };
  const ctx = {
    S,
    R,
    preview,
    frames,
    log,
    tick: 0,
    ev: [] as GameEvent[],
    say,
    people,
    off,
    sus,
    civ,
    blocks,
    holds,
    whoAt,
    name,
    face,
    place,
  };
  return ctx;
}

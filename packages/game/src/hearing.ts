/* How something sounds from where the player's officer stands. Sound takes the shortest way through doorways, and what
   is left of it straight through the walls. It goes by the doors as the team believes them to be, so it gives nothing away. */
import type { Rules, State, Tile } from '@kcb/rules';

export interface Heard {
  /** -1 (left) to 1 (right) */
  x: number;
  /** 0 (here) to 1 (barely heard) */
  far: number;
  /** 0 (in the open) to 1 (through walls) */
  muffle: number;
}
/** Metres that a wall or floor adds, and what a closed door or a corner takes off the high notes. */
const WALL = 7,
  DOOR = 0.4,
  CORNER = 0.25,
  REACH = 28;

const besides = new WeakMap<Rules, Map<number, Tile>>();
function nearest(E: Rules, p: Tile): Tile {
  if (E.TILES.some((t) => E.same(t, p))) return p;
  const known = besides.get(E) || besides.set(E, new Map()).get(E)!,
    i = E.I(p);
  if (!known.has(i))
    known.set(
      i,
      E.TILES.filter((t) => t.f === p.f).reduce((a, b) => (E.dist(a, p) <= E.dist(b, p) ? a : b)),
    );
  return known.get(i)!;
}
export function hear(E: Rules, world: State, ear: Tile, from: Tile): Heard {
  const at = (p: Tile) => ({ f: p.f, x: Math.round(p.x), y: Math.round(p.y) }),
    a = at(ear),
    // Decks and fireplaces can't be stood on: listen to the floor beside them
    b = nearest(E, at(from)),
    x = Math.max(-1, Math.min(1, (from.x - ear.x) / 9)),
    straight = Math.hypot(b.x - a.x, b.y - a.y) + (a.f === b.f ? 0 : 4),
    route = E.same(a, b) ? [] : E.path(world, a, b, 'n'),
    // Straight through the wall
    wall: Heard = { x, far: Math.min(0.95, (straight + WALL) / REACH), muffle: 0.9 };
  if (!route) return wall;
  const doors = route.filter((p) => {
      const d = E.doorAt[E.I(p)];
      return d >= 0 && !world.doors[d].open && !world.doors[d].arch;
    }).length,
    length = E.same(a, b) ? 0 : E.far(world, a, b, 'n'),
    bend = Math.max(0, length - 3 * doors - straight * 1.15 - 1) / 6,
    way: Heard = {
      x,
      far: Math.min(0.95, length / REACH),
      muffle: Math.min(0.9, doors * DOOR + Math.min(1, bend) * CORNER + (a.f === b.f ? 0 : 0.2)),
    };
  return way.far <= wall.far ? way : wall;
}

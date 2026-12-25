import { E } from '../tools/play.ts';
import type { State, Tile } from '../src/types.ts';

/** Nobody to worry about: one suspect who never moves, the rest arrested, no locks or traps. */
export function calm(S: State): State {
  S.suspects.forEach((s, i) => Object.assign(s, i ? { mode: 'cuffed' } : { mode: 'calm', stun: 1e6 }));
  for (const d of S.doors) d.locked = d.trapped = false;
  return S;
}
/** Tiles of the same room, nearest first. */
export const around = (from: Tile) =>
  E.TILES.filter((t) => E.zone(t) === E.zone(from) && t.f === from.f).sort((a, b) => E.dist(a, from) - E.dist(b, from));
export const put = (who: Tile, at: Tile) => Object.assign(who, { f: at.f, x: at.x, y: at.y });

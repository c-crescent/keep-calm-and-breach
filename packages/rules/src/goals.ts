/* What a mission asks for besides securing every suspect: where each goal stands, and when the mission is done. */
import { capital, secured } from './people.ts';
import type { State } from './types.ts';
import type { World } from './world.ts';

const open = (S: State) => (S.goals || []).filter((g) => !g.end);
/** Everything that has to be done is done. */
export const settled = (S: State) => S.suspects.every(secured) && open(S).every((g) => g.optional);
/** Nothing at all is left to do. */
export const finished = (S: State) => S.suspects.every(secured) && !open(S).length;
/** Why the mission can't be completed any more, or null. */
export function lostGoal(S: State): string | null {
  const g = S.goals?.find((q) => q.end === 'lost' && !q.optional);
  return !g
    ? null
    : capital(g.name) + (g.kind === 'bomb' ? ' went off' : g.kind === 'evidence' ? ' is lost' : ' is dead');
}
/** Every room, with all of its tiles still to be looked at. */
export const looks = (w: Pick<World, 'I' | 'ZT'>): Record<string, number[]> =>
  Object.fromEntries(
    Object.entries(w.ZT)
      .filter(([z]) => z !== 'Outside')
      .map(([z, tiles]) => [z, tiles.map(w.I)]),
  );

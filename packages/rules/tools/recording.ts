/* What the recording holds, and how it is made. Playing it again must give the same codes. */
import type { Mode, State } from '../src/types.ts';
import { fingerprint } from './fingerprint.ts';
import { E, play, type Way } from './play.ts';
import { randomPlayer } from './random-player.ts';

export const RANDOM = 16,
  TURNS = 45;
/** Missions played to the end by the plain player. */
export const WHOLE: [seed: number, way: Way, mode: Mode][] = [
  [2, 'kick', 'aggressive'],
  [3, 'open', 'justified'],
  [4, 'bang', 'justified'],
  [5, 'blow', 'justified'],
];
export interface Recording {
  /** One code per turn, for each mission of the random player. */
  random: string[][];
  whole: { over: State['over']; turns: string[] }[];
}
export function playRandom(n: number): string[] {
  const player = randomPlayer(n * 77 + 1),
    codes: string[] = [];
  let S = E.newMission(n * 7919, player.setup);
  for (let t = 0; t < TURNS && !S.over; t++) {
    const r = E.resolveTurn(S, player.orders(S));
    codes.push(fingerprint(r));
    S = r.state;
  }
  return codes;
}
export function playWhole([seed, way, mode]: (typeof WHOLE)[number]) {
  const turns: string[] = [],
    { over } = play(seed, way, mode, 160, (r) => turns.push(fingerprint(r)));
  return { over, turns };
}

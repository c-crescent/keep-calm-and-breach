/* Every random roll is a hash of (seed, turn, who, what, count): the same orders from the same state always give
   the same result, and one person's roll never changes another's. */
import type { State } from './types.ts';

export function hash(...parts: (string | number)[]) {
  let h = 2166136261;
  for (const c of parts.join('|')) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}
/** 0 to 99 */
export function roll(S: State, who: string, what: string) {
  const k = who + ':' + what;
  S.rolls[k] = (S.rolls[k] || 0) + 1;
  return hash(S.seed, S.turn, k, S.rolls[k]) % 100;
}
export const pick = <T>(S: State, who: string, what: string, list: T[]) =>
  list[Math.floor((roll(S, who, what) * list.length) / 100)];

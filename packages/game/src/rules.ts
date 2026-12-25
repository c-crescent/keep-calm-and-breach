/* The rules of the map being played, for planning on this side. They hold no mission: see connection.ts. */
import { createRules, type MapData, type Rules } from '@kcb/rules';

/** Set by openMap() in maps/index.ts. */
export let E: Rules;
export let M: Rules['M'];
const built = new Map<string, Rules>();
export function useRules(data: MapData) {
  if (!built.has(data.id)) built.set(data.id, createRules(data));
  E = built.get(data.id)!;
  M = E.M;
}

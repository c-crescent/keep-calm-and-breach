/* The rules of the map being played, for planning on this side. They hold no mission: see connection.ts. */
import { createRules, type MapData, type Rules } from '@kcb/rules';

/** Set by openMap() in maps/index.ts. */
export let E: Rules;
export let M: Rules['M'];
const built = new Map<string, Rules>();
export function useRules(data: MapData) {
  const key = data.CHANGED ? data.id + JSON.stringify(data.CHANGED) : data.id;
  if (!built.has(key)) built.set(key, createRules(data));
  E = built.get(key)!;
  M = E.M;
}

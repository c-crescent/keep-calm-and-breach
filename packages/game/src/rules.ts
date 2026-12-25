/* The rules of the map being played, for planning on this side. They hold no mission: see connection.ts. */
import { createRules, house } from '@kcb/rules';

export const E = createRules(house);
export const M = E.M;

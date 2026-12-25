/* What a screen may use. The mission itself lives behind a Connection: see protocol.ts. */
export { CAMPAIGN, inOrder, type Unlock } from './campaign.ts';
export { COMMANDS, ENTRY } from './commands.ts';
export { ARMOUR, DEFAULT_KITS, KITS, WEAPON } from './numbers.ts';
export { callsign } from './people.ts';
export { createMap, type GameMap } from './map.ts';
export { MAPS } from './maps/index.ts';
export { createRules, type Rules } from './rules.ts';
export { gradeOf } from './score.ts';
export { believedState, openFrame, previewTurn } from './view.ts';
export type { Known, Result, TeamFrame, TeamView, TurnReport } from './view.ts';
export type * from './protocol.ts';
export type * from './types.ts';

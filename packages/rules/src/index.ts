/* What a screen may use. The mission itself lives behind a Connection: see protocol.ts. */
export { CAMPAIGN, COMING, inOrder, type Unlock } from './campaign.ts';
export { COMMANDS, ENTRY, OWN } from './commands.ts';
export {
  AMMO,
  AMMO_IDS,
  ARMOUR_TEXT,
  countItems,
  DEFAULT_KITS,
  fitLoadout,
  gearName,
  gearOf,
  ITEM_IDS,
  ITEMS,
  KITS,
  LATER,
  LATER_IDS,
  loadoutOf,
  NEW_GEAR,
  SLOTS,
  usualGear,
  VESTS,
  WEAPON_TEXT,
} from './gear.ts';
export { ARMOUR, GEAR, GRADES, HEARING, HIT, RULES, SCORE, STEEL, TASK, WEAPON, WOUND } from './numbers.ts';
export { believed, callsign, capital, hasKit, shielding } from './people.ts';
export { createMap, type GameMap } from './map.ts';
export { lesson } from './maps/lesson.ts';
export { MAPS } from './maps/index.ts';
export { CREW, crewOf, noService, ROSTER, swapIn, usualCrew } from './roster.ts';
export { createRules, type Rules } from './rules.ts';
export { fitRunGear, piecesOf, runHard, runOffer, runOrder, TEAM } from './run.ts';
export { gradeOf } from './score.ts';
export { believedState, openFrame, previewTurn } from './view.ts';
export type { Known, Result, TeamFrame, TeamView, TurnReport } from './view.ts';
export type * from './protocol.ts';
export type * from './types.ts';
export { changedMap, drawChanges, openWay } from './changes.ts';

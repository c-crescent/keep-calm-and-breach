/* Who of the roster goes on the next mission, in which place, and what each officer keeps in their locker. */
import {
  CREW,
  crewOf,
  DEFAULT_KITS,
  fitLoadout,
  gearOf,
  loadoutOf,
  NEW_GEAR,
  swapIn,
  type Loadout,
  type Setup,
} from '@kcb/rules';
import { store } from './dom.ts';
import { PLACES, USUAL_SQUAD } from './squad.ts';
import { isUnlocked, standing } from './unlocks.ts';

const usual = USUAL_SQUAD.map((_, n) => loadoutOf(DEFAULT_KITS[n % CREW]));
const readLockers = (raw: unknown, over = usual): Loadout[] =>
  over.map((l, n) => fitLoadout(Array.isArray(raw) ? raw[n] : null, l));

const kept = store.get('setup');
/** The way in, the five who go, and what they take. Up to version 0.5 there were only these five. */
export const setup: Setup & { crew: number[] } = {
  start: kept?.start || 0,
  gear: gearOf(kept),
  crew: crewOf(kept?.crew),
};
/** What everyone takes when they go, by their place in the roster. */
let lockers = readLockers(store.get('lockers'));

/** Remembers the setup, and puts what the five carry in their lockers. */
export function keepSetup() {
  setup.crew.forEach((n, i) => (lockers[n] = setup.gear[i]));
  store.set('setup', setup);
  store.set('lockers', lockers);
}
keepSetup();
/** Takes away what is not unlocked, or does not exist any more. */
export function fitSetup() {
  setup.gear = gearOf(setup, NEW_GEAR.filter(isUnlocked));
}
/** Sends an officer in this place. Whoever held it trades with them, and everyone brings their own equipment. */
export function assign(officer: number, place: number) {
  keepSetup();
  setup.crew = swapIn(setup.crew, officer, place);
  setup.gear = setup.crew.map((n) => lockers[n]);
  fitSetup();
  keepSetup();
}
/** Where an officer stands: You, Blue One ... or in reserve. */
export const placeOf = (n: number) => PLACES[setup.crew.indexOf(n)] || 'In reserve';

export const times = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
/** An officer's service record in a line. */
export function recordOf(n: number): string {
  const { missions, arrests, downed, rescued, wounded } = standing.service.officers[n];
  return missions
    ? `${times(missions, 'mission')}, ${times(arrests, 'arrest')}${downed ? `, ${times(downed, 'suspect')} downed` : ''}${rescued ? `, ${times(rescued, 'hostage')} rescued` : ''}${wounded ? `, wounded ${wounded === 1 ? 'once' : wounded === 2 ? 'twice' : wounded + ' times'}` : ''}`
    : 'No missions yet';
}

/** For the progress file. */
export const writeRoster = () => ({ crew: setup.crew, lockers });
export function readRoster(raw: unknown) {
  if (!raw || typeof raw !== 'object') return;
  const file = raw as { crew?: unknown; lockers?: unknown };
  lockers = readLockers(file.lockers, lockers);
  setup.crew = crewOf(file.crew);
  setup.gear = setup.crew.map((n) => lockers[n]);
  keepSetup();
}

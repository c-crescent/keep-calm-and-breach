/* What completed missions have opened, as the host reports it. Which mission gives what is set in the rules: campaign.ts. */
import { CAMPAIGN, COMING, gearName, noService, type LaterGear, type Standing, type Unlock } from '@kcb/rules';
import { ask } from './connection.ts';
import { maps } from './maps/index.ts';

/** The latest word from the host. */
export let standing: Standing = {
  progress: { v: 1, done: {} },
  open: [],
  unlocked: [],
  service: noService(),
  record: { missions: 0, score: 0 },
};
/** Asks the host again. Called whenever a screen opens that shows any of it. */
export async function refreshStanding() {
  standing = await ask({ type: 'progress' });
}
export async function importProgress(progress: unknown, service?: unknown, record?: unknown) {
  standing = await ask({ type: 'import', progress, service, record });
}

export const isUnlocked = (id: Unlock) => standing.unlocked.includes(id);
export const titleOf = (map: string) => maps.find((m) => m.data.id === map)?.story.title;
/** The title of the mission that gives this, or null when no mission that can be played does. */
export const unlockedBy = (id: Unlock): string | null =>
  titleOf(CAMPAIGN.find((c) => c.gives.includes(id))?.map || '') ?? null;
/** When equipment of a later version is planned to come, and with which mission. */
export const plannedFor = (id: LaterGear) => {
  const c = COMING.find((q) => q.gives.includes(id));
  return c
    ? `Planned for version ${c.version}, from a new mission: ${c.mission.toLowerCase()}`
    : 'Comes in a later version';
};
export const givenBy = (map: string): Unlock[] => CAMPAIGN.find((c) => c.map === map)?.gives || [];

/** As a list in a sentence: "Door ram", or "Bomb disposal kit and wall microphone". */
export const gearNames = (l: Unlock[]) =>
  l
    .map(gearName)
    .map((n, i) => (i ? n[0].toLowerCase() + n.slice(1) : n))
    .join(' and ');
/** The mission to suggest: the first open one that has not been completed, or else the last. */
export const nextUp = () => standing.open.find((id) => !standing.progress.done[id]) ?? standing.open.at(-1)!;

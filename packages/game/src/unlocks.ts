/* What completed missions have opened, as the host reports it. Which mission gives what is set in the rules: campaign.ts. */
import { CAMPAIGN, type Standing, type Unlock } from '@kcb/rules';
import { ask } from './connection.ts';
import { maps } from './maps/index.ts';

/** The latest word from the host. */
export let standing: Standing = { progress: { v: 1, done: {} }, open: [], unlocked: [] };
/** Asks the host again. Called whenever a screen opens that shows any of it. */
export async function refreshStanding() {
  standing = await ask({ type: 'progress' });
}
export async function importProgress(progress: unknown) {
  standing = await ask({ type: 'import', progress });
}

export const isUnlocked = (id: Unlock) => standing.unlocked.includes(id);
export const titleOf = (map: string) => maps.find((m) => m.data.id === map)?.story.title;
/** The title of the mission that gives this, or null when no mission that can be played does. */
export const unlockedBy = (id: Unlock): string | null =>
  titleOf(CAMPAIGN.find((c) => c.gives.includes(id))?.map || '') ?? null;
export const givenBy = (map: string): Unlock[] => CAMPAIGN.find((c) => c.map === map)?.gives || [];

const NAMES: Record<Unlock, string> = {
  ram: 'Door ram',
  pepper: 'Pepper spray',
  taser: 'Taser',
  beanbag: 'Beanbag shotgun',
  sensor: 'Door sensor',
  shield: 'Ballistic shield',
  gas: 'Tear gas',
};
export const gearNames = (l: Unlock[]) => l.map((id) => NAMES[id]).join(', ');
/** The mission to suggest: the first open one that has not been completed, or else the last. */
export const nextUp = () => standing.open.find((id) => !standing.progress.done[id]) ?? standing.open.at(-1)!;

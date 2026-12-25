/* The missions in the order they open, and the equipment each one gives. This table is the only place to change either. */
import type { Best, Completed, LaterGear, NewGear } from './types.ts';

/** Equipment that a mission gives. Everything else is there from the start. */
export type Unlock = NewGear;

/** A map that does not exist yet is passed over. A map that is not in the table is always open and gives nothing. */
export const CAMPAIGN: { map: string; gives: Unlock[] }[] = [
  { map: 'house', gives: ['ram'] },
  { map: 'shop', gives: ['pepper'] },
  { map: 'clinic', gives: ['taser'] },
  { map: 'club', gives: ['beanbag'] },
  { map: 'lodge', gives: ['sensor'] },
  { map: 'flats', gives: ['shield'] },
  { map: 'bank', gives: ['gas'] },
];

/** The missions planned for later versions, and the equipment each is meant to give. Only a plan, to tell players what is
    coming: it opens and unlocks nothing. When a mission is built, its line moves to CAMPAIGN. */
export const COMING: { version: string; mission: string; gives: LaterGear[] }[] = [
  { version: '0.5', mission: 'Office floor', gives: ['bombkit', 'wallmic'] },
  { version: '0.5', mission: 'Courthouse', gives: ['firstaid', 'pepperball'] },
  { version: '0.6', mission: 'Police training house', gives: ['mirror'] },
  { version: '0.6', mission: 'Roadside motel', gives: ['breachgun', 'ammo'] },
  { version: '0.7', mission: 'Metro station', gives: ['smoke', 'mask'] },
  { version: '0.7', mission: 'Shipping yard', gives: ['quietsmg', 'throwcam'] },
  { version: '0.8', mission: 'Farmhouse', gives: ['barricade', 'decoy'] },
  { version: '0.8', mission: 'Embassy', gives: ['sting'] },
  { version: '0.9', mission: 'Ferry', gives: ['pouch'] },
  { version: '0.9', mission: 'Hotel', gives: ['launcher'] },
];

/** Puts the maps in the order they open. */
export const inOrder = (maps: string[]) => {
  const place = (id: string) => {
    const i = CAMPAIGN.findIndex((c) => c.map === id);
    return i < 0 ? CAMPAIGN.length : i;
  };
  return maps.slice().sort((a, b) => place(a) - place(b));
};
/** Which of these maps may be played: every one up to the furthest completed, and the next. */
export function openMaps(progress: Completed, maps: string[]): string[] {
  const listed = inOrder(maps).filter((id) => CAMPAIGN.some((c) => c.map === id)),
    furthest = listed.findLastIndex((id) => progress.done[id]);
  return inOrder(maps).filter((id) => !listed.includes(id) || listed.indexOf(id) <= furthest + 1);
}
/** The equipment that completed missions have given, whatever the grade. */
export const unlocked = (progress: Completed): Unlock[] =>
  CAMPAIGN.flatMap((c) => (progress.done[c.map] ? c.gives : []));

// ---- The record of what has been completed
export const noProgress = (): Completed => ({ v: 1, done: {} });
/** A higher score is better, and with the same score, fewer turns. */
export const better = (a: Best, b: Best | undefined) =>
  !b || a.score > b.score || (a.score === b.score && a.turns < b.turns);
/** Everything completed in either, with the best of both. Nothing is ever lost by it. */
export function merge(a: Completed, b: Completed): Completed {
  const done = { ...a.done };
  for (const [map, best] of Object.entries(b.done))
    if (better(best, Object.hasOwn(done, map) ? done[map] : undefined)) done[map] = best;
  return { v: 1, done };
}
/** Reads a record that may come from anywhere, and keeps what makes sense. Maps this version does not know are kept too,
    so a file from a newer version loses nothing. Returns null when it is no record at all. */
export function readProgress(raw: unknown): Completed | null {
  const done = (raw as Completed | null)?.done;
  if (!done || typeof done !== 'object' || Array.isArray(done)) return null;
  return {
    v: 1,
    done: Object.fromEntries(
      Object.entries(done).flatMap(([map, best]) => {
        const { score, turns } = (best || {}) as Partial<Best>;
        return /^[a-z][\w-]{0,30}$/.test(map) &&
          Number.isInteger(score) &&
          score! >= 0 &&
          // Optional goals add to the 100
          score! <= 1000 &&
          Number.isInteger(turns) &&
          turns! > 0
          ? [[map, { score: score!, turns: turns! }]]
          : [];
      }),
    ),
  };
}

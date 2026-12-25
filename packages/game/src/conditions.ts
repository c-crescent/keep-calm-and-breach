/* What is special about a map, in words for the player: loud music, footsteps that carry, a clock, someone watching from
   outside. All of it comes from the map's own data, so a new map has nothing to add here. It says only what the team knows. */
import type { GameMap, TeamView } from '@kcb/rules';
import { D } from './story.ts';

export interface Condition {
  id: 'music' | 'footsteps' | 'clock' | 'watcher';
  /** SVG paths for a box of 24 by 24, drawn as lines. */
  icon: string;
  /** Two or three words. They change with the state. */
  label: string;
  /** What it means now, in about 24 characters. */
  short: string;
  /** One sentence on what it means. */
  text: string;
  /** low: the clock is running out. */
  state: 'on' | 'off' | 'low';
}
/** Paths for each icon, in a box of 24 by 24. */
export const ICON = {
  music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3a3 3 0 0 1 3 3M20 16a3 3 0 1 1-3-3a3 3 0 0 1 3 3',
  muted: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3a3 3 0 0 1 3 3M20 16a3 3 0 1 1-3-3a3 3 0 0 1 3 3M3 3l18 18',
  footsteps:
    'M7 4c2 0 3 2 3 4s-1 4-2.5 4S5 10 5 8s.5-4 2-4M5.5 15h4M16 9c2 0 3 2 3 4s-1 4-2.5 4S14 15 14 13s.5-4 2-4M14.5 20h4',
  clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 7v5l3.5 2',
  watcher: 'M2 12q10-12 20 0q-10 12-20 0M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6',
};
export const icon = (paths: string, size = 20) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths}"/></svg>`;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** M: the map. view: the mission as it stands, or nothing before it starts. */
export function conditions(M: GameMap, view?: TeamView): Condition[] {
  const list: Condition[] = [];
  if (M.WOUNDED) {
    const c = view?.clock,
      turns = c ? Math.max(0, c.last - (view?.turn || 1) + 1) : M.WOUNDED.turns,
      // As in "the nurse"
      them = D.wounded!;
    list.push({
      id: 'clock',
      icon: ICON.clock,
      label:
        c?.end === 'safe'
          ? `${cap(them)} is safe`
          : c?.end === 'dead'
            ? `${cap(them)} died`
            : `${cap(them)} is wounded`,
      short: c?.end ? 'Clock stopped' : 'Dies when time runs out',
      text: c?.end
        ? 'The clock has stopped.'
        : `Reach ${them} and treat the wound within ${view ? 'the time left' : `${(turns * 5) / 60} minutes`}, or ${them} dies.`,
      state: c?.end ? 'off' : turns <= 12 ? 'low' : 'on',
    });
  }
  if (M.MUSIC) {
    const cut = view?.music === 'cut';
    list.push({
      id: 'music',
      icon: cut ? ICON.muted : ICON.music,
      label: cut ? 'Music cut' : 'Loud music',
      short: cut ? 'Footsteps can be heard' : 'Nobody hears footsteps',
      text: cut
        ? 'Footsteps can be heard again, yours and theirs. Listening at doors works.'
        : 'Nobody hears footsteps, and listening at doors is useless, until someone cuts it at the decks. Everyone will notice when it stops.',
      state: cut ? 'off' : 'on',
    });
  }
  if (M.CARRY > 1)
    list.push({
      id: 'footsteps',
      icon: ICON.footsteps,
      label: 'Footsteps carry',
      short: 'Walking is heard far away',
      text: 'It is so quiet that walking is heard from much further away, yours and theirs. Crouching stays silent.',
      state: 'on',
    });
  for (const w of M.WATCHERS)
    list.push({
      id: 'watcher',
      icon: ICON.watcher,
      label: w.name,
      short: 'Reports who it sees',
      text: 'Reports who it sees through the windows and open doors. It never shoots.',
      state: 'on',
    });
  return list;
}

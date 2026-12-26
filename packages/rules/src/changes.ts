/* What is different about a familiar place in a run of One Last Job: a door walled up, another knocked through, one way
   in closed and now and then a power cut. Only the maps that list their doors (CHANGES) are changed. */
import { hash } from './random.ts';
import type { Changes, MapData, Spawns } from './types.ts';

/** The changes for this mission, always the same for the same seed. Undefined for a map that does not change. */
export function drawChanges({ id, CHANGES, SPAWNS }: MapData, seed: number): Changes | undefined {
  if (!CHANGES) return;
  const draw = (what: string, many: number) => hash(seed, 'change', id, what) % many,
    { walls, doors = [] } = CHANGES;
  return {
    walled: walls[draw('wall', walls.length)],
    ...(doors.length ? { opened: doors[draw('door', doors.length)] } : {}),
    shut: draw('way', SPAWNS.squad.length),
    ...(draw('power', 3) ? {} : { dark: true }),
  };
}

/** The map with these changes made. The map itself when there are none. A closed way in stays in its place in the list,
    so that the numbers of the others do not move. */
export function changedMap(data: MapData, changes?: Changes): MapData {
  if (!changes) return data;
  const { walled, opened, shut } = changes;
  return {
    ...data,
    CHANGED: changes,
    DOORS: [
      ...data.DOORS.filter((d) => d[3] !== walled),
      ...(opened ? [[...opened, 'door'] satisfies MapData['DOORS'][number]] : []),
    ],
    SPAWNS: {
      ...data.SPAWNS,
      squad: data.SPAWNS.squad.map((s, i) => (i === shut ? { ...s, closed: true } : s)),
    },
  };
}

/** The way in asked for, or the first one that is open. */
export const openWay = ({ SPAWNS: { squad } }: { SPAWNS: Spawns }, wanted: number) =>
  squad[wanted] && !squad[wanted].closed ? wanted : squad.findIndex((s) => !s.closed);

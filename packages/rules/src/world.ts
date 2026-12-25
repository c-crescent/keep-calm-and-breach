/* One map and everything that follows from it: distances, sight and walking. Built once and shared by every mission on it. */
import { createCoverage } from './coverage.ts';
import type { GameMap } from './map.ts';
import { createPaths } from './paths.ts';
import { createSight } from './sight.ts';
import { createTables } from './tables.ts';

export type Tables = ReturnType<typeof createTables>;
export type Sight = ReturnType<typeof createSight>;
export type Paths = ReturnType<typeof createPaths>;
export type World = Tables & Sight & Paths & ReturnType<typeof createCoverage>;

export function createWorld(map: GameMap): World {
  const tables = createTables(map),
    sight = createSight(tables),
    paths = createPaths(tables),
    base = { ...tables, ...sight, ...paths };
  return { ...base, ...createCoverage(base) };
}

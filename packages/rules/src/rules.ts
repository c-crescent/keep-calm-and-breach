/* The rules for one map, put together. The host and the screen each build one from the same map. */
import { createCommands } from './commands.ts';
import { createMission } from './mission.ts';
import { createMap } from './map.ts';
import { createTurns } from './turn/index.ts';
import type { MapData } from './types.ts';
import { createWorld } from './world.ts';

export type Rules = ReturnType<typeof createRules>;
export function createRules(data: MapData) {
  const world = createWorld(createMap(data)),
    commands = createCommands(world);
  return { ...world, ...commands, ...createMission(world), ...createTurns(world, commands) };
}

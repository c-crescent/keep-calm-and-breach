/* A mountain lodge, snowed in. Nobody can get up the road, and nobody can leave. See house.ts for how a map is written.
   Downstairs, big rooms in a crooked line around a fireplace, and a sauna cabin on its own out in the snow. Upstairs, one
   very long corridor with bedrooms off it. There is nothing here to cover a sound: footsteps carry further. */
import type { MapData } from '../types.ts';

export const lodge: MapData = {
  id: 'lodge',
  W: 45,
  H: 29,
  // prettier-ignore
  SHELL: [[0, 14, 7, 16, 17], [0, 2, 11, 13, 13], [0, 29, 6, 13, 12], [0, 32, 20, 9, 7], [1, 2, 12, 28, 4], [1, 14, 7, 16, 7], [1, 2, 14, 12, 10], [1, 26, 14, 4, 6], [1, 29, 7, 13, 11]],
  // prettier-ignore
  ROOMS: [
    [0, 'Great room', 15, 12, 11, 11], [0, 'Great room', 26, 12, 3, 3], [0, 'Great room', 26, 17, 3, 6], [0, 'Dining room', 15, 8, 8, 3], [0, 'Pantry', 24, 8, 5, 3],
    [0, 'Kitchen', 8, 12, 6, 5], [0, 'Larder', 3, 12, 4, 3], [0, 'Games room', 3, 18, 11, 5],
    [0, 'Gun room', 30, 7, 4, 4], [0, 'Boot room', 30, 12, 4, 5], [0, 'Snowcat shed', 35, 7, 6, 10], [0, 'Changing cabin', 33, 21, 3, 5], [0, 'Sauna', 37, 21, 3, 5],
    [1, 'Long corridor', 3, 13, 31, 2], [1, 'Twin room', 15, 8, 4, 4], [1, 'Bathroom', 20, 8, 3, 4], [1, 'Pine room', 24, 8, 5, 4],
    [1, 'Bunk room', 5, 16, 8, 7], [1, 'Study', 30, 8, 4, 4], [1, "Owners' room", 35, 8, 6, 9], [1, 'Balcony', 30, 16, 4, 2]],
  CARRY: 1.75,
  // prettier-ignore
  DOORS: [
    [0, 21, 23, 'Front door', 'outside'], [0, 2, 21, 'Games room door', 'outside'], [0, 41, 11, 'Shed door', 'outside'], [0, 31, 17, 'Boot room door', 'outside'], [0, 34, 20, 'Cabin door', 'outside'],
    [0, 18, 11, 'Great room to dining room', 'door'], [0, 25, 11, 'Great room to pantry', 'door'], [0, 23, 9, 'Dining room to pantry', 'door'],
    [0, 14, 14, 'Great room to kitchen', 'door'], [0, 14, 20, 'Great room to games room', 'arch'], [0, 7, 13, 'Kitchen to larder', 'door'], [0, 10, 17, 'Kitchen to games room', 'door'],
    [0, 29, 9, 'Pantry to gun room', 'door'], [0, 29, 13, 'Great room to boot room', 'door'], [0, 32, 11, 'Boot room to gun room', 'door'], [0, 34, 8, 'Gun room to shed', 'door'], [0, 34, 15, 'Boot room to shed', 'door'], [0, 36, 23, 'Changing cabin to sauna', 'door'],
    [1, 16, 12, 'Corridor to twin room', 'door'], [1, 21, 12, 'Corridor to bathroom', 'door'], [1, 26, 12, 'Corridor to pine room', 'door'], [1, 23, 10, 'Pine room to bathroom', 'door'], [1, 9, 15, 'Corridor to bunk room', 'door'],
    [1, 31, 12, 'Corridor to study', 'door'], [1, 34, 10, "Study to owners' room", 'door'], [1, 34, 14, "Corridor to owners' room", 'door'], [1, 32, 15, 'Corridor to balcony', 'door']],
  STAIRS: [
    { name: 'Main stairs', x: [27, 28], low: [18, 17], high: [16, 15], up: -1 },
    { name: 'Games room stairs', x: [3], low: [18, 17], high: [16, 15], up: -1 },
  ],
  HARD: ['counter', 'cabinet', 'stove', 'billiard', 'piano', 'snowcat', 'logs', 'wardrobe', 'crates', 'planter'],
  TALL: ['hearth', 'shelf', 'rail'],
  // prettier-ignore
  FURNITURE: [
    [0, 'hearth', 20, 16, 2, 2], [0, 'sofa', 18, 19, 3, 1], [0, 'sofa', 24, 16, 1, 2], [0, 'table', 17, 16, 1, 2], [0, 'piano', 15, 22, 2, 1], [0, 'cabinet', 21, 12, 2, 1], [0, 'logs', 24, 22, 2, 1], [0, 'sofa', 15, 17, 1, 2],
    [0, 'table', 17, 9, 4, 1], [0, 'cabinet', 15, 8, 1, 2], [0, 'shelf', 26, 8, 3, 1], [0, 'crates', 27, 10, 2, 1],
    [0, 'counter', 10, 14, 2, 1], [0, 'stove', 10, 12, 2, 1], [0, 'counter', 12, 12, 2, 1], [0, 'cabinet', 8, 16, 1, 1], [0, 'shelf', 4, 12, 2, 1], [0, 'crates', 3, 14, 1, 1],
    [0, 'billiard', 7, 19, 4, 2], [0, 'sofa', 4, 22, 3, 1], [0, 'cabinet', 12, 22, 2, 1],
    [0, 'cabinet', 30, 7, 3, 1], [0, 'table', 31, 9, 2, 1], [0, 'rail', 33, 12, 1, 2], [0, 'seats', 30, 15, 1, 2],
    [0, 'snowcat', 37, 9, 2, 4], [0, 'logs', 35, 13, 1, 1], [0, 'cabinet', 36, 16, 3, 1], [0, 'crates', 40, 7, 1, 2], [0, 'logs', 40, 14, 1, 2],
    [0, 'seats', 33, 25, 2, 1], [0, 'stove', 39, 21, 1, 1], [0, 'bench', 37, 25, 3, 1], [0, 'bench', 39, 23, 1, 2],
    [1, 'cabinet', 12, 13, 1, 1], [1, 'seats', 20, 14, 2, 1], [1, 'planter', 24, 13, 1, 1],
    [1, 'bed', 15, 8, 1, 2], [1, 'bed', 18, 8, 1, 2], [1, 'bath', 21, 8, 2, 1], [1, 'bed', 26, 8, 2, 2], [1, 'wardrobe', 24, 11, 1, 1],
    [1, 'bed', 5, 17, 1, 2], [1, 'bed', 5, 20, 1, 2], [1, 'bed', 12, 17, 1, 2], [1, 'bed', 12, 20, 1, 2], [1, 'wardrobe', 7, 22, 3, 1], [1, 'table', 8, 19, 2, 1],
    [1, 'desk', 32, 9, 1, 2], [1, 'shelf', 30, 8, 2, 1], [1, 'bed', 38, 11, 3, 2], [1, 'wardrobe', 36, 8, 3, 1], [1, 'sofa', 36, 16, 2, 1], [1, 'cabinet', 40, 15, 1, 2]],
  // prettier-ignore
  SPAWNS: {
    squad: [{ name: 'Front track', face: [0, -1], at: [[0, 21, 26], [0, 20, 26], [0, 19, 26], [0, 22, 26], [0, 23, 26]] }, { name: 'Tree line', face: [1, 0], at: [[0, 0, 21], [0, 0, 20], [0, 0, 19], [0, 0, 22], [0, 0, 23]] }, { name: 'Shed side', face: [-1, 0], at: [[0, 43, 11], [0, 43, 10], [0, 43, 9], [0, 43, 12], [0, 43, 13]] }],
    leader: [[1, 37, 14], [1, 32, 8], [1, 28, 10], [0, 35, 22]],
    count: [8, 10],
    hostages: 5,
    suspects: [[0, 17, 14], [0, 23, 19], [0, 27, 13], [0, 20, 21], [0, 16, 8], [0, 27, 9], [0, 12, 15], [0, 5, 13], [0, 6, 21], [0, 13, 18], [0, 33, 10], [0, 32, 16], [0, 40, 12], [0, 36, 15], [0, 38, 23], [1, 11, 13], [1, 22, 13], [1, 33, 13], [1, 17, 10], [1, 10, 21], [1, 7, 17], [1, 25, 9], [1, 31, 10], [1, 39, 9]],
    civilians: [[0, 19, 15], [0, 23, 16], [0, 21, 10], [0, 24, 10], [0, 9, 13], [0, 3, 13], [0, 12, 21], [0, 30, 10], [0, 35, 7], [0, 38, 21], [1, 16, 8], [1, 22, 10], [1, 28, 11], [1, 6, 19], [1, 11, 19], [1, 33, 11], [1, 40, 13], [1, 35, 16]] },
  // prettier-ignore
  GOALS: [{ kind: 'evidence', name: 'the missing rifle', optional: true, at: [[0, 12, 22], [0, 24, 22], [0, 11, 14], [0, 30, 15], [0, 37, 16], [0, 33, 25], [1, 7, 22], [1, 32, 9], [1, 38, 12]] }],
};

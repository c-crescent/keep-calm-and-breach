/* A police training house at night. Armed men walked into an exercise in which nobody carried live rounds. See house.ts for
   how a map is written. Three blocks set corner to corner, full of plywood partitions that people train between: many
   corners, and hardly a view longer than a few steps. The doors are thin too, all but those of the armoury. */
import type { MapData } from '../types.ts';

export const training: MapData = {
  id: 'training',
  W: 46,
  H: 29,
  THIN: true,
  // The desk of the observation room, from where instructors run an exercise
  RELEASE: [1, 7, 12],
  // prettier-ignore
  SHELL: [[0, 2, 8, 16, 18], [0, 17, 3, 16, 19], [0, 32, 10, 12, 16],
    [1, 6, 8, 12, 13], [1, 17, 3, 16, 19], [1, 32, 10, 10, 12]],
  // prettier-ignore
  ROOMS: [
    [0, 'Reception', 3, 18, 5, 7], [0, 'Reception', 8, 21, 2, 4], [0, 'Classroom', 3, 9, 6, 5], [0, 'Kit store', 10, 9, 7, 3], [0, 'Kit store', 13, 12, 4, 2],
    [0, 'Back corridor', 10, 13, 2, 2], [0, 'Back corridor', 3, 15, 9, 2], [0, 'Back corridor', 9, 17, 2, 3], [0, 'Changing room', 13, 15, 4, 5], [0, 'Changing room', 11, 20, 6, 5],
    [0, 'Mock living room', 18, 4, 6, 4], [0, 'Mock living room', 18, 8, 3, 2], [0, 'Mock kitchen', 25, 4, 7, 3], [0, 'Mock kitchen', 29, 7, 3, 3],
    [0, 'Mock hallway', 25, 8, 3, 3], [0, 'Mock hallway', 22, 9, 3, 2], [0, 'Mock hallway', 22, 11, 2, 7], [0, 'Mock hallway', 24, 16, 4, 2],
    [0, 'Mock bedroom', 18, 11, 3, 7], [0, 'Service passage', 18, 19, 6, 2], [0, 'Mock shop', 29, 11, 3, 10], [0, 'Mock shop', 25, 19, 4, 2],
    [0, 'Back stairs', 33, 11, 4, 2], [0, 'Back stairs', 35, 13, 2, 4], [0, 'Back stairs', 33, 17, 4, 2], [0, 'Armoury', 38, 11, 5, 4], [0, 'Workshop', 38, 16, 5, 3], [0, 'Vehicle bay', 33, 20, 10, 5],
    [1, 'Observation room', 7, 9, 3, 7], [1, 'Canteen', 11, 9, 6, 4], [1, 'Canteen', 14, 13, 3, 3], [1, 'Lecture room', 7, 17, 10, 3], [1, 'Lecture room', 11, 14, 2, 3],
    [1, 'Props store', 18, 4, 5, 3], [1, 'Props store', 18, 7, 3, 4], [1, 'Briefing room', 24, 4, 8, 4], [1, 'Briefing room', 29, 8, 3, 3], [1, 'Landing', 22, 9, 6, 3], [1, 'Landing', 22, 12, 2, 5],
    [1, "Instructors' office", 18, 12, 3, 9], [1, "Instructors' office", 21, 18, 3, 3], [1, 'Simulator', 25, 17, 7, 4], [1, 'Simulator', 28, 12, 4, 5],
    [1, 'Upper back landing', 33, 17, 4, 4], [1, 'Gym', 36, 11, 5, 5], [1, 'Gym', 38, 16, 3, 5]],
  // prettier-ignore
  DOORS: [
    [0, 6, 25, 'Front door', 'outside'], [0, 28, 3, 'Yard door', 'outside'], [0, 43, 22, 'Vehicle bay shutter', 'outside'], [0, 2, 16, 'Fire exit', 'outside'],
    [0, 5, 17, 'Reception to back corridor', 'door'], [0, 8, 19, 'Reception to corridor end', 'door'], [0, 10, 23, 'Reception to changing room', 'door'], [0, 6, 14, 'Corridor to classroom', 'door'], [0, 12, 13, 'Corridor to kit store', 'door'], [0, 12, 16, 'Corridor to changing room', 'door'],
    [0, 17, 12, 'Kit store to mock bedroom', 'door'], [0, 17, 19, 'Changing room to service passage', 'door'],
    [0, 22, 8, 'Mock living room to hallway', 'door'], [0, 19, 10, 'Mock living room to bedroom', 'door'], [0, 26, 7, 'Mock kitchen to hallway', 'door'], [0, 30, 10, 'Mock kitchen to shop', 'door'], [0, 21, 15, 'Mock bedroom to hallway', 'door'],
    [0, 19, 18, 'Mock bedroom to service passage', 'door'], [0, 23, 18, 'Mock hallway to service passage', 'door'], [0, 28, 16, 'Mock hallway to shop', 'door'], [0, 24, 20, 'Service passage to mock shop', 'door'],
    [0, 32, 12, 'Mock shop to back stairs', 'door'], [0, 32, 20, 'Mock shop to vehicle bay', 'door'], [0, 37, 12, 'Back stairs to armoury', 'steel'], [0, 37, 17, 'Back stairs to workshop', 'door'], [0, 40, 15, 'Workshop to armoury', 'steel'], [0, 35, 19, 'Back stairs to vehicle bay', 'door'], [0, 41, 19, 'Workshop to vehicle bay', 'door'],
    [1, 10, 11, 'Canteen to observation room', 'door'], [1, 8, 16, 'Observation room to lecture room', 'door'], [1, 15, 16, 'Canteen to lecture room', 'door'], [1, 17, 10, 'Canteen to props store', 'door'], [1, 17, 18, 'Lecture room to office', 'door'],
    [1, 23, 5, 'Props store to briefing room', 'door'], [1, 21, 10, 'Landing to props store', 'door'], [1, 25, 8, 'Landing to briefing room', 'door'], [1, 28, 9, 'Landing to back of briefing room', 'door'], [1, 21, 14, "Landing to instructors' office", 'door'],
    [1, 30, 11, 'Briefing room to simulator', 'door'], [1, 24, 19, 'Office to simulator', 'door'], [1, 32, 18, 'Simulator to back landing', 'door'], [1, 37, 19, 'Back landing to gym', 'door'], [1, 36, 16, 'Back landing to gym, far end', 'door']],
  STAIRS: [
    { name: 'Practice stairs', x: [25, 26], low: [15, 14], high: [13, 12], up: -1 },
    { name: 'Back stairs', x: [33, 34], low: [13, 14], high: [15, 16], up: 1 },
  ],
  HARD: ['counter', 'cabinet', 'crates', 'wardrobe', 'planter', 'safe', 'tyres', 'car'],
  TALL: ['panel', 'shelf', 'locker', 'rack'],
  // prettier-ignore
  FURNITURE: [
    [0, 'counter', 5, 21, 2, 1], [0, 'seats', 3, 23, 1, 2], [0, 'planter', 9, 24, 1, 1], [0, 'cabinet', 3, 9, 2, 1], [0, 'table', 4, 11, 3, 1], [0, 'panel', 7, 11, 1, 1],
    [0, 'shelf', 12, 10, 3, 1], [0, 'locker', 16, 9, 1, 2], [0, 'crates', 15, 13, 1, 1], [0, 'locker', 8, 15, 1, 1], [0, 'locker', 14, 17, 2, 1], [0, 'locker', 15, 20, 1, 3], [0, 'bench', 13, 21, 1, 2],
    [0, 'cabinet', 18, 4, 2, 1], [0, 'sofa', 19, 6, 2, 1], [0, 'panel', 22, 5, 1, 2], [0, 'table', 20, 8, 1, 1], [0, 'counter', 25, 4, 2, 1], [0, 'counter', 31, 5, 1, 3], [0, 'panel', 29, 6, 1, 1],
    [0, 'panel', 24, 9, 1, 1], [0, 'panel', 22, 13, 1, 1], [0, 'bed', 18, 13, 2, 2], [0, 'wardrobe', 20, 11, 1, 1], [0, 'panel', 18, 16, 1, 1], [0, 'tyres', 20, 19, 1, 1],
    [0, 'shelf', 30, 13, 1, 2], [0, 'shelf', 31, 15, 1, 1], [0, 'counter', 29, 18, 2, 1], [0, 'panel', 27, 19, 1, 1], [0, 'panel', 29, 20, 1, 1],
    [0, 'panel', 35, 14, 1, 1], [0, 'locker', 40, 11, 1, 2], [0, 'safe', 42, 11, 1, 1], [0, 'counter', 42, 13, 1, 2], [0, 'counter', 40, 17, 2, 1], [0, 'crates', 42, 16, 1, 1],
    [0, 'car', 35, 23, 4, 2], [0, 'tyres', 40, 20, 1, 1], [0, 'tyres', 39, 24, 2, 1], [0, 'crates', 33, 24, 2, 1],
    [1, 'counter', 7, 12, 1, 2], [1, 'locker', 9, 13, 1, 1], [1, 'counter', 14, 9, 3, 1], [1, 'table', 12, 10, 2, 1], [1, 'panel', 14, 12, 1, 1], [1, 'seats', 9, 19, 3, 1], [1, 'panel', 13, 18, 1, 1], [1, 'cabinet', 12, 14, 1, 1], [1, 'desk', 7, 18, 1, 2],
    [1, 'panel', 20, 4, 1, 2], [1, 'crates', 18, 7, 1, 2], [1, 'tyres', 20, 8, 1, 1], [1, 'table', 26, 5, 2, 2], [1, 'seats', 29, 4, 1, 2], [1, 'panel', 30, 7, 1, 1], [1, 'planter', 24, 11, 1, 1], [1, 'locker', 23, 13, 1, 1],
    [1, 'desk', 18, 14, 1, 2], [1, 'desk', 21, 20, 2, 1], [1, 'cabinet', 20, 12, 1, 1], [1, 'panel', 19, 17, 1, 1], [1, 'rack', 29, 14, 1, 2], [1, 'panel', 27, 18, 1, 2], [1, 'table', 30, 19, 1, 1],
    [1, 'bench', 33, 20, 2, 1], [1, 'table', 38, 13, 2, 1], [1, 'locker', 40, 11, 1, 2], [1, 'panel', 38, 16, 1, 1], [1, 'tyres', 40, 19, 1, 2]],
  // prettier-ignore
  SPAWNS: {
    squad: [{ name: 'Front path', face: [0, -1], at: [[0, 6, 27], [0, 5, 27], [0, 4, 27], [0, 7, 27], [0, 8, 27]] }, { name: 'Training yard', face: [0, 1], at: [[0, 28, 1], [0, 27, 1], [0, 26, 1], [0, 29, 1], [0, 30, 1]] }, { name: 'Vehicle ramp', face: [-1, 0], at: [[0, 45, 22], [0, 45, 21], [0, 45, 20], [0, 45, 23], [0, 45, 24]] }],
    leader: [[1, 8, 10], [1, 39, 11], [0, 41, 12], [1, 19, 20]],
    count: [13, 14],
    hostages: 10,
    suspects: [[0, 22, 4], [0, 18, 9], [0, 30, 4], [0, 29, 8], [0, 25, 8], [0, 26, 16], [0, 22, 17], [0, 7, 9], [0, 8, 13], [0, 10, 9], [0, 14, 13], [0, 18, 15], [0, 29, 13], [0, 25, 19], [0, 36, 14], [0, 33, 11], [0, 38, 14], [0, 4, 15], [0, 10, 13], [0, 11, 21], [0, 13, 15], [0, 38, 16], [0, 9, 21], [0, 3, 18], [0, 37, 20], [0, 33, 22], [0, 42, 24], [1, 18, 4], [1, 20, 7], [1, 30, 4], [1, 29, 8], [1, 8, 14], [1, 14, 15], [1, 13, 12], [1, 22, 16], [1, 27, 11], [1, 36, 12], [1, 40, 13], [1, 23, 20], [1, 20, 13], [1, 28, 12], [1, 25, 17], [1, 11, 14], [1, 16, 17], [1, 33, 17]],
    civilians: [[0, 18, 5], [0, 25, 5], [0, 22, 11], [0, 3, 12], [0, 15, 9], [0, 18, 11], [0, 31, 14], [0, 33, 18], [0, 38, 11], [0, 16, 21], [0, 13, 24], [0, 42, 17], [0, 4, 24], [0, 18, 20], [0, 42, 20], [1, 22, 4], [1, 27, 7], [1, 9, 12], [1, 16, 12], [1, 39, 19], [1, 40, 15], [1, 18, 16], [1, 31, 15], [1, 28, 15], [1, 11, 18], [1, 36, 20]] },
  // prettier-ignore
  GOALS: [{ kind: 'arrest', name: 'Carl Voss', who: 'leader', optional: true }, { kind: 'evidence', name: 'the marked rota', optional: true, at: [[0, 5, 11], [0, 19, 4], [0, 30, 18], [0, 41, 17], [1, 12, 10], [1, 26, 6], [1, 18, 15], [1, 30, 19]] }],
};

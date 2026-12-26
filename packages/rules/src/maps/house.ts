/* The two-storey house, as data. 1 tile = 1 m. f = floor (0 ground, 1 upstairs). Both floors share one grid,
   so (x, y) upstairs is directly above (x, y) downstairs. Anything inside the footprint that is not listed is wall.
   Safe to edit by hand, then run  npm test  from the top folder. */
import type { MapData } from '../types.ts';

export const house: MapData = {
  id: 'house',
  W: 26,
  H: 19,
  // Outside walls included; the rest is garden and drive. [floor, x, y, w, h]
  // prettier-ignore
  SHELL: [[0, 2, 2, 22, 15], [1, 2, 2, 22, 15]],
  // [floor, name, x, y, w, h]. A room may be made of several rectangles.
  // prettier-ignore
  ROOMS: [
    [0, 'Dining room', 3, 3, 7, 5], [0, 'Kitchen', 11, 3, 8, 4], [0, 'Utility', 20, 3, 3, 2], [0, 'Utility', 20, 5, 1, 2],
    [0, 'Living room', 3, 9, 7, 7], [0, 'Hall', 11, 8, 2, 4], [0, 'Hall', 11, 12, 5, 4], [0, 'Cupboard', 14, 8, 2, 1],
    [0, 'Study', 17, 8, 5, 3], [0, 'Study', 22, 9, 1, 2], [0, 'Garage', 17, 12, 6, 4],
    [1, 'Main bedroom', 3, 3, 7, 6], [1, 'Bathroom', 11, 3, 5, 2], [1, 'Landing', 11, 6, 5, 2], [1, 'Landing', 11, 8, 2, 5], [1, 'Landing', 13, 10, 1, 3], [1, 'Landing', 14, 12, 2, 1],
    [1, 'Small bedroom', 17, 3, 4, 5], [1, 'Back passage', 17, 9, 6, 2], [1, 'Teen bedroom', 3, 10, 7, 6], [1, 'Box room', 11, 14, 5, 2], [1, 'Spare bedroom', 17, 12, 6, 4]],
  // [floor, x, y, name, kind]. kind: door, arch (always open), outside (a way in)
  // prettier-ignore
  DOORS: [
    [0, 14, 16, 'Front door', 'outside'], [0, 14, 2, 'Kitchen back door', 'outside'], [0, 23, 14, 'Garage side door', 'outside'],
    [0, 10, 12, 'Hall to living room', 'door'], [0, 6, 8, 'Living room arch', 'arch'], [0, 10, 5, 'Dining room to kitchen', 'door'], [0, 12, 7, 'Hall to kitchen', 'door'],
    [0, 13, 8, 'Cupboard under the stairs', 'door'], [0, 16, 13, 'Hall to garage', 'door'], [0, 18, 11, 'Garage to study', 'door'], [0, 20, 7, 'Study to utility', 'door'], [0, 19, 4, 'Kitchen to utility', 'door'],
    [1, 10, 7, 'Landing to main bedroom', 'door'], [1, 10, 4, 'Main bedroom to bathroom', 'door'], [1, 13, 5, 'Landing to bathroom', 'door'], [1, 10, 12, 'Landing to teen bedroom', 'door'], [1, 12, 13, 'Landing to box room', 'door'],
    [1, 16, 6, 'Landing to small bedroom', 'door'], [1, 19, 8, 'Small bedroom to back passage', 'door'], [1, 20, 11, 'Back passage to spare bedroom', 'door'], [1, 16, 12, 'Landing to spare bedroom', 'door']],
  // low = steps on the ground floor, high = steps upstairs. You change floor between low and high.
  // up = direction of travel going up.
  STAIRS: [
    { name: 'Main stairs', x: [14, 15], low: [11, 10], high: [9, 8], up: -1 },
    { name: 'Back stairs', x: [22], low: [5, 6], high: [7, 8], up: 1 },
  ],
  // Furniture that gives strong cover. The rest is light cover that can be shot through. Nobody can stand on either.
  CHANGES: {
    walls: ['Dining room to kitchen', 'Hall to garage'],
    doors: [
      [1, 10, 14, 'Teen bedroom to box room'],
      [1, 16, 15, 'Box room to spare bedroom'],
    ],
  },
  HARD: ['cabinet', 'counter', 'car', 'boxes', 'wardrobe'],
  // [floor, kind, x, y, w, h]
  // prettier-ignore
  FURNITURE: [
    [0, 'table', 5, 4, 3, 2], [0, 'cabinet', 3, 3, 1, 3], [0, 'counter', 16, 3, 3, 1], [0, 'counter', 11, 3, 2, 1], [0, 'counter', 14, 5, 3, 1], [0, 'counter', 20, 3, 1, 1],
    [0, 'sofa', 5, 12, 3, 1], [0, 'cabinet', 3, 10, 1, 3], [0, 'sofa', 8, 10, 1, 1], [0, 'cabinet', 7, 15, 3, 1], [0, 'table', 11, 14, 1, 1],
    [0, 'cabinet', 17, 8, 2, 1], [0, 'table', 21, 10, 2, 1], [0, 'car', 18, 14, 4, 2], [0, 'counter', 21, 12, 2, 1],
    [1, 'bed', 4, 4, 2, 3], [1, 'wardrobe', 7, 8, 2, 1], [1, 'table', 3, 8, 1, 1], [1, 'bath', 14, 3, 2, 1], [1, 'bed', 3, 14, 3, 2], [1, 'wardrobe', 3, 10, 1, 2], [1, 'table', 8, 15, 2, 1],
    [1, 'bed', 17, 3, 1, 2], [1, 'wardrobe', 20, 3, 1, 2], [1, 'boxes', 13, 14, 2, 1], [1, 'bed', 18, 14, 2, 2], [1, 'wardrobe', 22, 12, 1, 2]],
  // A mission draws from these lists, so positions differ on each attempt. [floor, x, y]
  // count = suspects, leader included. The briefing says 3 to 5, so the player can't be sure.
  // prettier-ignore
  SPAWNS: {
    squad: [{ name: 'Front drive', face: [0, -1], at: [[0, 13, 18], [0, 12, 18], [0, 11, 18], [0, 15, 18], [0, 16, 18]] }, { name: 'Back garden', face: [0, 1], at: [[0, 14, 0], [0, 13, 0], [0, 12, 0], [0, 15, 0], [0, 16, 0]] }, { name: 'Garage side', face: [-1, 0], at: [[0, 25, 13], [0, 25, 12], [0, 25, 11], [0, 25, 15], [0, 25, 16]] }],
    leader: [[1, 15, 15], [1, 6, 8], [1, 21, 15], [1, 4, 12]],
    count: [4, 5],
    hostages: 3,
    suspects: [[0, 4, 14], [0, 8, 9], [0, 8, 7], [0, 4, 7], [0, 17, 5], [0, 12, 4], [0, 12, 10], [0, 17, 15], [0, 22, 13], [0, 21, 8], [0, 19, 10], [1, 11, 7], [1, 12, 11], [1, 15, 6], [1, 19, 10], [1, 18, 7], [1, 7, 13], [1, 8, 5]],
    civilians: [[0, 3, 7], [0, 15, 8], [0, 17, 6], [0, 9, 14], [0, 17, 9], [1, 3, 7], [1, 11, 3], [1, 7, 15], [1, 18, 3], [1, 17, 15], [1, 11, 15], [1, 22, 15]] },
  // prettier-ignore
  GOALS: [{ kind: 'arrest', name: 'Martin Kell', who: 'leader', optional: true }],
};

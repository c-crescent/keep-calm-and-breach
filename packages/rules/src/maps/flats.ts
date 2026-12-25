/* An apartment block after midnight. A gang has taken over the top floor, barricaded the corridor and knocked holes
   through the walls between the flats. See house.ts for how a map is written. On the ground, two separate blocks with
   an open passage between them. Upstairs, one floor bridges both, but the corridor is shut halfway: the only ways past
   the barricade lead through people's homes. */
import type { MapData } from '../types.ts';

export const flats: MapData = {
  id: 'flats',
  W: 47,
  H: 28,
  THIN: true,
  // prettier-ignore
  SHELL: [[0, 2, 6, 18, 19], [0, 25, 2, 19, 17],
    [1, 7, 12, 37, 4], [1, 7, 4, 14, 9], [1, 20, 6, 14, 7], [1, 23, 3, 6, 4], [1, 33, 5, 8, 8], [1, 40, 8, 4, 5],
    [1, 8, 15, 9, 7], [1, 2, 15, 7, 9], [1, 16, 15, 4, 5], [1, 19, 15, 10, 7], [1, 19, 21, 7, 5], [1, 28, 15, 6, 5], [1, 33, 15, 8, 7]],
  // prettier-ignore
  ROOMS: [
    [0, 'Entrance hall', 11, 17, 8, 7], [0, "Caretaker's office", 3, 20, 7, 4], [0, 'Laundry', 3, 12, 7, 7], [0, 'Bike store', 3, 7, 5, 4],
    [0, 'Flat 1 living room', 11, 12, 8, 4], [0, 'Flat 1 kitchen', 9, 7, 4, 4], [0, 'Flat 1 bedroom', 14, 7, 5, 4],
    [0, 'Back hall', 38, 3, 5, 8], [0, 'Bin store', 38, 12, 5, 6], [0, 'Flat 2 living room', 31, 3, 6, 6], [0, 'Flat 2 kitchen', 26, 3, 4, 4], [0, 'Flat 2 bathroom', 26, 8, 4, 3], [0, 'Flat 2 bedroom', 31, 10, 6, 3],
    [0, 'Empty shop', 26, 12, 4, 2], [0, 'Empty shop', 26, 14, 11, 4],
    [1, 'Corridor', 8, 13, 35, 2],
    [1, 'Flat 3 living room', 14, 8, 6, 4], [1, 'Flat 3 kitchen', 14, 5, 6, 2], [1, 'Flat 3 bedroom', 8, 8, 5, 4], [1, 'Flat 3 bathroom', 8, 5, 5, 2],
    [1, 'Flat 4 living room', 9, 16, 7, 5], [1, 'Flat 4 bedroom', 3, 16, 5, 4], [1, 'Flat 4 bathroom', 3, 21, 5, 2],
    [1, 'Flat 5 living room', 21, 7, 7, 5], [1, 'Flat 5 bathroom', 24, 4, 4, 2], [1, 'Flat 5 bedroom', 29, 7, 4, 5],
    [1, 'Flat 6', 34, 6, 6, 6],
    [1, 'Flat 7 living room', 20, 16, 8, 5], [1, 'Flat 7 bedroom', 20, 22, 5, 3], [1, 'Flat 7 kitchen', 29, 16, 4, 3],
    [1, 'Flat 8', 34, 16, 6, 5], [1, 'Balcony', 34, 22, 6, 2]],
  // prettier-ignore
  DOORS: [
    [0, 14, 24, 'Front door', 'outside'], [0, 19, 21, 'Passage door', 'outside'], [0, 2, 8, 'Bike store door', 'outside'], [0, 40, 2, 'Back door', 'outside'], [0, 43, 15, 'Bin store door', 'outside'], [0, 25, 15, 'Shop door', 'outside'],
    [0, 10, 21, 'Entrance hall to office', 'door'], [0, 10, 18, 'Entrance hall to laundry', 'door'], [0, 6, 19, 'Laundry to office', 'door'], [0, 5, 11, 'Laundry to bike store', 'door'],
    [0, 13, 16, 'Flat 1 front door', 'door'], [0, 11, 11, 'Flat 1 living room to kitchen', 'door'], [0, 16, 11, 'Flat 1 living room to bedroom', 'door'], [0, 8, 9, 'Hole from bike store to flat 1', 'arch'],
    [0, 37, 5, 'Flat 2 front door', 'door'], [0, 30, 4, 'Flat 2 living room to kitchen', 'door'], [0, 30, 8, 'Flat 2 living room to bathroom', 'door'], [0, 33, 9, 'Flat 2 living room to bedroom', 'door'],
    [0, 28, 11, 'Hole from flat 2 to the shop', 'arch'], [0, 39, 11, 'Back hall to bin store', 'door'], [0, 37, 16, 'Bin store to shop', 'door'],
    [1, 16, 12, 'Flat 3 front door', 'door'], [1, 17, 7, 'Flat 3 living room to kitchen', 'door'], [1, 13, 10, 'Flat 3 living room to bedroom', 'door'], [1, 10, 7, 'Flat 3 bedroom to bathroom', 'door'],
    [1, 12, 15, 'Flat 4 front door', 'door'], [1, 8, 18, 'Flat 4 living room to bedroom', 'door'], [1, 5, 20, 'Flat 4 bedroom to bathroom', 'door'],
    [1, 20, 9, 'Hole from flat 3 to flat 5', 'arch'], [1, 26, 12, 'Flat 5 front door', 'door'], [1, 25, 6, 'Flat 5 living room to bathroom', 'door'], [1, 28, 10, 'Flat 5 living room to bedroom', 'door'],
    [1, 33, 8, 'Hole from flat 5 to flat 6', 'arch'], [1, 36, 12, 'Flat 6 front door', 'door'],
    [1, 21, 15, 'Flat 7 front door', 'door'], [1, 22, 21, 'Flat 7 living room to bedroom', 'door'], [1, 28, 17, 'Flat 7 living room to kitchen', 'door'],
    [1, 33, 17, 'Hole from flat 7 to flat 8', 'arch'], [1, 35, 15, 'Flat 8 front door', 'door'], [1, 37, 21, 'Flat 8 to balcony', 'door']],
  STAIRS: [
    { name: 'Front stairs', x: [17, 18], low: [18, 17], high: [16, 15], up: -1 },
    { name: 'Back stairs', x: [41, 42], low: [9, 10], high: [11, 12], up: 1 },
  ],
  HARD: ['counter', 'cabinet', 'crates', 'wardrobe', 'stove', 'freezer', 'planter'],
  TALL: ['shelf', 'locker', 'barricade'],
  // prettier-ignore
  FURNITURE: [
    [0, 'locker', 11, 23, 2, 1], [0, 'planter', 16, 23, 1, 1], [0, 'desk', 5, 22, 2, 1], [0, 'cabinet', 3, 20, 1, 2],
    [0, 'counter', 3, 13, 1, 5], [0, 'counter', 7, 14, 1, 3], [0, 'seats', 9, 12, 1, 3], [0, 'crates', 3, 10, 1, 1], [0, 'cabinet', 5, 7, 2, 1],
    [0, 'sofa', 15, 14, 2, 1], [0, 'cabinet', 18, 12, 1, 2], [0, 'table', 13, 13, 1, 1], [0, 'stove', 10, 7, 1, 1], [0, 'counter', 11, 7, 2, 1], [0, 'bed', 17, 7, 2, 2], [0, 'wardrobe', 14, 7, 1, 2],
    [0, 'crates', 38, 8, 1, 2], [0, 'crates', 42, 12, 1, 2], [0, 'crates', 38, 14, 1, 1], [0, 'crates', 41, 17, 2, 1],
    [0, 'sofa', 33, 6, 2, 1], [0, 'cabinet', 33, 3, 3, 1], [0, 'counter', 26, 3, 3, 1], [0, 'table', 27, 5, 1, 1], [0, 'bath', 26, 10, 2, 1], [0, 'bed', 35, 11, 2, 2], [0, 'wardrobe', 31, 12, 1, 1],
    [0, 'counter', 29, 15, 1, 3], [0, 'shelf', 32, 14, 1, 2], [0, 'shelf', 34, 16, 1, 2], [0, 'crates', 26, 12, 1, 1],
    [1, 'barricade', 23, 13, 2, 2], [1, 'cabinet', 9, 13, 1, 1], [1, 'planter', 31, 14, 1, 1],
    [1, 'sofa', 14, 11, 1, 1], [1, 'table', 17, 9, 1, 1], [1, 'cabinet', 19, 11, 1, 1], [1, 'stove', 15, 5, 1, 1], [1, 'counter', 18, 5, 2, 1], [1, 'bed', 8, 10, 2, 2], [1, 'wardrobe', 12, 8, 1, 1], [1, 'bath', 8, 5, 2, 1],
    [1, 'sofa', 10, 19, 2, 1], [1, 'cabinet', 15, 16, 1, 2], [1, 'table', 13, 18, 1, 1], [1, 'bed', 3, 16, 1, 2], [1, 'bed', 6, 16, 1, 2], [1, 'bath', 3, 22, 2, 1],
    [1, 'crates', 22, 7, 2, 1], [1, 'table', 23, 10, 2, 1], [1, 'sofa', 27, 7, 1, 2], [1, 'bath', 27, 4, 1, 2], [1, 'bed', 31, 10, 2, 2], [1, 'wardrobe', 29, 7, 2, 1],
    [1, 'bed', 38, 6, 2, 2], [1, 'counter', 34, 11, 1, 1], [1, 'table', 37, 9, 1, 1], [1, 'cabinet', 34, 6, 2, 1],
    [1, 'sofa', 24, 18, 2, 1], [1, 'cabinet', 25, 16, 2, 1], [1, 'table', 20, 19, 1, 1], [1, 'bed', 23, 23, 2, 2], [1, 'wardrobe', 20, 24, 2, 1], [1, 'stove', 30, 16, 1, 1], [1, 'counter', 31, 16, 2, 1],
    [1, 'sofa', 35, 19, 2, 1], [1, 'table', 38, 17, 1, 2], [1, 'crates', 37, 16, 1, 1], [1, 'planter', 34, 23, 2, 1]],
  // prettier-ignore
  SPAWNS: {
    squad: [{ name: 'Front path', face: [0, -1], at: [[0, 14, 26], [0, 13, 26], [0, 12, 26], [0, 15, 26], [0, 16, 26]] }, { name: 'Back yard', face: [0, 1], at: [[0, 40, 0], [0, 39, 0], [0, 38, 0], [0, 41, 0], [0, 42, 0]] }, { name: 'The passage', face: [0, -1], at: [[0, 22, 22], [0, 22, 23], [0, 21, 23], [0, 23, 23], [0, 22, 24]] }],
    leader: [[1, 24, 8], [1, 39, 9], [1, 30, 9], [1, 26, 19]],
    count: [9, 10],
    hostages: 8,
    suspects: [[0, 15, 19], [0, 8, 13], [0, 6, 9], [0, 14, 15], [0, 40, 6], [0, 32, 8], [0, 31, 16], [0, 40, 13], [0, 28, 13], [1, 14, 13], [1, 26, 14], [1, 39, 13], [1, 15, 9], [1, 18, 6], [1, 10, 17], [1, 21, 11], [1, 35, 8], [1, 23, 19], [1, 30, 18], [1, 36, 18], [0, 4, 20], [1, 4, 16], [1, 8, 8], [0, 14, 9], [0, 26, 4], [0, 18, 23], [1, 5, 22], [1, 37, 23], [0, 36, 10], [1, 22, 24], [0, 10, 8]],
    civilians: [[0, 4, 23], [0, 17, 21], [0, 9, 10], [0, 15, 7], [0, 36, 8], [0, 28, 6], [0, 31, 10], [0, 26, 9], [0, 4, 18], [1, 12, 11], [1, 12, 5], [1, 7, 19], [1, 7, 22], [1, 24, 5], [1, 39, 11], [1, 21, 22], [1, 34, 20], [1, 39, 23], [1, 14, 20]] },
  // prettier-ignore
  GOALS: [{ kind: 'evidence', name: 'the accounts', at: [[0, 5, 22], [0, 15, 14], [0, 27, 5], [1, 17, 9], [1, 23, 10], [1, 37, 9], [1, 24, 18], [1, 38, 17], [1, 10, 19]] }, { kind: 'arrest', name: 'Leon Strake', who: 'leader', optional: true }],
};

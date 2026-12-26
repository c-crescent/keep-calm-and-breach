/* A corner shop before opening time, with the owners' flat above it. See house.ts for how a map is written.
   Downstairs, one wide shop cut up by tall shelves, with cramped store rooms in a low extension behind. Upstairs, a
   flat half the size with no hallway: every room leads into the next, and out onto the roof of the extension. */
import type { MapData } from '../types.ts';

export const shop: MapData = {
  id: 'shop',
  W: 27,
  H: 24,
  // prettier-ignore
  SHELL: [[0, 5, 7, 19, 14], [0, 3, 2, 12, 10], [1, 9, 9, 15, 12]],
  // prettier-ignore
  ROOMS: [
    [0, 'Shop floor', 6, 12, 15, 8], [0, 'Stock room', 4, 3, 6, 6], [0, 'Cold room', 11, 3, 3, 3], [0, 'Delivery passage', 11, 7, 2, 4],
    [0, 'Back office', 14, 8, 5, 3], [0, 'Side entry', 20, 8, 3, 2],
    [1, 'Roof terrace', 5, 4, 9, 5], [1, 'Roof terrace', 2, 4, 3, 2], [1, "Children's room", 10, 10, 3, 3], [1, 'Bathroom', 14, 10, 2, 3], [1, 'Kitchen', 17, 10, 4, 3],
    [1, 'Landing', 20, 14, 3, 2], [1, 'Front bedroom', 10, 14, 4, 6], [1, 'Living room', 15, 14, 4, 6], [1, 'Living room', 19, 17, 4, 3]],
  // prettier-ignore
  DOORS: [
    [0, 19, 20, 'Shop door', 'outside'], [0, 6, 2, 'Yard door', 'outside'], [0, 23, 8, 'Side street door', 'outside'],
    [0, 10, 4, 'Cold room door', 'door'], [0, 10, 8, 'Stock room to passage', 'door'], [0, 12, 6, 'Passage to cold room', 'door'], [0, 11, 11, 'Passage to shop', 'door'],
    [0, 13, 9, 'Passage to office', 'door'], [0, 18, 11, 'Office to till', 'door'], [0, 19, 9, 'Office to side entry', 'door'],
    [1, 11, 9, 'Terrace door', 'outside'], [1, 13, 11, "Children's room to bathroom", 'door'], [1, 16, 11, 'Bathroom to kitchen', 'door'], [1, 11, 13, "Children's room to bedroom", 'door'],
    [1, 18, 13, 'Kitchen to living room', 'door'], [1, 20, 13, 'Landing to kitchen', 'door'], [1, 21, 16, 'Landing to living room', 'door'], [1, 14, 16, 'Bedroom to living room', 'door']],
  STAIRS: [
    { name: 'Flat stairs', x: [22], low: [10, 11], high: [12, 13], up: 1 },
    { name: 'Iron stairs', x: [2], low: [9, 8], high: [7, 6], up: -1 },
  ],
  CHANGES: {
    walls: ['Passage to shop', 'Office to till', 'Bedroom to living room', 'Landing to living room'],
  },
  HARD: ['counter', 'freezer', 'cabinet', 'crates', 'wardrobe', 'vent', 'planter'],
  TALL: ['shelf'],
  // prettier-ignore
  FURNITURE: [
    [0, 'shelf', 9, 13, 1, 4], [0, 'shelf', 12, 14, 1, 5], [0, 'shelf', 15, 13, 1, 4], [0, 'freezer', 6, 13, 1, 5], [0, 'counter', 17, 14, 3, 1], [0, 'counter', 17, 13, 1, 1],
    [0, 'crates', 4, 4, 1, 3], [0, 'shelf', 7, 5, 1, 3], [0, 'crates', 9, 6, 1, 1], [0, 'crates', 13, 3, 1, 2], [0, 'desk', 15, 9, 2, 1], [0, 'cabinet', 14, 10, 2, 1],
    [1, 'vent', 7, 5, 2, 1], [1, 'planter', 13, 5, 1, 2], [1, 'bed', 10, 10, 1, 2], [1, 'bath', 14, 10, 2, 1], [1, 'counter', 17, 10, 3, 1],
    [1, 'bed', 10, 16, 2, 2], [1, 'wardrobe', 12, 19, 2, 1], [1, 'sofa', 16, 17, 1, 2], [1, 'table', 19, 18, 2, 1], [1, 'cabinet', 15, 14, 1, 1], [1, 'cabinet', 22, 18, 1, 2]],
  // prettier-ignore
  SPAWNS: {
    squad: [{ name: 'Street corner', face: [0, -1], at: [[0, 19, 22], [0, 18, 22], [0, 17, 22], [0, 20, 22], [0, 21, 22]] }, { name: 'Back yard', face: [0, 1], at: [[0, 6, 0], [0, 5, 0], [0, 4, 0], [0, 7, 0], [0, 8, 0]] }, { name: 'Side street', face: [-1, 0], at: [[0, 25, 8], [0, 25, 7], [0, 25, 6], [0, 25, 9], [0, 25, 10]] }],
    leader: [[1, 17, 15], [1, 13, 17], [1, 19, 12], [0, 17, 10]],
    count: [5, 6],
    hostages: 4,
    suspects: [[0, 10, 15], [0, 14, 17], [0, 7, 19], [0, 19, 13], [0, 17, 18], [0, 8, 13], [0, 8, 4], [0, 5, 8], [0, 12, 9], [0, 15, 8], [0, 20, 9], [1, 11, 6], [1, 5, 7], [1, 12, 11], [1, 21, 15], [1, 17, 19], [1, 21, 19]],
    civilians: [[0, 20, 12], [0, 12, 3], [0, 7, 12], [0, 9, 3], [0, 18, 8], [1, 11, 12], [1, 14, 12], [1, 17, 12], [1, 10, 15], [1, 11, 18], [1, 15, 19], [1, 19, 19]] },
  // prettier-ignore
  WINDOWS: [[0, 7, 20], [0, 8, 20], [0, 10, 20], [0, 11, 20], [0, 13, 20], [0, 14, 20], [0, 16, 20], [0, 17, 20], [1, 11, 20], [1, 12, 20], [1, 16, 20], [1, 17, 20], [1, 20, 20], [1, 21, 20]],
  // Across the street, high enough to see into both floors
  WATCHERS: [{ name: 'Sniper team', kind: 'sniper', x: 15, y: 39, floors: [0, 1], range: 32 }],
  // prettier-ignore
  GOALS: [{ kind: 'evidence', name: 'the ledger', at: [[0, 15, 9], [0, 4, 5], [0, 13, 4], [0, 19, 14], [1, 16, 17], [1, 13, 19], [1, 18, 10]] }],
};

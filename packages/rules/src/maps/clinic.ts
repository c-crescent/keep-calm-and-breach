/* A health centre at closing time. The robbers came for the drug store behind the pharmacy. See house.ts for how
   a map is written. Downstairs, a ring of rooms around a courtyard, with the pharmacy wing to the east. Upstairs, a small
   staff wing and a plant room, with nothing between them but the open roof. */
import type { MapData } from '../types.ts';

export const clinic: MapData = {
  id: 'clinic',
  W: 41,
  H: 27,
  // prettier-ignore
  SHELL: [[0, 2, 2, 23, 22], [0, 23, 5, 16, 11], [1, 11, 10, 14, 14], [1, 32, 5, 7, 11]],
  // prettier-ignore
  ROOMS: [
    [0, 'Waiting room', 3, 17, 11, 6], [0, 'Long corridor', 9, 8, 2, 8], [0, 'Long corridor', 11, 8, 12, 2], [0, 'Courtyard', 12, 11, 6, 5],
    [0, 'Consulting room 1', 3, 3, 5, 4], [0, 'Consulting room 2', 3, 8, 5, 4], [0, 'Consulting room 3', 3, 13, 5, 3],
    [0, 'Treatment room', 9, 3, 6, 4], [0, 'Minor injuries', 16, 3, 6, 4], [0, 'Stair hall', 19, 11, 2, 5], [0, 'Stair hall', 21, 11, 2, 1],
    [0, 'Records office', 15, 17, 5, 6], [0, 'X-ray room', 21, 17, 3, 6],
    [0, 'Service corridor', 24, 6, 2, 9], [0, 'Pharmacy', 27, 6, 5, 4], [0, 'Drug store', 33, 6, 5, 4], [0, 'Ambulance bay', 27, 11, 7, 4], [0, 'Back stairs', 35, 11, 2, 4], [0, 'Back stairs', 37, 14, 1, 1],
    [1, 'Landing', 19, 16, 5, 2], [1, 'Landing', 23, 13, 1, 3], [1, 'Staff room', 12, 15, 6, 8], [1, 'Changing room', 12, 11, 6, 3], [1, 'Practice office', 19, 19, 5, 4],
    [1, 'Flat roof', 25, 6, 7, 9], [1, 'Plant room', 33, 6, 5, 4], [1, 'Tank room', 33, 11, 3, 4]],
  // prettier-ignore
  DOORS: [
    [0, 8, 23, 'Front door', 'outside'], [0, 2, 10, 'Side door', 'outside'], [0, 30, 15, 'Ambulance doors', 'outside'],
    [0, 9, 16, 'Waiting room to corridor', 'door'], [0, 13, 16, 'Waiting room to courtyard', 'door'], [0, 14, 20, 'Waiting room to records', 'door'],
    [0, 11, 13, 'Corridor to courtyard', 'door'], [0, 18, 13, 'Courtyard to stair hall', 'door'],
    [0, 8, 9, 'Corridor to consulting room 2', 'door'], [0, 8, 14, 'Corridor to consulting room 3', 'door'], [0, 5, 7, 'Consulting rooms 1 and 2', 'door'], [0, 5, 12, 'Consulting rooms 2 and 3', 'door'],
    [0, 8, 4, 'Consulting room 1 to treatment', 'door'], [0, 12, 7, 'Corridor to treatment', 'door'], [0, 15, 5, 'Treatment to minor injuries', 'door'], [0, 18, 7, 'Corridor to minor injuries', 'door'],
    [0, 20, 10, 'Corridor to stair hall', 'door'], [0, 19, 16, 'Stair hall to records', 'door'], [0, 20, 19, 'Records to X-ray', 'door'],
    [0, 23, 8, 'Service corridor fire door', 'door'], [0, 26, 7, 'Service corridor to pharmacy', 'door'], [0, 32, 8, 'Pharmacy to drug store', 'door'],
    [0, 26, 12, 'Service corridor to ambulance bay', 'door'], [0, 34, 13, 'Ambulance bay to back stairs', 'door'], [0, 35, 10, 'Back stairs to drug store', 'door'],
    [1, 18, 16, 'Landing to staff room', 'door'], [1, 21, 18, 'Landing to practice office', 'door'], [1, 18, 20, 'Office to staff room', 'door'], [1, 14, 14, 'Staff room to changing room', 'door'],
    [1, 24, 14, 'Landing to flat roof', 'door'], [1, 32, 8, 'Plant room to flat roof', 'door'], [1, 34, 10, 'Plant room to tank room', 'door']],
  STAIRS: [
    { name: 'Main stairs', x: [21, 22], low: [12, 13], high: [14, 15], up: 1 },
    { name: 'Back stairs', x: [37], low: [13, 12], high: [11, 10], up: -1 },
  ],
  CHANGES: {
    walls: ['Courtyard to stair hall', 'Consulting rooms 1 and 2'],
    doors: [
      [0, 17, 16, 'Courtyard to records office'],
      [0, 29, 10, 'Pharmacy to ambulance bay'],
    ],
  },
  HARD: ['counter', 'cabinet', 'scanner', 'boiler', 'planter', 'vent'],
  TALL: ['shelf', 'locker'],
  // prettier-ignore
  FURNITURE: [
    [0, 'counter', 10, 18, 1, 2], [0, 'counter', 10, 20, 3, 1], [0, 'seats', 3, 18, 1, 4], [0, 'seats', 5, 19, 1, 3], [0, 'seats', 11, 22, 3, 1],
    [0, 'desk', 3, 3, 2, 1], [0, 'couch', 7, 5, 1, 2], [0, 'desk', 6, 11, 2, 1], [0, 'couch', 3, 8, 1, 2], [0, 'desk', 3, 13, 1, 2], [0, 'cabinet', 6, 15, 2, 1],
    [0, 'trolley', 11, 4, 2, 1], [0, 'cabinet', 9, 6, 2, 1], [0, 'couch', 17, 3, 1, 2], [0, 'couch', 20, 3, 1, 2], [0, 'cabinet', 21, 6, 1, 1],
    [0, 'planter', 14, 12, 2, 1], [0, 'planter', 12, 15, 1, 1], [0, 'planter', 16, 14, 1, 2], [0, 'seats', 14, 8, 2, 1], [0, 'cabinet', 10, 12, 1, 1],
    [0, 'shelf', 17, 18, 1, 3], [0, 'shelf', 15, 22, 3, 1], [0, 'desk', 15, 18, 1, 1], [0, 'scanner', 22, 20, 2, 1],
    [0, 'cabinet', 24, 11, 1, 2], [0, 'counter', 28, 8, 3, 1], [0, 'shelf', 29, 6, 2, 1], [0, 'shelf', 35, 7, 1, 2], [0, 'shelf', 37, 7, 1, 2],
    [0, 'trolley', 27, 14, 2, 1], [0, 'trolley', 32, 11, 2, 1],
    [1, 'table', 13, 18, 2, 2], [1, 'sofa', 12, 22, 3, 1], [1, 'counter', 17, 17, 1, 2], [1, 'locker', 16, 21, 2, 1], [1, 'locker', 12, 12, 3, 1], [1, 'seats', 17, 11, 1, 2],
    [1, 'desk', 22, 21, 2, 1], [1, 'cabinet', 19, 22, 2, 1],
    [1, 'vent', 27, 8, 2, 2], [1, 'vent', 29, 12, 1, 2], [1, 'vent', 26, 11, 1, 1], [1, 'boiler', 34, 6, 2, 2], [1, 'cabinet', 33, 13, 1, 2]],
  // prettier-ignore
  SPAWNS: {
    squad: [{ name: 'Car park', face: [0, -1], at: [[0, 8, 25], [0, 7, 25], [0, 6, 25], [0, 9, 25], [0, 10, 25]] }, { name: 'Side path', face: [1, 0], at: [[0, 0, 10], [0, 0, 9], [0, 0, 8], [0, 0, 11], [0, 0, 12]] }, { name: 'Ambulance yard', face: [0, -1], at: [[0, 30, 17], [0, 29, 17], [0, 28, 17], [0, 31, 17], [0, 32, 17]] }],
    leader: [[0, 34, 7], [0, 19, 4], [1, 22, 20], [1, 36, 8]],
    count: [7, 8],
    hostages: 5,
    suspects: [[0, 8, 20], [0, 12, 18], [0, 9, 13], [0, 14, 9], [0, 21, 9], [0, 6, 4], [0, 5, 9], [0, 6, 14], [0, 14, 4], [0, 17, 6], [0, 13, 13], [0, 20, 14], [0, 18, 22], [0, 25, 13], [0, 28, 7], [0, 31, 13], [0, 36, 12], [1, 15, 16], [1, 16, 13], [1, 20, 17], [1, 30, 10], [1, 26, 13], [1, 34, 9]],
    civilians: [[0, 12, 19], [0, 4, 17], [0, 3, 11], [0, 18, 3], [0, 16, 19], [0, 37, 9], [0, 28, 9], [0, 16, 11], [1, 12, 11], [1, 12, 16], [1, 16, 22], [1, 23, 22], [1, 35, 14], [1, 37, 6]] },
  // prettier-ignore
  WINDOWS: [[0, 4, 23], [0, 5, 23], [0, 6, 23], [0, 10, 23], [0, 11, 23], [0, 12, 23]],
  // On a lamp post in the car park. It sees most of the waiting room, but not behind the reception desk
  WATCHERS: [{ name: 'Car park camera', kind: 'camera', x: 15, y: 30, floors: [0], range: 18 }],
  // The nurse. Five minutes
  // prettier-ignore
  WOUNDED: { turns: 60, at: [[0, 10, 5], [0, 4, 5], [0, 7, 13], [0, 23, 22], [0, 31, 7], [0, 19, 19]] },
  // prettier-ignore
  GOALS: [{ kind: 'evidence', name: 'the pistol', optional: true, at: [[0, 27, 14], [0, 14, 12], [0, 21, 6], [0, 3, 3], [0, 15, 18], [1, 13, 18], [1, 22, 21], [1, 33, 13]] }],
};

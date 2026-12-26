/* A motel beside the trunk road, long past its best. A gang that robs cash vans is hiding here, in the body armour they
   work in. See house.ts for how a map is written. Two floors in an L around a car park. Every room opens onto a walkway,
   and most have a second way out: a connecting door, or a hole. So nobody in here is ever cornered, and a room that was
   clear need not stay so. The upper walkway looks down on the car park. The walkways and the car park lie outside the
   building's outline, open to the sky, but they are rooms like any other: people walk there and take cover there. */
import type { MapData } from '../types.ts';

export const motel: MapData = {
  id: 'motel',
  W: 47,
  H: 30,
  // prettier-ignore
  SHELL: [[0, 2, 3, 31, 10], [0, 36, 3, 10, 24], [1, 2, 3, 31, 10], [1, 36, 3, 10, 16]],
  VOID: [[2, 15, 32, 9]],
  // prettier-ignore
  ROOMS: [
    [0, 'Room 1', 3, 7, 5, 5], [0, 'Room 1 bathroom', 3, 4, 5, 2], [0, 'Room 2', 9, 7, 5, 5], [0, 'Room 2 bathroom', 9, 4, 5, 2],
    [0, 'Room 3', 15, 7, 5, 5], [0, 'Room 3 bathroom', 15, 4, 5, 2], [0, 'Room 4', 21, 7, 5, 5], [0, 'Room 4 bathroom', 21, 4, 5, 2],
    [0, 'Stairwell', 27, 4, 3, 8], [0, 'Stairwell', 30, 4, 2, 4],
    [0, 'Laundry', 37, 4, 4, 6], [0, 'Boiler room', 42, 4, 3, 6], [0, "Manager's office", 37, 11, 4, 7], [0, 'Back stairs', 42, 11, 2, 7], [0, 'Back stairs', 44, 14, 1, 4], [0, 'Reception', 37, 19, 8, 7],
    [0, 'Walkway', 2, 13, 34, 2], [0, 'Walkway', 34, 15, 2, 11], [0, 'Car park', 2, 15, 32, 9],
    [1, 'Room 5', 3, 7, 5, 5], [1, 'Room 5 bathroom', 3, 4, 5, 2], [1, 'Room 6', 9, 7, 5, 5], [1, 'Room 6 bathroom', 9, 4, 5, 2],
    [1, 'Family suite', 15, 7, 11, 5], [1, 'Suite bathroom', 15, 4, 5, 2], [1, 'Kitchenette', 21, 4, 5, 2],
    [1, 'Upper landing', 27, 10, 5, 2], [1, 'Linen store', 27, 4, 3, 5],
    [1, 'Room 8', 37, 13, 5, 5], [1, 'Room 9', 37, 4, 8, 4], [1, 'Back landing', 37, 9, 8, 3],
    [1, 'Upper walkway', 2, 13, 34, 2], [1, 'Upper walkway', 34, 9, 2, 4], [1, 'Upper walkway', 34, 15, 2, 4]],
  // prettier-ignore
  DOORS: [
    [0, 41, 26, 'Reception front door', 'outside'], [0, 29, 3, 'Stairwell back door', 'outside'], [0, 39, 3, 'Laundry back door', 'outside'],
    [0, 4, 12, 'Room 1 front door', 'outside'], [0, 12, 12, 'Room 2 front door', 'outside'], [0, 16, 12, 'Room 3 front door', 'outside'], [0, 24, 12, 'Room 4 front door', 'outside'], [0, 28, 12, 'Walkway to stairwell', 'arch'],
    [0, 36, 14, 'Walkway to office', 'outside'], [0, 36, 22, 'Walkway to reception', 'outside'],
    [0, 6, 6, 'Room 1 to its bathroom', 'door'], [0, 12, 6, 'Room 2 to its bathroom', 'door'], [0, 18, 6, 'Room 3 to its bathroom', 'door'], [0, 22, 6, 'Room 4 to its bathroom', 'door'],
    [0, 8, 9, 'Room 1 to room 2', 'door'], [0, 14, 5, 'Hole between bathrooms', 'arch'], [0, 20, 9, 'Room 3 to room 4', 'door'],
    [0, 39, 18, 'Reception to office', 'door'], [0, 43, 18, 'Reception to back stairs', 'door'], [0, 41, 16, 'Office to back stairs', 'door'], [0, 38, 10, 'Office to laundry', 'door'], [0, 41, 6, 'Laundry to boiler room', 'door'], [0, 43, 10, 'Boiler room to back stairs', 'door'],
    [1, 6, 12, 'Room 5 front door', 'outside'], [1, 10, 12, 'Room 6 front door', 'outside'], [1, 17, 12, 'Suite door, left', 'outside'], [1, 24, 12, 'Suite door, right', 'outside'], [1, 28, 12, 'Upper walkway to landing', 'arch'],
    [1, 36, 10, 'Upper walkway to back landing', 'door'], [1, 36, 15, 'Room 8 front door', 'outside'],
    [1, 4, 6, 'Room 5 to its bathroom', 'door'], [1, 12, 6, 'Room 6 to its bathroom', 'door'], [1, 18, 6, 'Suite to bathroom', 'door'], [1, 23, 6, 'Suite to kitchenette', 'door'],
    [1, 8, 10, 'Room 5 to room 6', 'door'], [1, 14, 8, 'Room 6 to suite', 'door'], [1, 28, 9, 'Landing to linen store', 'door'], [1, 39, 12, 'Room 8 to back landing', 'door'], [1, 40, 8, 'Room 9 to back landing', 'door']],
  STAIRS: [
    { name: 'Front stairs', x: [30, 31], low: [6, 7], high: [8, 9], up: 1 },
    { name: 'Back stairs', x: [44], low: [15, 14], high: [13, 12], up: -1 },
  ],
  HARD: ['cabinet', 'counter', 'car', 'wardrobe', 'crates', 'planter', 'freezer', 'safe', 'boiler', 'stove'],
  TALL: ['shelf'],
  // prettier-ignore
  FURNITURE: [
    [0, 'bed', 3, 8, 2, 2], [0, 'cabinet', 7, 10, 1, 2], [0, 'bath', 3, 4, 2, 1], [0, 'bed', 9, 7, 2, 2], [0, 'cabinet', 13, 8, 1, 2], [0, 'table', 10, 11, 1, 1], [0, 'bath', 9, 4, 2, 1],
    [0, 'bed', 17, 8, 2, 2], [0, 'cabinet', 15, 8, 1, 2], [0, 'wardrobe', 19, 11, 1, 1], [0, 'bath', 18, 4, 2, 1], [0, 'bed', 24, 7, 2, 2], [0, 'cabinet', 21, 11, 2, 1], [0, 'table', 25, 10, 1, 1], [0, 'bath', 24, 4, 2, 1],
    [0, 'freezer', 27, 6, 1, 1], [0, 'crates', 27, 9, 1, 2],
    [0, 'counter', 37, 5, 1, 3], [0, 'table', 40, 8, 1, 2], [0, 'boiler', 43, 4, 2, 2], [0, 'crates', 44, 8, 1, 2],
    [0, 'desk', 38, 15, 2, 1], [0, 'safe', 40, 11, 1, 1], [0, 'cabinet', 37, 16, 1, 2], [0, 'counter', 39, 21, 1, 3], [0, 'seats', 44, 20, 1, 3], [0, 'cabinet', 37, 25, 2, 1], [0, 'planter', 37, 19, 1, 1], [0, 'sofa', 42, 22, 1, 2],
    [0, 'seats', 8, 14, 1, 1], [0, 'planter', 20, 14, 1, 1], [0, 'planter', 32, 13, 1, 1], [0, 'freezer', 35, 18, 1, 1],
    // Parked side by side, nose to the walkway. A bay is 3 wide with its gap, and the squad starts in the free one at 12
    [0, 'car', 3, 16, 2, 4], [0, 'car', 6, 16, 2, 4], [0, 'car', 9, 16, 2, 4], [0, 'car', 15, 16, 2, 4], [0, 'car', 18, 16, 2, 4], [0, 'car', 21, 16, 2, 4], [0, 'car', 27, 16, 2, 4],
    [1, 'bed', 6, 7, 2, 2], [1, 'cabinet', 3, 9, 1, 2], [1, 'bath', 6, 4, 2, 1], [1, 'bed', 12, 9, 2, 2], [1, 'wardrobe', 9, 7, 2, 1], [1, 'bath', 9, 4, 2, 1],
    [1, 'bed', 15, 10, 2, 2], [1, 'table', 18, 9, 1, 1], [1, 'sofa', 20, 9, 2, 1], [1, 'cabinet', 21, 11, 2, 1], [1, 'bed', 24, 8, 2, 2], [1, 'bath', 15, 4, 2, 1], [1, 'counter', 21, 4, 2, 1], [1, 'stove', 25, 4, 1, 1],
    [1, 'shelf', 27, 5, 1, 3], [1, 'crates', 29, 4, 1, 1],
    [1, 'bed', 40, 16, 2, 2], [1, 'cabinet', 37, 17, 2, 1], [1, 'table', 41, 13, 1, 1], [1, 'bed', 43, 4, 2, 2], [1, 'bed', 37, 4, 2, 2], [1, 'wardrobe', 42, 7, 2, 1], [1, 'table', 40, 4, 1, 1], [1, 'cabinet', 42, 9, 2, 1],
    [1, 'seats', 8, 13, 1, 1], [1, 'planter', 21, 13, 1, 1], [1, 'planter', 32, 14, 1, 1]],
  // prettier-ignore
  SPAWNS: {
    squad: [{ name: 'Car park', face: [0, -1], at: [[0, 12, 17], [0, 11, 17], [0, 11, 18], [0, 13, 17], [0, 13, 18]] }, { name: 'Back lane', face: [0, 1], at: [[0, 34, 1], [0, 33, 1], [0, 32, 1], [0, 35, 1], [0, 36, 1]] }, { name: 'Reception side', face: [0, -1], at: [[0, 41, 28], [0, 40, 28], [0, 39, 28], [0, 42, 28], [0, 43, 28]] }],
    leader: [[1, 19, 10], [1, 39, 6], [0, 39, 13], [1, 38, 15]],
    count: [8, 10],
    hostages: 6,
    // They came straight from a robbery, dressed for it
    armoured: 55,
    suspects: [[0, 6, 10], [0, 11, 10], [0, 16, 9], [0, 23, 9], [0, 28, 8], [0, 11, 5], [0, 38, 12], [0, 41, 21], [0, 38, 23], [0, 39, 6], [0, 43, 7], [0, 43, 13], [1, 5, 8], [1, 10, 9], [1, 21, 8], [1, 24, 5], [1, 30, 11], [1, 28, 6], [1, 13, 13], [1, 33, 13], [1, 41, 10], [1, 39, 14], [1, 41, 6], [0, 24, 5]],
    civilians: [[0, 7, 8], [0, 9, 10], [0, 15, 11], [0, 25, 11], [0, 16, 4], [0, 43, 24], [0, 40, 14], [0, 38, 5], [0, 31, 4], [1, 3, 11], [1, 9, 11], [1, 19, 11], [1, 22, 5], [1, 29, 7], [1, 42, 5], [1, 37, 13], [1, 3, 5]] },
  // prettier-ignore
  GOALS: [{ kind: 'evidence', name: 'the cash bag', at: [[0, 5, 11], [0, 10, 9], [0, 22, 8], [0, 40, 12], [0, 42, 8], [1, 4, 9], [1, 11, 8], [1, 23, 9], [1, 28, 4], [1, 41, 16]] }, { kind: 'arrest', name: 'Dean Harrow', who: 'leader', optional: true }],
};

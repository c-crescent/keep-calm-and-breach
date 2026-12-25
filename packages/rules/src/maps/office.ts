/* An office building after hours. Former staff have hidden a bomb somewhere in it and hold the people who were working
   late. See house.ts for how a map is written. On the ground, one wide slab around an open-plan floor, with the reception
   out in front and the loading bay at the side. Upstairs, two smaller blocks joined at a corner, and a roof terrace.
   Many inside walls are glass: furniture of the kind 'glass' that people see and shoot through, but can't pass. */
import type { MapData } from '../types.ts';

export const office: MapData = {
  id: 'office',
  W: 49,
  H: 31,
  // prettier-ignore
  SHELL: [[0, 2, 4, 32, 18], [0, 16, 21, 10, 7], [0, 33, 8, 12, 14],
    [1, 8, 12, 22, 13], [1, 22, 2, 14, 14], [1, 35, 8, 10, 10]],
  // prettier-ignore
  ROOMS: [
    [0, 'Open-plan office', 3, 5, 22, 10], [0, 'Meeting room 1', 3, 16, 6, 5], [0, 'Meeting room 1', 3, 15, 1, 1], [0, 'Meeting room 1', 7, 15, 2, 1],
    [0, 'Meeting room 2', 10, 16, 6, 5], [0, 'Meeting room 2', 10, 15, 1, 1], [0, 'Meeting room 2', 14, 15, 2, 1],
    [0, 'Reception', 17, 16, 8, 11], [0, 'Kitchen', 26, 5, 7, 5], [0, 'Stair hall', 26, 11, 7, 5], [0, 'Post room', 26, 17, 7, 4],
    [0, 'Server room', 34, 9, 10, 5], [0, 'Loading bay', 34, 15, 10, 6],
    [1, 'Landing', 16, 13, 6, 3], [1, 'Landing', 16, 16, 5, 3], [1, 'Landing', 19, 19, 2, 5], [1, 'Boardroom', 9, 13, 6, 6], [1, 'Boardroom', 15, 13, 1, 1], [1, 'Boardroom', 15, 17, 1, 2],
    [1, "Director's office", 9, 20, 7, 4], [1, 'Finance', 22, 16, 7, 8], [1, 'Finance', 21, 19, 1, 5], [1, 'Design studio', 23, 8, 7, 7], [1, 'Legal office', 23, 3, 7, 4], [1, 'Legal office', 23, 7, 2, 1], [1, 'Legal office', 28, 7, 2, 1],
    [1, 'Upper stair hall', 31, 3, 4, 6], [1, 'Upper stair hall', 33, 9, 2, 6], [1, 'Upper stair hall', 31, 13, 2, 2], [1, 'Roof terrace', 36, 9, 8, 8]],
  // prettier-ignore
  DOORS: [
    [0, 21, 27, 'Front door', 'outside'], [0, 2, 10, 'Fire exit', 'outside'], [0, 44, 18, 'Loading bay shutter', 'outside'],
    [0, 5, 15, 'Open-plan to meeting room 1', 'door'], [0, 12, 15, 'Open-plan to meeting room 2', 'door'], [0, 9, 18, 'Between the meeting rooms', 'door'], [0, 16, 18, 'Meeting room 2 to reception', 'door'],
    [0, 21, 15, 'Reception to open-plan', 'door'], [0, 25, 7, 'Open-plan to kitchen', 'door'], [0, 25, 13, 'Open-plan to stair hall', 'door'], [0, 25, 19, 'Reception to post room', 'door'],
    [0, 28, 10, 'Stair hall to kitchen', 'door'], [0, 28, 16, 'Stair hall to post room', 'door'], [0, 33, 13, 'Stair hall to server room', 'door'], [0, 33, 18, 'Post room to loading bay', 'door'], [0, 38, 14, 'Server room to loading bay', 'door'],
    [1, 15, 15, 'Landing to boardroom', 'door'], [1, 12, 19, "Boardroom to director's office", 'door'], [1, 21, 18, 'Landing to finance', 'door'], [1, 22, 14, 'Landing to design studio', 'door'],
    [1, 25, 15, 'Finance to design studio', 'door'], [1, 26, 7, 'Design studio to legal office', 'door'], [1, 30, 14, 'Design studio to stair hall', 'door'], [1, 30, 5, 'Legal office to stair hall', 'door'], [1, 35, 13, 'Stair hall to roof terrace', 'door']],
  STAIRS: [
    { name: 'Reception stairs', x: [17, 18], low: [22, 21], high: [20, 19], up: -1 },
    { name: 'Back stairs', x: [31, 32], low: [12, 11], high: [10, 9], up: -1 },
  ],
  HARD: ['counter', 'cabinet', 'crates', 'planter', 'copier', 'vent', 'car'],
  TALL: ['pillar', 'rack', 'shelf', 'locker'],
  // prettier-ignore
  FURNITURE: [
    [0, 'glass', 3, 15, 1, 1], [0, 'glass', 7, 15, 2, 1], [0, 'glass', 10, 15, 1, 1], [0, 'glass', 14, 15, 2, 1],
    [0, 'cubicle', 5, 6, 4, 2], [0, 'cubicle', 11, 6, 4, 2], [0, 'cubicle', 18, 6, 4, 2], [0, 'cubicle', 5, 11, 4, 2], [0, 'cubicle', 14, 11, 4, 2],
    [0, 'pillar', 10, 9, 1, 1], [0, 'pillar', 17, 9, 1, 1], [0, 'copier', 23, 11, 2, 1], [0, 'cabinet', 24, 9, 1, 2], [0, 'planter', 10, 13, 2, 1], [0, 'sofa', 20, 12, 2, 1],
    [0, 'table', 5, 17, 2, 3], [0, 'cabinet', 3, 20, 2, 1], [0, 'table', 12, 17, 2, 2], [0, 'planter', 15, 20, 1, 1],
    [0, 'counter', 20, 21, 3, 1], [0, 'sofa', 24, 23, 1, 2], [0, 'planter', 17, 25, 1, 2], [0, 'planter', 24, 26, 1, 1], [0, 'cabinet', 24, 16, 1, 2],
    [0, 'counter', 27, 5, 4, 1], [0, 'table', 28, 7, 2, 2], [0, 'locker', 26, 14, 1, 2], [0, 'counter', 30, 17, 1, 3], [0, 'shelf', 26, 17, 2, 1],
    [0, 'rack', 35, 10, 3, 1], [0, 'rack', 39, 10, 3, 1], [0, 'rack', 35, 12, 2, 1], [0, 'rack', 40, 12, 2, 1],
    [0, 'crates', 35, 15, 2, 1], [0, 'crates', 42, 15, 2, 1], [0, 'car', 37, 18, 4, 2], [0, 'crates', 34, 20, 2, 1],
    [1, 'glass', 15, 13, 1, 1], [1, 'glass', 15, 17, 1, 2], [1, 'glass', 21, 19, 1, 5], [1, 'glass', 23, 7, 2, 1], [1, 'glass', 28, 7, 2, 1],
    [1, 'table', 11, 14, 2, 4], [1, 'cabinet', 9, 13, 1, 2], [1, 'desk', 10, 22, 3, 1], [1, 'sofa', 15, 21, 1, 2], [1, 'cabinet', 9, 20, 2, 1], [1, 'sofa', 18, 13, 2, 1], [1, 'planter', 16, 18, 1, 1],
    [1, 'cubicle', 24, 18, 2, 2], [1, 'cubicle', 24, 21, 2, 2], [1, 'cabinet', 28, 19, 1, 3], [1, 'table', 25, 10, 3, 2], [1, 'copier', 23, 11, 1, 1], [1, 'shelf', 29, 9, 1, 3],
    [1, 'desk', 24, 4, 2, 1], [1, 'cabinet', 27, 3, 3, 1], [1, 'planter', 34, 3, 1, 1], [1, 'cabinet', 31, 4, 1, 1],
    [1, 'vent', 39, 11, 2, 2], [1, 'vent', 41, 15, 2, 1], [1, 'table', 37, 15, 1, 1]],
  // prettier-ignore
  SPAWNS: {
    squad: [{ name: 'Front plaza', face: [0, -1], at: [[0, 21, 29], [0, 20, 29], [0, 19, 29], [0, 22, 29], [0, 23, 29]] }, { name: 'Fire exit path', face: [1, 0], at: [[0, 0, 10], [0, 0, 9], [0, 0, 8], [0, 0, 11], [0, 0, 12]] }, { name: 'Loading yard', face: [-1, 0], at: [[0, 46, 18], [0, 46, 17], [0, 46, 16], [0, 46, 19], [0, 46, 20]] }],
    leader: [[1, 13, 21], [1, 9, 16], [0, 38, 11], [1, 26, 5]],
    count: [12, 13],
    hostages: 9,
    suspects: [[0, 4, 9], [0, 9, 5], [0, 13, 9], [0, 16, 6], [0, 22, 9], [0, 19, 13], [0, 12, 12], [0, 4, 18], [0, 11, 20], [0, 19, 17], [0, 23, 20], [0, 22, 24], [0, 31, 7], [0, 27, 12], [0, 31, 14], [0, 28, 19], [0, 42, 11], [0, 36, 16], [0, 41, 16], [1, 19, 16], [1, 13, 13], [1, 14, 18], [1, 20, 21], [1, 27, 17], [1, 23, 22], [1, 24, 9], [1, 28, 13], [1, 29, 5], [1, 32, 6], [1, 34, 11], [1, 38, 10], [1, 42, 13]],
    civilians: [[0, 3, 12], [0, 10, 7], [0, 16, 8], [0, 23, 7], [0, 8, 19], [0, 15, 17], [0, 20, 19], [0, 32, 5], [0, 27, 8], [0, 31, 20], [0, 43, 13], [0, 35, 19], [1, 9, 23], [1, 10, 18], [1, 17, 14], [1, 28, 23], [1, 23, 17], [1, 27, 14], [1, 23, 6], [1, 27, 5], [1, 36, 9]] },
  LENDS: ['bombkit'],
  // Ten minutes
  // prettier-ignore
  GOALS: [{ kind: 'bomb', name: 'the bomb', turns: 120, at: [[0, 3, 6], [0, 14, 19], [0, 31, 7], [0, 37, 13], [0, 43, 16], [1, 14, 16], [1, 14, 23], [1, 28, 22], [1, 29, 4], [1, 38, 14]] }],
};

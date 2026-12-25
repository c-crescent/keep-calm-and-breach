/* An old courthouse in the evening. Friends of the accused have stormed the trial to silence the one witness. See
   house.ts for how a map is written. On the ground, a broad front with the great hall, the main court behind it and the
   custody suite, whose cells are steel, on one side. Upstairs, a horseshoe gallery looks down into the main court, and
   the judges' rooms lie on the other side. */
import type { MapData } from '../types.ts';

export const court: MapData = {
  id: 'court',
  W: 49,
  H: 30,
  // The desk of the custody officer
  RELEASE: [0, 14, 11],
  // prettier-ignore
  SHELL: [[0, 2, 15, 44, 11], [0, 16, 3, 16, 13], [0, 6, 3, 11, 13], [0, 31, 6, 14, 11],
    [1, 16, 3, 16, 13], [1, 16, 15, 12, 7], [1, 7, 15, 10, 8], [1, 31, 8, 14, 10], [1, 27, 15, 19, 11]],
  VOID: [[19, 4, 10, 8]],
  // prettier-ignore
  ROOMS: [
    [0, 'Great hall', 17, 16, 14, 9], [0, 'Main court', 17, 4, 14, 11], [0, 'Small court', 3, 16, 13, 9],
    [0, 'Custody suite', 11, 4, 5, 11], [0, 'Cell 1', 7, 4, 3, 3], [0, 'Cell 2', 7, 8, 3, 3], [0, 'Cell 3', 7, 12, 3, 3],
    [0, 'Jury room', 32, 7, 5, 8], [0, 'Robing room', 38, 7, 6, 4], [0, 'Back stairs', 38, 12, 6, 4],
    [0, 'East corridor', 32, 17, 13, 2], [0, 'Court office', 32, 20, 6, 5], [0, 'Witness room', 39, 20, 6, 5],
    [1, 'Public gallery', 17, 4, 14, 11], [1, 'Upper landing', 17, 16, 10, 5], [1, 'Press room', 8, 16, 8, 6],
    [1, 'Library', 28, 16, 8, 9], [1, "Judges' passage", 37, 17, 8, 2], [1, "Judge's chambers", 37, 20, 8, 5], [1, 'Records room', 32, 9, 10, 6], [1, 'Records room', 36, 15, 6, 1]],
  // prettier-ignore
  DOORS: [
    [0, 22, 25, 'Front door, left', 'outside'], [0, 25, 25, 'Front door, right', 'outside'], [0, 45, 18, "Judges' entrance", 'outside'], [0, 13, 3, 'Custody yard door', 'outside'],
    [0, 21, 15, 'Great hall to main court, left', 'door'], [0, 26, 15, 'Great hall to main court, right', 'door'], [0, 16, 21, 'Great hall to small court', 'door'], [0, 31, 18, 'Great hall to east corridor', 'door'],
    [0, 13, 15, 'Custody suite to small court', 'door'], [0, 16, 8, 'Custody suite to the dock', 'steel'], [0, 10, 5, 'Cell 1 door', 'steel'], [0, 10, 9, 'Cell 2 door', 'steel'], [0, 10, 13, 'Cell 3 door', 'steel'],
    [0, 31, 10, 'Main court to jury room', 'door'], [0, 37, 8, 'Jury room to robing room', 'door'], [0, 37, 13, 'Jury room to back stairs', 'door'], [0, 40, 11, 'Robing room to back stairs', 'door'], [0, 40, 16, 'Back stairs to east corridor', 'door'],
    [0, 34, 19, 'East corridor to court office', 'door'], [0, 42, 19, 'East corridor to witness room', 'door'], [0, 38, 22, 'Court office to witness room', 'door'],
    [1, 21, 15, 'Landing to gallery, left', 'door'], [1, 25, 15, 'Landing to gallery, right', 'door'], [1, 16, 16, 'Landing to press room', 'door'], [1, 27, 18, 'Landing to library', 'door'],
    [1, 36, 18, "Library to judges' passage", 'door'], [1, 40, 19, "Passage to judge's chambers", 'door'], [1, 39, 16, 'Passage to records room', 'door'], [1, 31, 13, 'Gallery to records room', 'door']],
  STAIRS: [
    { name: 'Grand staircase', x: [17, 18], low: [20, 19], high: [18, 17], up: -1 },
    { name: 'Back stairs', x: [43], low: [13, 14], high: [15, 16], up: 1 },
  ],
  HARD: ['counter', 'cabinet', 'judge', 'dock', 'planter', 'safe'],
  TALL: ['pillar', 'shelf', 'locker'],
  // prettier-ignore
  FURNITURE: [
    [0, 'judge', 21, 5, 6, 1], [0, 'dock', 18, 9, 2, 3], [0, 'dock', 29, 6, 1, 3], [0, 'table', 22, 8, 4, 1], [0, 'pew', 21, 12, 3, 1], [0, 'pew', 25, 12, 4, 1], [0, 'dock', 27, 8, 1, 1],
    [0, 'pillar', 20, 18, 1, 1], [0, 'pillar', 27, 18, 1, 1], [0, 'pillar', 20, 22, 1, 1], [0, 'pillar', 27, 22, 1, 1], [0, 'detector', 22, 22, 1, 1], [0, 'detector', 25, 22, 1, 1], [0, 'table', 23, 22, 2, 1], [0, 'pew', 30, 21, 1, 3], [0, 'planter', 17, 24, 1, 1], [0, 'counter', 23, 18, 2, 1],
    [0, 'judge', 4, 18, 1, 4], [0, 'table', 7, 19, 1, 2], [0, 'pew', 10, 17, 1, 3], [0, 'pew', 10, 21, 1, 3], [0, 'pew', 12, 17, 1, 3], [0, 'pew', 12, 21, 1, 3], [0, 'dock', 6, 23, 2, 1],
    [0, 'counter', 14, 11, 1, 2], [0, 'locker', 15, 4, 1, 3], [0, 'bench', 7, 6, 2, 1], [0, 'bench', 7, 8, 2, 1], [0, 'bench', 7, 14, 2, 1],
    [0, 'table', 34, 9, 1, 4], [0, 'cabinet', 32, 14, 2, 1], [0, 'rail', 41, 7, 3, 1], [0, 'sofa', 42, 10, 2, 1], [0, 'cabinet', 38, 15, 1, 1], [0, 'seats', 36, 17, 3, 1],
    [0, 'desk', 34, 22, 2, 1], [0, 'shelf', 32, 24, 3, 1], [0, 'sofa', 44, 21, 1, 2], [0, 'table', 41, 23, 1, 1],
    [1, 'pew', 21, 13, 3, 1], [1, 'pew', 25, 13, 3, 1], [1, 'pew', 17, 6, 1, 3], [1, 'pew', 30, 5, 1, 3], [1, 'planter', 26, 20, 1, 1], [1, 'pew', 21, 20, 3, 1],
    [1, 'table', 10, 18, 3, 1], [1, 'cabinet', 8, 21, 2, 1], [1, 'shelf', 29, 17, 1, 3], [1, 'shelf', 31, 17, 1, 3], [1, 'table', 32, 21, 2, 1], [1, 'shelf', 28, 24, 5, 1], [1, 'planter', 37, 17, 1, 1],
    [1, 'desk', 41, 22, 1, 2], [1, 'sofa', 37, 24, 2, 1], [1, 'cabinet', 44, 21, 1, 2], [1, 'safe', 44, 24, 1, 1], [1, 'shelf', 34, 10, 1, 4], [1, 'shelf', 37, 10, 1, 4], [1, 'shelf', 40, 10, 1, 3]],
  // prettier-ignore
  SPAWNS: {
    squad: [{ name: 'Front steps', face: [0, -1], at: [[0, 22, 27], [0, 21, 27], [0, 20, 27], [0, 23, 27], [0, 24, 27]] }, { name: 'Custody yard', face: [0, 1], at: [[0, 13, 1], [0, 12, 1], [0, 11, 1], [0, 14, 1], [0, 15, 1]] }, { name: "Judges' car park", face: [-1, 0], at: [[0, 47, 18], [0, 47, 17], [0, 47, 16], [0, 47, 19], [0, 47, 20]] }],
    leader: [[0, 24, 4], [1, 42, 20], [0, 5, 20], [1, 41, 14]],
    count: [13, 14],
    hostages: 10,
    suspects: [[0, 20, 7], [0, 28, 10], [0, 23, 10], [0, 24, 13], [0, 19, 23], [0, 24, 20], [0, 29, 17], [0, 29, 23], [0, 22, 17], [0, 8, 17], [0, 14, 18], [0, 8, 22], [0, 12, 7], [0, 14, 13], [0, 33, 8], [0, 36, 12], [0, 40, 9], [0, 39, 14], [0, 34, 17], [0, 44, 17], [0, 36, 23], [0, 40, 21], [1, 18, 5], [1, 18, 13], [1, 29, 12], [1, 24, 14], [1, 22, 17], [1, 25, 19], [1, 13, 17], [1, 34, 17], [1, 30, 21], [1, 38, 18], [1, 38, 12], [1, 38, 22]],
    civilians: [[0, 18, 7], [0, 22, 14], [0, 30, 13], [0, 21, 24], [0, 28, 20], [0, 5, 24], [0, 14, 24], [0, 12, 12], [0, 8, 5], [0, 8, 9], [0, 8, 13], [0, 35, 14], [0, 43, 8], [0, 42, 15], [0, 33, 21], [0, 44, 24], [1, 19, 14], [1, 30, 9], [1, 9, 17], [1, 14, 21], [1, 35, 22], [1, 43, 24], [1, 32, 9], [1, 41, 15]] },
  // prettier-ignore
  GOALS: [{ kind: 'witness', name: 'the witness', at: [[0, 43, 21], [0, 36, 9], [0, 42, 8], [0, 14, 22], [1, 35, 21], [1, 38, 21], [1, 33, 14], [1, 9, 20]] }],
};

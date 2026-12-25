/* A nightclub in the middle of the night. The robbers came for the takings in the counting room. See house.ts for how
   a map is written. Downstairs, everything opens onto one great dance floor. Upstairs, a narrow gallery runs round the
   opening above it, and a chain of small back rooms closes the loop. Whoever stands at the rail sees straight down.
   The music hides footsteps until someone reaches the decks. */
import type { MapData } from '../types.ts';

export const club: MapData = {
  id: 'club',
  W: 42,
  H: 29,
  // prettier-ignore
  SHELL: [[0, 2, 2, 27, 23], [0, 28, 2, 10, 23], [1, 11, 6, 18, 14], [1, 19, 19, 10, 6], [1, 28, 7, 10, 18]],
  // prettier-ignore
  ROOMS: [
    [0, 'Dance floor', 12, 7, 15, 12], [0, 'Dance floor', 27, 7, 1, 5], [0, 'Dance floor', 27, 14, 1, 5],
    [0, 'Main bar', 3, 8, 8, 8], [0, 'Bottle store', 3, 3, 7, 4], [0, 'Dressing room', 11, 3, 5, 3], [0, 'Backstage', 17, 3, 11, 3],
    [0, 'Toilet lobby', 3, 17, 8, 2], [0, 'Ladies', 3, 20, 4, 4], [0, 'Gents', 8, 20, 4, 4], [0, 'Foyer', 13, 20, 8, 4], [0, 'Cloakroom', 22, 20, 6, 4],
    [0, 'Service corridor', 29, 3, 2, 14], [0, 'Cellar', 32, 3, 5, 5], [0, 'Kitchen', 32, 9, 5, 5], [0, 'Loading bay', 32, 15, 5, 9],
    [1, 'Gallery', 12, 7, 16, 12], [1, 'Smoking terrace', 5, 9, 6, 6], [1, 'VIP lounge', 20, 20, 8, 4], [1, 'Back landing', 29, 21, 8, 3],
    [1, "Manager's office", 32, 14, 5, 6], [1, 'Counting room', 32, 8, 5, 5], [1, 'Lighting room', 29, 8, 2, 8]],
  VOID: [[14, 9, 12, 8]],
  MUSIC: [0, 20, 8],
  // prettier-ignore
  DOORS: [
    [0, 16, 24, 'Front door', 'outside'], [0, 2, 5, 'Alley door', 'outside'], [0, 37, 19, 'Loading door', 'outside'],
    [0, 14, 19, 'Foyer to dance floor, left', 'door'], [0, 19, 19, 'Foyer to dance floor, right', 'door'], [0, 21, 22, 'Foyer to cloakroom', 'door'], [0, 25, 19, 'Cloakroom to dance floor', 'door'],
    [0, 11, 9, 'Bar arch, back', 'arch'], [0, 11, 14, 'Bar arch, front', 'arch'], [0, 5, 7, 'Bar to bottle store', 'door'], [0, 10, 4, 'Bottle store to dressing room', 'door'],
    [0, 16, 4, 'Dressing room to backstage', 'door'], [0, 20, 6, 'Backstage to the decks', 'door'], [0, 28, 4, 'Backstage to service corridor', 'door'],
    [0, 11, 18, 'Dance floor to toilets', 'door'], [0, 7, 16, 'Bar to toilets', 'door'], [0, 5, 19, 'Toilet lobby to ladies', 'door'], [0, 9, 19, 'Toilet lobby to gents', 'door'],
    [0, 28, 9, 'Dance floor to service corridor', 'door'], [0, 31, 6, 'Service corridor to cellar', 'door'], [0, 31, 11, 'Service corridor to kitchen', 'door'], [0, 34, 14, 'Kitchen to loading bay', 'door'], [0, 31, 16, 'Service corridor to loading bay', 'door'],
    [1, 11, 12, 'Gallery to terrace', 'door'], [1, 22, 19, 'Gallery to VIP lounge', 'door'], [1, 28, 22, 'VIP lounge to back landing', 'door'], [1, 34, 20, 'Back landing to office', 'door'],
    [1, 34, 13, 'Office to counting room', 'door'], [1, 31, 10, 'Counting room to lighting room', 'door'], [1, 28, 9, 'Gallery to lighting room', 'door']],
  STAIRS: [
    { name: 'Gallery stairs', x: [27], low: [10, 11], high: [12, 13], up: 1 },
    { name: 'Service stairs', x: [29, 30], low: [17, 18], high: [19, 20], up: 1 },
  ],
  HARD: ['counter', 'cabinet', 'crates', 'decks', 'podium', 'stove', 'safe'],
  TALL: ['shelf', 'pillar', 'speaker', 'rail'],
  // prettier-ignore
  FURNITURE: [
    [0, 'decks', 19, 8, 3, 1], [0, 'speaker', 16, 7, 1, 2], [0, 'speaker', 24, 7, 1, 2], [0, 'podium', 17, 12, 2, 2], [0, 'podium', 22, 14, 2, 2],
    [0, 'pillar', 13, 8, 1, 1], [0, 'pillar', 13, 17, 1, 1], [0, 'pillar', 26, 17, 1, 1], [0, 'booth', 15, 17, 3, 1], [0, 'booth', 21, 17, 3, 1], [0, 'booth', 12, 11, 1, 2],
    [0, 'counter', 5, 10, 1, 4], [0, 'counter', 6, 10, 2, 1], [0, 'counter', 6, 13, 2, 1], [0, 'shelf', 3, 10, 1, 4], [0, 'table', 10, 11, 1, 1], [0, 'booth', 3, 15, 3, 1],
    [0, 'crates', 3, 3, 2, 1], [0, 'shelf', 7, 3, 1, 2], [0, 'crates', 8, 6, 2, 1], [0, 'desk', 12, 3, 3, 1], [0, 'rail', 11, 5, 2, 1],
    [0, 'crates', 18, 3, 2, 1], [0, 'crates', 23, 5, 2, 1], [0, 'speaker', 25, 3, 1, 1],
    [0, 'counter', 3, 23, 3, 1], [0, 'stall', 6, 20, 1, 2], [0, 'stall', 8, 23, 1, 1], [0, 'counter', 11, 21, 1, 2],
    [0, 'counter', 18, 21, 1, 2], [0, 'sofa', 13, 23, 2, 1], [0, 'counter', 22, 20, 2, 1], [0, 'rail', 23, 22, 4, 1],
    [0, 'cabinet', 29, 13, 1, 2], [0, 'crates', 34, 3, 3, 1], [0, 'crates', 36, 6, 1, 2], [0, 'stove', 33, 9, 3, 1], [0, 'counter', 33, 12, 1, 1], [0, 'cabinet', 36, 11, 1, 2],
    [0, 'crates', 32, 21, 2, 2], [0, 'trolley', 35, 23, 2, 1], [0, 'crates', 36, 15, 1, 2],
    [1, 'table', 12, 8, 1, 1], [1, 'booth', 12, 14, 1, 2], [1, 'booth', 17, 18, 3, 1], [1, 'table', 19, 7, 1, 1], [1, 'cabinet', 24, 7, 2, 1],
    [1, 'planter', 5, 9, 1, 2], [1, 'seats', 7, 14, 2, 1], [1, 'vent', 8, 11, 1, 1],
    [1, 'booth', 20, 23, 3, 1], [1, 'table', 21, 21, 1, 1], [1, 'booth', 25, 20, 2, 1], [1, 'counter', 25, 23, 2, 1],
    [1, 'desk', 33, 17, 2, 1], [1, 'cabinet', 36, 14, 1, 2], [1, 'sofa', 32, 15, 1, 2], [1, 'safe', 35, 8, 2, 1], [1, 'table', 33, 10, 2, 1], [1, 'cabinet', 29, 13, 1, 2], [1, 'cabinet', 36, 22, 1, 2]],
  // prettier-ignore
  SPAWNS: {
    squad: [{ name: 'Front steps', face: [0, -1], at: [[0, 16, 26], [0, 15, 26], [0, 14, 26], [0, 17, 26], [0, 18, 26]] }, { name: 'Side alley', face: [1, 0], at: [[0, 0, 5], [0, 0, 4], [0, 0, 3], [0, 0, 6], [0, 0, 7]] }, { name: 'Loading yard', face: [-1, 0], at: [[0, 39, 19], [0, 39, 18], [0, 39, 17], [0, 39, 20], [0, 39, 21]] }],
    leader: [[1, 33, 18], [1, 32, 11], [1, 23, 21], [1, 30, 14]],
    count: [8, 10],
    hostages: 8,
    suspects: [[0, 21, 7], [0, 18, 15], [0, 24, 12], [0, 14, 14], [0, 26, 15], [0, 4, 11], [0, 9, 9], [0, 6, 5], [0, 13, 5], [0, 22, 4], [0, 19, 23], [0, 27, 21], [0, 4, 21], [0, 10, 22], [0, 30, 8], [0, 35, 11], [0, 35, 18], [0, 33, 7], [1, 13, 9], [1, 20, 8], [1, 26, 16], [1, 15, 17], [1, 6, 12], [1, 31, 22], [1, 36, 18], [1, 30, 9]],
    civilians: [[0, 14, 10], [0, 16, 15], [0, 20, 11], [0, 20, 16], [0, 24, 17], [0, 24, 10], [0, 4, 14], [0, 9, 12], [0, 9, 15], [0, 15, 5], [0, 26, 5], [0, 3, 22], [0, 8, 21], [0, 26, 23], [0, 36, 9], [0, 36, 4], [0, 34, 20], [0, 9, 3], [1, 12, 17], [1, 9, 9], [1, 21, 22], [1, 27, 23], [1, 35, 15], [1, 36, 12], [1, 35, 10]] },
  // prettier-ignore
  GOALS: [{ kind: 'arrest', name: 'Dean Marlow', who: 'other', optional: true }],
};

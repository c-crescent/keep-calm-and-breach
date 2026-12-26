/* A container terminal at night. Smugglers hold the night crew and are clearing out before dawn. See house.ts for how a map
   is written. The warehouse and the two-floor office stand at the west end and the crane at the east, with rows of stacked
   containers between them that nobody can see past. Some are open at both ends and can be walked through. Two have steel
   doors with the crew behind them, released from the control room. The office front door is a few steps inside the main
   gate and the warehouse's north door a few steps from the quay. A sniper on the crane covers the main lane. Everything
   out of doors lies outside the building's outline, open to the sky, but is a room like any other. */
import type { MapData } from '../types.ts';

export const yard: MapData = {
  id: 'yard',
  W: 50,
  H: 34,
  // prettier-ignore
  SHELL: [[0, 2, 5, 14, 10], [0, 2, 17, 14, 11], [1, 2, 17, 14, 11], [0, 18, 21, 8, 4], [0, 30, 21, 8, 4]],
  // prettier-ignore
  ROOMS: [
    [0, 'Warehouse', 3, 6, 8, 8], [0, 'Loading bay', 12, 6, 3, 8],
    [0, 'Stair hall', 3, 22, 2, 5], [0, 'Break room', 6, 18, 4, 4], [0, 'Crew room', 11, 18, 4, 4], [0, 'Reception', 6, 23, 9, 4],
    [1, 'Landing', 3, 18, 2, 6], [1, 'Records room', 6, 18, 4, 4], [1, 'Control room', 11, 18, 4, 4], [1, "Manager's office", 6, 23, 9, 4],
    [0, 'Quayside', 2, 2, 23, 3], [0, 'Crane quay', 25, 2, 23, 3], [0, 'Alley', 2, 15, 14, 2], [0, 'Gate road', 2, 28, 46, 4],
    [0, 'North lane', 16, 5, 23, 6], [0, 'Main lane', 16, 11, 23, 6], [0, 'Middle lane', 16, 17, 23, 4],
    [0, 'South lane', 16, 21, 2, 4], [0, 'South lane', 26, 21, 4, 4], [0, 'South lane', 38, 21, 1, 4], [0, 'South lane', 16, 25, 23, 3],
    [0, 'Crane apron', 39, 5, 9, 12], [0, 'Lorry park', 39, 17, 9, 11],
    [0, 'Open container', 18, 12, 6, 1], [0, 'Cut container', 34, 12, 4, 1],
    [0, 'Red container', 19, 22, 6, 2], [0, 'Blue container', 31, 22, 6, 2]],
  // prettier-ignore
  DOORS: [
    [0, 6, 5, 'Warehouse quay door', 'outside'], [0, 8, 14, 'Warehouse back door', 'outside'], [0, 15, 9, 'Loading bay door', 'outside'],
    [0, 11, 8, 'Warehouse to loading bay, north', 'door'], [0, 11, 12, 'Warehouse to loading bay, south', 'door'],
    [0, 9, 27, 'Office front door', 'outside'], [0, 8, 17, 'Office back door', 'outside'], [0, 15, 20, 'Office side door', 'outside'],
    [0, 5, 25, 'Reception to stairs', 'door'], [0, 7, 22, 'Reception to break room', 'door'], [0, 12, 22, 'Reception to crew room', 'door'], [0, 10, 19, 'Break room to crew room', 'door'],
    [1, 5, 19, 'Landing to records room', 'door'], [1, 10, 20, 'Records room to control room', 'door'], [1, 8, 22, "Records room to manager's office", 'door'], [1, 12, 22, "Control room to manager's office", 'door'],
    [0, 21, 21, 'Red container door', 'steel'], [0, 34, 24, 'Blue container door', 'steel']],
  STAIRS: [{ name: 'Office stairs', x: [3, 4], low: [23, 22], high: [21, 20], up: -1 }],
  HARD: [
    'container',
    'shelf',
    'cabinet',
    'counter',
    'wardrobe',
    'crates',
    'safe',
    'lorry',
    'van',
    'car',
    'forklift',
    'craneleg',
  ],
  TALL: ['container', 'shelf'],
  // prettier-ignore
  FURNITURE: [
    [0, 'shelf', 4, 8, 1, 4], [0, 'shelf', 7, 7, 1, 4], [0, 'shelf', 9, 9, 1, 3], [0, 'crates', 13, 6, 2, 2], [0, 'forklift', 13, 11, 1, 2],
    [0, 'table', 7, 20, 2, 1], [0, 'cabinet', 13, 18, 2, 1], [0, 'table', 12, 20, 1, 1], [0, 'counter', 11, 24, 1, 2], [0, 'seats', 6, 26, 2, 1], [0, 'planter', 14, 26, 1, 1],
    [1, 'cabinet', 6, 18, 3, 1], [1, 'table', 7, 20, 2, 1], [1, 'desk', 14, 18, 1, 2], [1, 'table', 12, 19, 1, 1], [1, 'desk', 10, 24, 2, 1], [1, 'safe', 14, 23, 1, 1], [1, 'sofa', 6, 25, 1, 2],
    // Stacked two and three high. The open ones are two walls with the way through between them
    [0, 'container', 18, 7, 6, 2], [0, 'container', 26, 7, 6, 2], [0, 'container', 34, 7, 4, 2],
    [0, 'container', 18, 11, 6, 1], [0, 'container', 18, 13, 6, 1], [0, 'container', 27, 11, 6, 3], [0, 'container', 34, 11, 4, 1], [0, 'container', 34, 13, 4, 1],
    [0, 'container', 17, 17, 6, 2], [0, 'container', 25, 17, 6, 2], [0, 'container', 33, 17, 5, 2], [0, 'container', 27, 21, 2, 4],
    [0, 'crates', 21, 2, 2, 1], [0, 'crates', 30, 3, 3, 1], [0, 'cabinet', 15, 2, 1, 1], [0, 'cabinet', 38, 2, 1, 1],
    [0, 'craneleg', 40, 6, 2, 2], [0, 'craneleg', 45, 6, 2, 2], [0, 'craneleg', 40, 12, 2, 2], [0, 'craneleg', 45, 12, 2, 2],
    // Backed into their bays side by side, noses to the gate road
    [0, 'lorry', 40, 19, 2, 7], [0, 'lorry', 43, 19, 2, 7], [0, 'lorry', 46, 19, 2, 7],
    [0, 'forklift', 35, 26, 2, 1], [0, 'crates', 20, 25, 2, 1],
    // The staff park nose to the office. The smugglers' van waits along the fence
    [0, 'car', 2, 29, 2, 3], [0, 'car', 5, 29, 2, 3], [0, 'van', 16, 29, 5, 2],
    // The fence, with the main gate and a cut in it
    [0, 'fence', 4, 31, 1, 1], [0, 'fence', 7, 31, 1, 1], [0, 'fence', 15, 31, 7, 1], [0, 'fence', 26, 31, 22, 1]],
  // prettier-ignore
  SPAWNS: {
    squad: [{ name: 'Main gate', face: [0, -1], at: [[0, 11, 30], [0, 10, 30], [0, 12, 30], [0, 10, 31], [0, 12, 31]] }, { name: 'Quayside', face: [0, 1], at: [[0, 9, 3], [0, 10, 3], [0, 10, 2], [0, 11, 3], [0, 11, 2]] }, { name: 'Cut fence', face: [0, -1], at: [[0, 23, 31], [0, 24, 31], [0, 23, 32], [0, 24, 32], [0, 22, 32]] }],
    leader: [[1, 12, 21], [1, 12, 24], [0, 5, 9], [0, 14, 9]],
    count: [11, 13],
    hostages: 7,
    armoured: 25,
    suspects: [[0, 8, 19], [0, 14, 20], [0, 8, 25], [0, 13, 24], [0, 4, 24], [1, 7, 19], [1, 8, 24], [1, 13, 26], [1, 3, 18], [1, 11, 19], [0, 5, 12], [0, 8, 7], [0, 12, 8], [0, 10, 13], [0, 18, 9], [0, 34, 9], [0, 40, 8], [0, 17, 6], [0, 24, 9], [0, 31, 9], [0, 37, 9], [0, 25, 15], [0, 19, 12], [0, 36, 12], [0, 33, 15], [0, 23, 19], [0, 31, 19], [0, 38, 18], [0, 28, 20], [0, 17, 23], [0, 38, 23], [0, 43, 9], [0, 39, 20], [0, 42, 21], [0, 4, 15]],
    civilians: [[0, 19, 22], [0, 22, 23], [0, 24, 22], [0, 31, 23], [0, 34, 22], [0, 36, 23], [0, 3, 6], [0, 14, 13], [0, 14, 21], [0, 6, 23], [1, 6, 21], [1, 14, 26], [1, 11, 18], [0, 23, 12], [0, 25, 7], [0, 47, 5], [0, 16, 26], [0, 47, 27]] },
  // prettier-ignore
  GOALS: [{ kind: 'evidence', name: 'the shipping manifest', at: [[0, 3, 13], [0, 14, 10], [0, 6, 18], [0, 14, 25], [1, 9, 21], [1, 14, 19], [1, 9, 26], [0, 20, 22], [0, 35, 12], [0, 42, 20]] }, { kind: 'arrest', name: 'Marek Sula', who: 'leader', optional: true }],
  // Over the main lane from the crane. Nothing else is in view from up there.
  WATCHERS: [{ name: 'Crane sniper', kind: 'sniper', x: 45, y: 15, floors: [0], range: 32, area: [16, 14, 32, 3] }],
  RELEASE: [1, 14, 19],
  // Not a sound in the whole port at this hour
  CARRY: 1.5,
};

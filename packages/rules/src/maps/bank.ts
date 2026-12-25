/* A bank in the early morning. The robbers dug in from the cellar next door and drilled through the wall of the vault.
   See house.ts for how a map is written. The lower floor here lies under the street: floor 1 is the basement, so "up" in
   STAIRS is the way down. On the street, a wide public hall, with the staff's rooms behind steel doors. Underneath, a
   smaller crooked line of strong rooms from the customers' boxes to the lower lobby, with the vault in its middle. */
import type { MapData } from '../types.ts';

export const bank: MapData = {
  id: 'bank',
  W: 46,
  H: 30,
  BASEMENT: true,
  // The desk with the monitors in the security room
  RELEASE: [0, 30, 8],
  // prettier-ignore
  SHELL: [[0, 2, 7, 30, 19], [0, 18, 2, 24, 14],
    [1, 2, 19, 13, 8], [1, 5, 15, 13, 7], [1, 17, 9, 12, 13], [1, 28, 8, 12, 17], [1, 35, 21, 10, 4], [1, 32, 4, 4, 5], [1, 2, 17, 4, 4]],
  // prettier-ignore
  ROOMS: [
    [0, 'Banking hall', 3, 8, 20, 12], [0, 'Banking hall', 19, 20, 4, 5], [0, 'Entrance lobby', 12, 21, 6, 4], [0, 'Cash machines', 3, 21, 8, 4],
    [0, 'Loans office', 24, 21, 7, 4], [0, "Manager's office", 24, 16, 7, 4], [0, 'Staff corridor', 24, 8, 2, 7], [0, 'Staff room', 19, 3, 7, 4],
    [0, 'Security room', 27, 8, 5, 3], [0, 'Cash office', 27, 12, 5, 3], [0, 'Vault stairs', 27, 3, 8, 4], [0, 'Archive', 36, 3, 5, 4], [0, 'Van bay', 33, 8, 8, 7],
    [1, 'Customer lobby', 3, 22, 8, 4], [1, 'Viewing room', 12, 23, 2, 3], [1, 'Deposit boxes', 6, 16, 11, 5], [1, 'Vault', 18, 13, 10, 8],
    [1, 'Vault passage', 18, 10, 13, 2], [1, 'Lower lobby', 32, 9, 7, 4], [1, 'Coin store', 29, 14, 10, 5], [1, 'Boiler room', 29, 20, 6, 4], [1, 'Tunnel', 36, 22, 8, 2]],
  // prettier-ignore
  DOORS: [
    [0, 14, 25, 'Front door', 'outside'], [0, 6, 25, 'Cash machine door', 'outside'], [0, 41, 11, 'Van bay shutter', 'outside'],
    [0, 14, 20, 'Lobby to banking hall, left', 'door'], [0, 16, 20, 'Lobby to banking hall, right', 'door'], [0, 11, 22, 'Lobby to cash machines', 'door'],
    [0, 23, 23, 'Banking hall to loans office', 'door'], [0, 23, 18, "Banking hall to manager's office", 'door'], [0, 28, 20, "Loans office to manager's office", 'door'],
    [0, 21, 7, 'Banking hall to staff room', 'door'], [0, 23, 9, 'Banking hall to staff corridor', 'steel'], [0, 25, 7, 'Staff corridor to staff room', 'door'], [0, 24, 15, "Staff corridor to manager's office", 'door'],
    [0, 26, 9, 'Staff corridor to security room', 'steel'], [0, 26, 13, 'Staff corridor to cash office', 'steel'], [0, 32, 13, 'Cash office to van bay', 'steel'],
    [0, 26, 5, 'Staff room to vault stairs', 'steel'], [0, 35, 4, 'Vault stairs to archive', 'door'], [0, 38, 7, 'Archive to van bay', 'door'],
    [1, 11, 24, 'Customer lobby to viewing room', 'door'], [1, 8, 21, 'Customer lobby to deposit boxes', 'steel'], [1, 17, 18, 'Deposit boxes to vault', 'steel'],
    [1, 22, 12, 'Vault door', 'steel'], [1, 31, 10, 'Vault passage to lower lobby', 'steel'], [1, 36, 13, 'Lower lobby to coin store', 'steel'],
    [1, 28, 20, 'Hole in the vault wall', 'arch'], [1, 31, 19, 'Coin store to boiler room', 'door'], [1, 35, 22, 'Tunnel boards', 'outside']],
  STAIRS: [
    { name: 'Customer stairs', x: [3, 4], low: [18, 19], high: [20, 21], up: 1 },
    { name: 'Vault stairs', x: [33, 34], low: [5, 6], high: [7, 8], up: 1 },
  ],
  HARD: ['counter', 'cabinet', 'crates', 'safe', 'planter', 'boiler', 'car', 'machine'],
  TALL: ['pillar', 'locker', 'shelf'],
  // prettier-ignore
  FURNITURE: [
    [0, 'counter', 4, 11, 8, 1], [0, 'counter', 14, 11, 7, 1], [0, 'pillar', 7, 13, 1, 1], [0, 'pillar', 13, 13, 1, 1], [0, 'pillar', 19, 13, 1, 1], [0, 'pillar', 7, 18, 1, 1], [0, 'pillar', 13, 18, 1, 1], [0, 'pillar', 19, 18, 1, 1],
    [0, 'counter', 9, 15, 3, 1], [0, 'seats', 16, 14, 1, 3], [0, 'planter', 3, 14, 1, 2], [0, 'desk', 22, 13, 1, 2], [0, 'cabinet', 5, 8, 3, 1], [0, 'desk', 12, 8, 2, 1], [0, 'cabinet', 17, 8, 2, 1], [0, 'desk', 19, 22, 1, 2],
    [0, 'machine', 3, 21, 1, 1], [0, 'machine', 5, 21, 1, 1], [0, 'machine', 7, 21, 1, 1], [0, 'planter', 9, 24, 2, 1], [0, 'planter', 12, 24, 1, 1], [0, 'planter', 17, 24, 1, 1],
    [0, 'desk', 26, 22, 1, 2], [0, 'cabinet', 29, 24, 2, 1], [0, 'desk', 28, 17, 1, 2], [0, 'cabinet', 30, 16, 1, 2], [0, 'sofa', 25, 19, 2, 1],
    [0, 'table', 21, 4, 3, 1], [0, 'counter', 19, 3, 1, 3], [0, 'desk', 29, 8, 3, 1], [0, 'cabinet', 31, 10, 1, 1], [0, 'table', 28, 14, 2, 1], [0, 'safe', 30, 12, 2, 1],
    [0, 'crates', 29, 3, 2, 1], [0, 'cabinet', 27, 6, 2, 1], [0, 'shelf', 38, 3, 1, 2], [0, 'shelf', 40, 4, 1, 3], [0, 'car', 35, 11, 4, 2], [0, 'crates', 33, 8, 2, 1], [0, 'crates', 40, 13, 1, 2],
    [1, 'seats', 6, 25, 3, 1], [1, 'planter', 10, 22, 1, 1], [1, 'table', 12, 23, 2, 1],
    [1, 'locker', 6, 16, 1, 5], [1, 'locker', 9, 17, 1, 3], [1, 'locker', 12, 16, 1, 3], [1, 'locker', 15, 18, 1, 3],
    [1, 'safe', 18, 13, 2, 1], [1, 'shelf', 20, 15, 1, 4], [1, 'shelf', 25, 14, 1, 3], [1, 'crates', 22, 17, 2, 2], [1, 'safe', 26, 13, 2, 1], [1, 'trolley', 23, 20, 2, 1],
    [1, 'desk', 28, 10, 1, 1], [1, 'cabinet', 18, 11, 2, 1], [1, 'counter', 36, 10, 2, 1], [1, 'cabinet', 32, 12, 2, 1],
    [1, 'crates', 29, 14, 2, 1], [1, 'shelf', 32, 15, 1, 3], [1, 'crates', 34, 17, 2, 1], [1, 'safe', 38, 15, 1, 2], [1, 'boiler', 32, 22, 2, 2], [1, 'crates', 29, 23, 1, 1], [1, 'crates', 40, 22, 1, 1]],
  // prettier-ignore
  SPAWNS: {
    squad: [{ name: 'Front square', face: [0, -1], at: [[0, 14, 27], [0, 13, 27], [0, 12, 27], [0, 15, 27], [0, 16, 27]] }, { name: 'Van yard', face: [-1, 0], at: [[0, 43, 11], [0, 43, 10], [0, 43, 9], [0, 43, 12], [0, 43, 13]] }, { name: 'The tunnel', face: [-1, 0], at: [[1, 39, 22], [1, 39, 23], [1, 41, 22], [1, 41, 23], [1, 42, 22]] }],
    leader: [[1, 21, 14], [1, 26, 18], [0, 29, 13], [0, 27, 18]],
    count: [11, 13],
    hostages: 9,
    suspects: [[0, 9, 9], [0, 16, 9], [0, 10, 17], [0, 17, 18], [0, 21, 15], [0, 15, 22], [0, 8, 23], [0, 27, 24], [0, 25, 12], [0, 30, 9], [0, 23, 5], [0, 32, 4], [0, 37, 9], [0, 39, 5], [1, 9, 23], [1, 14, 17], [1, 19, 20], [1, 24, 11], [1, 35, 11], [1, 36, 16], [1, 30, 22], [1, 7, 16], [0, 39, 14], [1, 3, 23], [1, 31, 15], [0, 3, 8], [0, 3, 24], [0, 4, 15], [1, 29, 10], [0, 21, 23]],
    civilians: [[0, 6, 9], [0, 14, 9], [0, 20, 9], [0, 11, 16], [0, 4, 13], [0, 21, 21], [0, 10, 23], [0, 30, 22], [0, 30, 19], [0, 25, 3], [0, 28, 4], [0, 27, 14], [0, 36, 6], [0, 34, 14], [1, 13, 25], [1, 7, 19], [1, 24, 18], [1, 38, 12], [1, 30, 17]] },
  // prettier-ignore
  GOALS: [{ kind: 'arrest', name: 'Victor Hale', who: 'leader', optional: true }, { kind: 'evidence', name: 'the code list', optional: true, at: [[0, 26, 22], [0, 28, 17], [0, 22, 4], [0, 28, 14], [0, 12, 8], [0, 19, 22], [1, 12, 23], [1, 36, 10], [1, 22, 17]] }],
};

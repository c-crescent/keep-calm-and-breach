/* The metro station: a ticket hall at street level, and under it two long platforms with the last train stopped between
   them. See house.ts for how a map is written, and bank.ts for a floor below the street: floor 1 is down here, so "up" in
   STAIRS is the way down. The train's carriages are a row of small rooms with a door to either platform. The people who
   stopped it brought tear gas, and some of them wear masks. */
import type { MapData } from '../types.ts';

export const metro: MapData = {
  id: 'metro',
  W: 52,
  H: 31,
  BASEMENT: true,
  // About one in three carry a grenade and a mask
  GAS: 30,
  // Everyone has a smoke grenade for the platforms
  LENDS: ['smoke'],
  // prettier-ignore
  SHELL: [[0, 8, 7, 39, 16], [1, 4, 2, 35, 25], [1, 38, 12, 11, 11]],
  // prettier-ignore
  ROOMS: [
    [0, 'Toilets', 13, 8, 3, 4], [0, 'Kiosk', 17, 8, 7, 4], [0, 'Control room', 25, 8, 7, 4], [0, 'Ticket office', 33, 8, 5, 4], [0, 'Locker room', 39, 8, 7, 4],
    [0, 'West stairs', 9, 13, 6, 9], [0, 'Ticket hall', 15, 13, 17, 9], [0, 'East stairs', 32, 13, 6, 9], [0, 'Staff lobby', 39, 13, 7, 9],
    [0, 'Forecourt', 8, 25, 39, 5], [0, 'Service yard', 48, 8, 3, 7],
    [1, 'Staff room', 5, 3, 8, 3], [1, 'Plant room', 14, 3, 9, 3], [1, 'Signals room', 24, 3, 7, 3], [1, 'Store room', 32, 3, 6, 3], [1, 'Staff corridor', 5, 7, 33, 2],
    [1, 'Platform 1', 5, 10, 33, 5], [1, "Driver's cab", 5, 16, 4, 3], [1, 'Carriage 1', 10, 16, 6, 3], [1, 'Carriage 2', 17, 16, 6, 3], [1, 'Carriage 3', 24, 16, 6, 3], [1, 'Carriage 4', 31, 16, 7, 3], [1, 'Platform 2', 5, 20, 33, 6],
    [1, 'Tunnel', 39, 13, 9, 9]],
  // prettier-ignore
  DOORS: [
    [0, 19, 22, 'Main doors, left', 'outside'], [0, 27, 22, 'Main doors, right', 'outside'], [0, 46, 17, 'Staff door', 'outside'],
    [0, 14, 12, 'West stairs to toilets', 'door'], [0, 20, 12, 'Ticket hall to kiosk', 'door'], [0, 28, 12, 'Ticket hall to control room', 'door'], [0, 35, 12, 'East stairs to ticket office', 'door'],
    [0, 32, 9, 'Control room to ticket office', 'door'], [0, 38, 9, 'Ticket office to locker room', 'door'], [0, 42, 12, 'Staff lobby to locker room', 'door'], [0, 38, 17, 'East stairs to staff lobby', 'door'],
    [1, 8, 6, 'Staff corridor to staff room', 'door'], [1, 18, 6, 'Staff corridor to plant room', 'door'], [1, 27, 6, 'Staff corridor to signals room', 'door'], [1, 34, 6, 'Staff corridor to store room', 'door'],
    [1, 16, 9, 'Platform 1 to staff corridor, west', 'door'], [1, 30, 9, 'Platform 1 to staff corridor, east', 'door'],
    [1, 9, 17, 'Cab to carriage 1', 'door'], [1, 16, 17, 'Carriage 1 to carriage 2', 'door'], [1, 23, 17, 'Carriage 2 to carriage 3', 'door'], [1, 30, 17, 'Carriage 3 to carriage 4', 'door'],
    [1, 7, 15, 'Cab door, platform 1', 'door'], [1, 13, 15, 'Carriage 1, platform 1', 'door'], [1, 20, 15, 'Carriage 2, platform 1', 'door'], [1, 26, 15, 'Carriage 3, platform 1', 'door'], [1, 35, 15, 'Carriage 4, platform 1', 'door'],
    [1, 7, 19, 'Cab door, platform 2', 'door'], [1, 12, 19, 'Carriage 1, platform 2', 'door'], [1, 19, 19, 'Carriage 2, platform 2', 'door'], [1, 27, 19, 'Carriage 3, platform 2', 'door'], [1, 36, 19, 'Carriage 4, platform 2', 'door'],
    [1, 38, 13, 'Tunnel gate to platform 1', 'outside'], [1, 38, 17, 'Back of the train', 'outside'], [1, 38, 21, 'Tunnel gate to platform 2', 'outside']],
  STAIRS: [
    { name: 'West stairs', x: [11, 12], low: [14, 13], high: [12, 11], up: -1 },
    { name: 'East stairs', x: [33, 34], low: [20, 21], high: [22, 23], up: 1 },
  ],
  HARD: ['counter', 'cabinet', 'crates', 'car', 'machine', 'boiler', 'desk'],
  TALL: ['pillar', 'locker', 'shelf'],
  // prettier-ignore
  FURNITURE: [
    // The barriers: two rows of turnstiles with three ways through each
    [0, 'turnstile', 15, 13, 1, 2], [0, 'turnstile', 15, 16, 1, 1], [0, 'turnstile', 15, 18, 1, 1], [0, 'turnstile', 15, 20, 1, 2],
    [0, 'turnstile', 31, 13, 1, 2], [0, 'turnstile', 31, 16, 1, 1], [0, 'turnstile', 31, 18, 1, 1], [0, 'turnstile', 31, 20, 1, 2],
    [0, 'machine', 17, 13, 2, 1], [0, 'machine', 23, 13, 2, 1], [0, 'pillar', 20, 17, 1, 1], [0, 'pillar', 26, 17, 1, 1], [0, 'bench', 22, 18, 3, 1],
    [0, 'counter', 17, 10, 3, 1], [0, 'shelf', 23, 8, 1, 3], [0, 'desk', 26, 8, 4, 1], [0, 'cabinet', 31, 10, 1, 2], [0, 'counter', 33, 10, 2, 1], [0, 'safe', 37, 8, 1, 1],
    [0, 'locker', 39, 8, 3, 1], [0, 'locker', 45, 9, 1, 3], [0, 'bench', 41, 10, 3, 1], [0, 'desk', 40, 19, 2, 1], [0, 'cabinet', 45, 20, 1, 2],
    [0, 'bench', 9, 19, 1, 3], [0, 'planter', 37, 13, 1, 2],
    // Taxis along the kerb, all nose first the same way, and the company's van backed into the yard
    [0, 'car', 9, 27, 4, 2], [0, 'car', 14, 27, 4, 2], [0, 'car', 28, 27, 4, 2], [0, 'car', 33, 27, 4, 2], [0, 'car', 38, 27, 4, 2], [0, 'car', 49, 9, 2, 4],
    [1, 'table', 7, 4, 3, 1], [1, 'locker', 5, 3, 1, 3], [1, 'boiler', 14, 3, 2, 2], [1, 'cabinet', 21, 3, 2, 1], [1, 'desk', 25, 3, 4, 1], [1, 'cabinet', 30, 3, 1, 2], [1, 'shelf', 35, 3, 1, 2], [1, 'crates', 36, 3, 2, 1],
    [1, 'pillar', 8, 12, 1, 1], [1, 'pillar', 19, 12, 1, 1], [1, 'pillar', 28, 12, 1, 1], [1, 'bench', 22, 10, 3, 1], [1, 'bench', 32, 10, 3, 1],
    [1, 'pillar', 10, 22, 1, 1], [1, 'pillar', 18, 22, 1, 1], [1, 'pillar', 26, 22, 1, 1], [1, 'bench', 14, 25, 3, 1], [1, 'bench', 28, 25, 3, 1],
    [1, 'desk', 5, 16, 1, 2],
    // The seats along the carriage windows, clear of every door
    [1, 'seats', 11, 16, 1, 1], [1, 'seats', 12, 16, 1, 1], [1, 'seats', 14, 16, 1, 1], [1, 'seats', 11, 18, 1, 1], [1, 'seats', 13, 18, 1, 1], [1, 'seats', 14, 18, 1, 1], [1, 'seats', 18, 16, 1, 1],
    [1, 'seats', 19, 16, 1, 1], [1, 'seats', 21, 16, 1, 1], [1, 'seats', 18, 18, 1, 1], [1, 'seats', 20, 18, 1, 1], [1, 'seats', 21, 18, 1, 1], [1, 'seats', 25, 16, 1, 1], [1, 'seats', 27, 16, 1, 1],
    [1, 'seats', 28, 16, 1, 1], [1, 'seats', 25, 18, 1, 1], [1, 'seats', 26, 18, 1, 1], [1, 'seats', 28, 18, 1, 1], [1, 'seats', 32, 16, 1, 1], [1, 'seats', 33, 16, 1, 1], [1, 'seats', 34, 16, 1, 1],
    [1, 'seats', 36, 16, 1, 1], [1, 'seats', 32, 18, 1, 1], [1, 'seats', 33, 18, 1, 1], [1, 'seats', 34, 18, 1, 1], [1, 'seats', 35, 18, 1, 1],
    [1, 'crates', 40, 14, 2, 1], [1, 'trolley', 43, 19, 2, 1], [1, 'crates', 41, 21, 1, 1]],
  // prettier-ignore
  SPAWNS: {
    squad: [{ name: 'Main entrance', face: [0, -1], at: [[0, 23, 24], [0, 22, 24], [0, 24, 24], [0, 21, 24], [0, 25, 24]] }, { name: 'Staff door', face: [-1, 0], at: [[0, 47, 17], [0, 47, 16], [0, 47, 18], [0, 48, 17], [0, 48, 18]] }, { name: 'Along the tunnel', face: [-1, 0], at: [[1, 45, 17], [1, 45, 16], [1, 45, 18], [1, 46, 17], [1, 46, 16]] }],
    leader: [[1, 27, 17], [0, 27, 10], [1, 12, 17], [1, 27, 4]],
    count: [12, 14],
    hostages: 10,
    suspects: [[0, 18, 19], [0, 24, 15], [0, 29, 20], [0, 21, 9], [0, 29, 9], [0, 36, 10], [0, 43, 11], [0, 10, 16], [0, 36, 16], [0, 42, 17], [0, 10, 20], [1, 11, 4], [1, 19, 4], [1, 34, 4], [1, 12, 7], [1, 24, 8], [1, 7, 11], [1, 20, 11], [1, 36, 11], [1, 8, 23], [1, 23, 23], [1, 30, 21], [1, 11, 17], [1, 21, 17], [1, 25, 17], [1, 33, 17], [1, 37, 24], [0, 14, 9]],
    civilians: [[1, 14, 17], [1, 13, 16], [1, 18, 17], [1, 20, 17], [1, 22, 17], [1, 28, 17], [1, 32, 17], [1, 36, 17], [1, 10, 17], [1, 29, 17], [1, 6, 4], [1, 33, 4], [1, 15, 23], [1, 31, 12], [0, 19, 9], [0, 34, 9], [0, 44, 9], [0, 44, 19], [0, 25, 20], [0, 13, 9], [1, 35, 17], [1, 6, 24]] },
  // prettier-ignore
  GOALS: [{ kind: 'witness', name: 'the train driver', at: [[1, 6, 18], [1, 29, 5], [0, 30, 10]] }, { kind: 'arrest', name: 'Lenny Sharpe', who: 'leader', optional: true }, { kind: 'evidence', name: 'the stolen cash', optional: true, at: [[0, 22, 8], [0, 37, 11], [0, 40, 11], [1, 12, 5], [1, 22, 5], [1, 37, 3], [1, 15, 18], [1, 29, 18], [1, 37, 18]] }],
};

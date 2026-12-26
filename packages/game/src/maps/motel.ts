/* What the roadside motel looks like, and the traces of tonight. See house.ts and story.ts. */
import { night, windowPane as win } from '../scene.ts';
import type { Story } from '../story.ts';

const door = (x: number, y: number) =>
  `<rect x="${x}" y="${y}" width="54" height="112" fill="#3a2024"/><rect x="${x}" y="${y}" width="54" height="112" fill="none" stroke="#2c3744" stroke-width="5"/><circle cx="${x + 44}" cy="${y + 60}" r="4" fill="#8d97a1"/>`;
const picture = (lit: boolean) =>
  night(
    `<rect x="250" y="500" width="760" height="316" fill="#1d222a"/><path d="M230 484h800v20h-800z" fill="#2b323b"/><path d="M250 640h760v18h-760z" fill="#313a44"/>
    ${[270, 520, 770].map((x, i) => door(x, 528) + win(x + 78, 540, lit && i === 1, 108, 66) + door(x, 704) + win(x + 78, 716, lit && i === 0, 108, 66)).join('')}
    <path d="M250 594h760M250 616h760${Array.from({ length: 39 }, (_, i) => `M${250 + i * 20} 594v46`).join('')}" stroke="#46515d" stroke-width="3" fill="none"/>${[250, 500, 750, 1000].map((x) => `<path d="M${x} 504v312" stroke="#2b323b" stroke-width="10"/>`).join('')}
    <g opacity="${lit ? 0.4 : 1}"><path d="M124 330v486M176 330v486" stroke="#20262e" stroke-width="12"/><rect x="60" y="196" width="180" height="150" rx="10" fill="#141920" stroke="${lit ? '#ff5f7a' : '#3a3036'}" stroke-width="6"/><text x="150" y="262" text-anchor="middle" font-size="46" font-weight="800" letter-spacing="3" fill="${lit ? '#ff8398' : '#4a3a40'}">MOTEL</text><text x="150" y="314" text-anchor="middle" font-size="28" font-weight="700" fill="${lit ? '#7fe0ff' : '#33434c'}">VACANCY</text></g>
    <path d="M360 816v-34q0 -12 16 -14l34 -34h92l38 34q34 2 34 20v28z" fill="#10151c"/><circle cx="406" cy="814" r="17" fill="#080a0d"/><circle cx="532" cy="814" r="17" fill="#080a0d"/>`,
    'M640 816l-150 84h440l-130 -84z',
  );

// prettier-ignore
export const motelStory: Story = {
  title: 'The roadside motel',
  place: 'Trunk road, junction 9',
  clock: [2, 20],
  brief: ['Two cash vans were robbed on this road in a month, by the same people in the same body armour. Tonight the night porter recognised a face from the news and rang us from reception. We heard a shout, then nothing.',
    'Every room opens onto the walkway, and most have another way out. They can slip from one to the next behind you, so a room you have cleared may not stay clear. From upstairs they look straight down on the car park.'],
  opening: 'All units, the motel is yours. They are wearing armour, so expect them to stay on their feet.',
  intel: { suspects: '7 to 10', hostages: '5 to 7' },
  goals: ['The money from the last robbery is in one of the rooms, and it ties them to both vans. Find it and bag it.', 'Dean Harrow plans the robberies. Take him alive.'],
  ways: ['From between the parked cars, facing rooms 2 and 3', 'Behind the building, by the stairwell or laundry', 'Straight into reception'],
  ending: { won: 'Motel secured', lost: 'The motel is lost.', quiet: 'The vacancy sign is still on.', people: 'the guests and staff', verb: 'are' },
  surfaces: { 'Room 1': 'c', 'Room 2': 'c', 'Room 3': 'c', 'Room 4': 'c', 'Room 5': 'c', 'Room 6': 'c', 'Family suite': 'c', 'Room 8': 'c', 'Room 9': 'c', 'Room 1 bathroom': 't', 'Room 2 bathroom': 't', 'Room 3 bathroom': 't', 'Room 4 bathroom': 't', 'Room 5 bathroom': 't', 'Room 6 bathroom': 't', 'Suite bathroom': 't', Kitchenette: 't', Laundry: 't', Reception: 't', Stairwell: 'g', 'Back stairs': 'g', 'Boiler room': 'g', 'Upper landing': 'g', 'Back landing': 'g', 'Linen store': 'g', Walkway: 'r', 'Upper walkway': 'r', 'Car park': 'x' },
  labels: { 'Room 1': [5.8, 9.6], 'Room 2': [11.6, 10], 'Room 3': [17, 10.8], 'Room 4': [23, 9.6], 'Room 1 bathroom': [5.5, 5.4], 'Room 2 bathroom': [11.5, 5.4], 'Room 3 bathroom': [17.4, 5.4], 'Room 4 bathroom': [23.4, 5.4], Stairwell: [28.6, 8.4], Laundry: [39.2, 7.4], 'Boiler room': [43.4, 7.2], "Manager's office": [39, 14.2], 'Back stairs': [43.4, 12.4], Reception: [41.4, 20.6], Walkway: [14, 14.2], 'Car park': [16, 22], 'Room 5': [5.6, 10], 'Room 5 bathroom': [5.5, 5.4], 'Room 6': [10.6, 9.6], 'Room 6 bathroom': [11.5, 5.4], 'Family suite': [20.6, 8.4], 'Suite bathroom': [17.5, 5.4], Kitchenette: [23.5, 5.4], 'Upper landing': [29.2, 11.4], 'Linen store': [28.6, 7.6], 'Room 8': [39, 14.6], 'Room 9': [40.6, 6.4], 'Back landing': [40.4, 10.6], 'Upper walkway': [14, 14.2] },
  holes: ['Hole between bathrooms'],
  machines: [['washer', { f: 0, x: 37, y: 6 }], ['boiler', { f: 0, x: 43, y: 5 }]],
  paths: [[14, 24, 6, 6], [38, 27, 7, 3], [27, 0, 14, 3]],
  // Past two in the morning: neon pink and blue on wet tarmac, sodium on the walkways, a television in every other room
  light: {
    ambient: ['#4a4c60', '#4c464e', '#4a444e'], dark: '#110e14', wall: '#443a42',
    lamps: [
      [0, 5, 13.6, 4, '#ffb060'], [0, 13, 13.6, 4, '#ffb060'], [0, 21, 13.6, 4, '#ffb060', 'tube'], [0, 29, 13.6, 4, '#ffb060'], [0, 35, 16, 4, '#ffb060'], [0, 35, 23, 4, '#ffb060'],
      [0, 3, 23.6, 6.5, '#ff5f8a'], [0, 8, 24.4, 5, '#58c8ff'], [0, 18, 19, 6, '#ff9d45'], [0, 31, 22.6, 6, '#ff9d45'], [0, 41, 28, 5, '#ff7a9a'], [0, 34, 6, 4, '#ff9d45'],
      [0, 5.6, 9, 4, '#6fb2ff', 'tv'], [0, 11, 9.4, 4, '#ffc98a'], [0, 17, 9.6, 4, '#ff9a6a'], [0, 23.4, 9.4, 4, '#ffd9a0'], [0, 5.5, 5, 3, '#d8ecf0'], [0, 11.5, 5, 3, '#d8ecf0', 'tube'], [0, 17.5, 5, 3, '#d8ecf0'], [0, 23.5, 5, 3, '#d8ecf0'],
      [0, 28.6, 7, 4.4, '#cfe0c4'], [0, 39, 6.4, 4.4, '#d8ecf0'], [0, 43.4, 6.6, 3.6, '#ff8a4a'], [0, 39, 14, 4.4, '#ffd9a0'], [0, 43, 13, 3.6, '#cfe0c4', 'tube'], [0, 40, 22, 5, '#ffe3b0'], [0, 44, 24, 3, '#ff7a9a'],
      [1, 5, 13.6, 4, '#ffb060', 'tube'], [1, 13, 13.6, 4, '#ffb060'], [1, 21, 13.6, 4, '#ffb060'], [1, 29, 13.6, 4, '#ffb060'], [1, 35, 11, 3.6, '#ffb060'], [1, 35, 17, 4, '#ffb060', 'tube'],
      [1, 5.4, 9.6, 4, '#ffc98a'], [1, 11, 10, 4, '#6fb2ff', 'tv'], [1, 17.6, 9.6, 4.6, '#ffd9a0'], [1, 23, 9.6, 4.6, '#ffc070'], [1, 5.5, 5, 3, '#d8ecf0'], [1, 11.5, 5, 3, '#d8ecf0'], [1, 17.5, 5, 3, '#d8ecf0', 'tube'], [1, 23.4, 5, 3, '#eaf2f4'],
      [1, 28.8, 11, 3.6, '#cfe0c4'], [1, 28.8, 7, 3, '#ffd9a0'], [1, 39.4, 15.4, 4.2, '#6fb2ff', 'tv'], [1, 41, 6, 5, '#ff9a6a'], [1, 41, 10.4, 4, '#cfe0c4']],
  },
  beacons: [[10, 28.6], [24, 28.6]],
  picture,
  decor: [
    [0, 'mat', 41, 25, 1, 1], [0, 'news', 42, 25, 1, 1], [0, 'monitor', 39, 21, 1, 1], [0, 'phonedown', 39, 23, 1, 1], [0, 'poster', 41, 19, 1, 1], [0, 'rug', 40, 24, 2, 1], [0, 'glass', 38, 22, 1, 1],
    [0, 'laptop', 38, 15, 1, 1], [0, 'papers', 39, 14, 1, 1], [0, 'chairdown', 39, 13, 1, 1, 20], [0, 'washer', 37, 5, 1, 1], [0, 'washer', 37, 6, 1, 1], [0, 'washer', 37, 7, 1, 1], [0, 'basket', 39, 8, 1, 1], [0, 'towel', 40, 8, 1, 1], [0, 'puddle', 38, 6, 1, 1], [0, 'pipes', 43, 6, 2, 1], [0, 'tools', 42, 7, 1, 1],
    [0, 'mat', 4, 13, 1, 1], [0, 'mat', 12, 13, 1, 1], [0, 'mat', 16, 13, 1, 1], [0, 'mat', 24, 13, 1, 1], [0, 'butts', 8, 13, 1, 1], [0, 'bush', 20, 14, 1, 1], [0, 'bush', 32, 13, 1, 1], [0, 'exit', 29, 4, 1, 1], [0, 'puddle', 28, 5, 1, 1],
    [0, 'clothes', 5, 10, 1, 1], [0, 'lamp', 7, 10, 1, 1], [0, 'towel', 5, 5, 1, 1], [0, 'bottles', 10, 11, 1, 1], [0, 'shoes', 11, 9, 1, 1], [0, 'tools', 13, 4, 1, 1], [0, 'glass', 15, 5, 1, 1, 40], [0, 'suitcase', 16, 10, 1, 1], [0, 'holdall', 22, 10, 1, 1], [0, 'dinnerbox', 25, 10, 1, 1], [0, 'sink', 22, 4, 1, 1],
    [0, 'bays', 2, 16, 31, 4], [0, 'puddle', 6, 21, 2, 1], [0, 'puddle', 25, 22, 2, 1], [0, 'puddle', 11, 21, 2, 1], [0, 'oil', 24, 18, 1, 1], [0, 'oil', 30, 17, 1, 1], [0, 'news', 23, 21, 1, 1],
    [1, 'mat', 6, 13, 1, 1], [1, 'mat', 10, 13, 1, 1], [1, 'mat', 17, 13, 1, 1], [1, 'mat', 24, 13, 1, 1], [1, 'butts', 9, 13, 1, 1], [1, 'bush', 21, 13, 1, 1], [1, 'shells', 13, 13, 1, 1], [1, 'puddle', 26, 14, 2, 1],
    [1, 'clothes', 5, 10, 1, 1], [1, 'lamp', 3, 9, 1, 1], [1, 'cards', 10, 10, 1, 1], [1, 'bottles', 9, 9, 1, 1], [1, 'rug', 18, 10, 3, 1], [1, 'toys', 22, 9, 1, 1], [1, 'teddy', 23, 9, 1, 1], [1, 'mug', 18, 9, 1, 1], [1, 'hob', 25, 4, 1, 1], [1, 'sink', 21, 4, 1, 1],
    [1, 'towel', 28, 8, 1, 1], [1, 'basket', 28, 4, 1, 1], [1, 'exit', 30, 11, 1, 1, 180], [1, 'cash', 41, 13, 1, 1], [1, 'phonelit', 39, 16, 1, 1], [1, 'suitcase', 40, 5, 1, 1], [1, 'mug', 40, 4, 1, 1], [1, 'shoes', 39, 6, 1, 1]],
  notes: {
    'Room 1': 'Television on, bed not slept in. There is a door through to room 2.', 'Room 2': 'Bottles, and boots by the bed. More than one of them sleeps here.', 'Room 3': 'Somebody was packing.', 'Room 4': 'Supper for one, still warm. Door through to room 3.', 'Room 1 bathroom': 'Nobody in the shower.', 'Room 2 bathroom': 'They took a hammer to the wall. You can walk straight through to next door.', 'Room 3 bathroom': 'Tiles all over the floor. That hole is new.', 'Room 4 bathroom': 'Tap is still running.',
    Stairwell: 'Ice machine is humming. Stairs double back over our heads.', Laundry: 'Machine is on. Sheets, at this hour?', 'Boiler room': 'Hot in here, and loud.', "Manager's office": 'Safe is shut. Somebody tried it.', 'Back stairs': 'Tight stairs. Staff only, says the sign.', Reception: 'Phone is off the hook. This is where the porter rang from.', Walkway: 'Every door on this side opens onto us. Watch them all.', 'Car park': 'No plates on the dark one. Stay behind the engines.',
    'Room 5': 'Quiet. Too tidy for this place.', 'Room 5 bathroom': 'Towels on the floor, still wet.', 'Room 6': 'Cards on the carpet. The game stopped in the middle.', 'Room 6 bathroom': 'Clear glass on the sink. Careful.', 'Family suite': 'Toys. There is a family staying here.', 'Suite bathroom': 'Small footprints on the tiles.', Kitchenette: 'Kettle is hot.', 'Upper landing': 'Out here you can hear the whole walkway.', 'Linen store': 'Shelves to the ceiling. Look behind them.', 'Room 8': 'Money bands on the table.', 'Room 9': 'Three beds pushed apart. They all sleep here.', 'Back landing': 'Doors on every side. Pick one each.', 'Upper walkway': 'You can see every car from up here. So could they.' },
};

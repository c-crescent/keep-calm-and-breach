/* What the mountain lodge looks and sounds like, and the traces of tonight. See house.ts and story.ts. */
import { night, windowPane as win } from '../scene.ts';
import type { Story } from '../story.ts';

const logs = (x: number, y: number, w: number, n: number) =>
  Array.from({ length: n }, (_, i) => `<path d="M${x} ${y + i * 22}h${w}" stroke="#1b1712" stroke-width="3"/>`).join(
    '',
  );
const pine = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -190l46 74h-22l40 62h-26l44 66h-164l44 -66h-26l40 -62h-22z" fill="#0c141a"/><path d="M0 -190l20 32l-18 -8l-20 10zM-34 -60l34 12l36 -14l14 22l-50 8l-46 -4z" fill="#8fa3b5" opacity=".5"/><path d="M-6 12h12v24h-12z" fill="#0c141a"/></g>`;
const picture = (lit: boolean) =>
  night(
    `<path d="M0 700l260 -330 190 210 220 -300 330 380 180 -170 420 330v80H0z" fill="#121b26"/><path d="M260 370l54 60l-40 -10l-34 26l-36 -4zM670 280l74 86l-50 -14l-36 34l-48 -20z" fill="#8fa3b5" opacity=".4"/>
    <rect x="300" y="560" width="640" height="256" fill="#2a221a"/>${logs(300, 574, 640, 11)}<path d="M250 568l330 -210 380 210z" fill="#1a1612"/><path d="M236 566l344 -222 396 222l-26 8l-370 -206l-318 206z" fill="#a9bac9"/><path d="M800 380h56v92l-56 -32z" fill="#1c1a19"/><path d="M794 370h68v16h-68z" fill="#a9bac9"/>${lit ? '<path d="M828 366q-26 -40 6 -72t-10 -84" stroke="#59636e" stroke-width="16" fill="none" stroke-linecap="round" opacity=".45"/>' : ''}
    ${win(530, 440, lit, 100, 84)}${win(350, 640, lit, 110, 96)}${win(790, 640, false, 110, 96)}<rect x="580" y="640" width="100" height="176" fill="${lit ? '#4a3320' : '#0d1218'}"/><rect x="580" y="640" width="100" height="176" fill="none" stroke="#3a2f25" stroke-width="8"/><path d="M540 620h180v16h-180z" fill="#a9bac9"/>
    ${pine(120, 790, 1.2)}${pine(218, 806, 0.8)}${pine(1040, 800, 1)}${pine(1530, 800, 1.3)}`,
    'M590 816l-120 84h330l-110 -84z',
    'snow',
  );

// prettier-ignore
export const lodgeStory: Story = {
  title: 'The mountain lodge',
  place: 'Corran Pass',
  clock: [23, 8],
  weather: 'snow',
  ground: 'n',
  brief: ['The pass closed at four. An hour later a stolen van was found in a drift half a mile below the lodge, empty, with footprints leading up.',
    'The owners and their guests are cut off with whoever was in it. The road is gone, so nobody else is coming tonight.'],
  opening: 'All units, the lodge is yours. There are no cameras up here, and no backup until the plough gets through.',
  intel: { suspects: '7 to 10', hostages: '4 to 6' },
  goals: ['Two rifles are gone from the gun room, and we can only account for one. Find the other and bag it.'],
  ways: ['Great room, facing the fire', 'Games room, stairs beside you', 'Snowcat shed, near the cabin'],
  ending: { won: 'Lodge secured', lost: 'The lodge is lost.', quiet: 'The snow is still falling.', people: 'the guests', verb: 'are' },
  surfaces: { Kitchen: 't', Larder: 'g', Pantry: 'g', 'Boot room': 'g', 'Snowcat shed': 'g', Sauna: 'w', Bathroom: 't', 'Long corridor': 'c', Balcony: 'n', "Owners' room": 'c' },
  labels: { 'Great room': [22.8, 14.8], 'Dining room': [19.4, 8.8], Pantry: [25.5, 9.8], Kitchen: [11, 13.8], Larder: [5, 14], 'Games room': [9, 18.7], 'Gun room': [31.6, 8.8], 'Boot room': [31.6, 14], 'Snowcat shed': [38, 8.6], 'Changing cabin': [34.4, 22.7], Sauna: [38.2, 24.6],
    'Long corridor': [18, 14.3], 'Twin room': [17, 11.7], Bathroom: [21.4, 10.8], 'Pine room': [26.8, 10.8], 'Bunk room': [9, 18.6], Study: [31.6, 11.6], "Owners' room": [38, 14.4], Balcony: [32, 17.3] },
  paths: [[19, 24, 5, 5], [0, 20, 2, 3], [42, 9, 3, 5], [30, 18, 4, 2]],
  light: {
    ambient: ['#616c80', '#4c4a52', '#454857'], dark: '#0b0e14', wall: '#3f3a36',
    lamps: [
      [0, 19.6, 15.6, 7.5, '#ff8a3a', 'fire'], [0, 22.4, 18.4, 7.5, '#ff8a3a', 'fire'], [0, 21, 17, 3, '#ff8a3a', 'fire'], [0, 27.4, 21.4, 4, '#ffc67a'], [0, 16, 13.6, 3.4, '#ffc67a'], [0, 19, 9.6, 4.4, '#ffc67a'], [0, 26, 9.8, 3, '#d8dce0'],
      [0, 11, 14.4, 4.6, '#ffdca8'], [0, 5, 13.6, 2.8, '#d8dce0', 'tube'], [0, 9, 20.2, 4.6, '#ffd590'], [0, 32, 9, 3.6, '#ffc67a'], [0, 32, 14.4, 3.6, '#d8dce0'], [0, 38, 14, 4.4, '#d8dce0', 'tube'], [0, 38, 8.4, 3, '#d8dce0'],
      [0, 34.6, 23.6, 3.6, '#ffc67a'], [0, 39.4, 22, 4.4, '#ff7a30', 'fire'], [0, 21.5, 25, 4.4, '#ffc67a'], [0, 1.6, 21.5, 3.4, '#ffc67a'], [0, 42.6, 11.5, 3.4, '#ffc67a'], [0, 34.4, 18.8, 3.4, '#ffc67a'],
      [1, 19.5, 13.9, 4.6, '#ffc67a'], [1, 6.5, 14, 3, '#ffc67a'], [1, 32.6, 14, 3, '#9fb8e8'], [1, 17, 9.4, 3, '#ffd98a'], [1, 21.4, 10, 3, '#d8e4ea'], [1, 28.4, 8.6, 3.6, '#ffc67a'], [1, 9, 19.6, 4.4, '#ffd590'],
      [1, 32.4, 9.8, 3, '#8fc4ff'], [1, 40.4, 10.6, 5, '#ffc67a'], [1, 37, 15, 3, '#9fb8e8']],
  },
  beacons: [[12, 28.4], [28, 28.4]],
  picture,
  decor: [
    [0, 'rug', 17, 18, 5, 3], [0, 'embers', 20, 16, 2, 2], [0, 'antlers', 17, 12, 1, 1], [0, 'antlers', 24, 12, 1, 1], [0, 'mat', 21, 22, 1, 1], [0, 'snowprints', 21, 21, 1, 1], [0, 'snowprints', 22, 20, 1, 1, 30], [0, 'mug', 17, 16, 1, 1], [0, 'mug', 17, 17, 1, 1], [0, 'blanket', 24, 17, 1, 1, 90], [0, 'books', 19, 14, 1, 1], [0, 'keys', 15, 22, 2, 1], [0, 'lamp', 27, 21, 1, 1], [0, 'chairdown', 16, 14, 1, 1, 70],
    [0, 'plates', 17, 9, 4, 1], [0, 'chair', 16, 9, 1, 1], [0, 'chair', 21, 9, 1, 1, 180], [0, 'chairdown', 19, 10, 1, 1, 30], [0, 'antlers', 22, 8, 1, 1], [0, 'tins', 24, 9, 1, 1],
    [0, 'hob', 10, 12, 1, 1], [0, 'sink', 13, 12, 1, 1], [0, 'bread', 11, 14, 1, 1], [0, 'tins', 6, 14, 1, 1], [0, 'balls', 7, 19, 4, 2], [0, 'cue', 11, 21, 2, 1, 20], [0, 'poster', 6, 18, 1, 1], [0, 'bottles', 5, 21, 1, 1], [0, 'snowprints', 3, 21, 1, 1, 90], [0, 'snowprints', 5, 20, 1, 1, 70],
    [0, 'rifles', 30, 7, 3, 1], [0, 'shells', 31, 9, 2, 1], [0, 'skis', 30, 12, 1, 1], [0, 'shoes', 32, 14, 1, 1], [0, 'shoes', 31, 13, 1, 1, 60], [0, 'snowprints', 31, 16, 1, 1], [0, 'coats', 32, 12, 1, 1],
    [0, 'tools', 38, 7, 1, 1], [0, 'oil', 37, 14, 1, 1], [0, 'snowprints', 39, 11, 1, 1, 90], [0, 'skis', 36, 7, 1, 1], [0, 'towel', 33, 24, 1, 1], [0, 'lamp', 35, 25, 1, 1], [0, 'embers', 39, 21, 1, 1], [0, 'puddle', 37, 23, 1, 1], [0, 'snowprints', 34, 21, 1, 1, 180],
    [1, 'rug', 5, 13, 6, 2], [1, 'rug', 13, 13, 6, 2], [1, 'rug', 28, 13, 5, 2], [1, 'antlers', 13, 13, 1, 1], [1, 'antlers', 29, 13, 1, 1], [1, 'lamp', 19, 13, 1, 1], [1, 'plant', 24, 13, 1, 1], [1, 'snowprints', 5, 14, 1, 1, 90], [1, 'snowprints', 8, 14, 1, 1, 90], [1, 'frames', 11, 13, 1, 1],
    [1, 'suitcase', 16, 10, 1, 1], [1, 'nightlight', 17, 8, 1, 1], [1, 'towel', 20, 9, 1, 1], [1, 'sink', 20, 11, 1, 1], [1, 'suitcase', 25, 10, 1, 1], [1, 'clothes', 27, 11, 1, 1], [1, 'lamp', 28, 8, 1, 1], [1, 'cards', 8, 19, 2, 1], [1, 'shoes', 6, 18, 1, 1], [1, 'clothes', 10, 17, 1, 1], [1, 'teddy', 12, 21, 1, 1],
    [1, 'laptop', 32, 9, 1, 1, 90], [1, 'phonedown', 30, 10, 1, 1], [1, 'papers', 31, 11, 1, 1], [1, 'antlers', 37, 9, 1, 1], [1, 'rug', 36, 11, 3, 3], [1, 'lamp', 40, 10, 1, 1], [1, 'snowprints', 32, 16, 1, 1], [1, 'snowprints', 31, 17, 1, 1, 90]],
  notes: {
    'Great room': 'Fire\'s been fed in the last half hour. You can\'t see past the chimney.', 'Dining room': 'Table laid for eight. One chair on the floor.', Pantry: 'Dry goods, and a way through to the guns.', Kitchen: 'Pan on the stove, still warm.', Larder: 'Meat hooks. Nothing living, I hope.', 'Games room': 'Game stopped halfway. Snow on the floorboards.', 'Gun room': 'Cabinet\'s open. I count two rifles missing.', 'Boot room': 'More boots than guests.', 'Snowcat shed': 'Engine\'s cold. Keys are gone.', 'Changing cabin': 'Clothes on the pegs. Somebody\'s in there.', Sauna: 'Stove\'s lit. Hot as an oven.',
    'Long corridor': 'You can see end to end. So can anyone who opens a door.', 'Twin room': 'Two cases, half unpacked.', Bathroom: 'Two doors. Lock\'s broken.', 'Pine room': 'Bed\'s been slept in.', 'Bunk room': 'Cards on the table, four hands dealt.', Study: 'Phone line\'s been cut.', "Owners' room": 'Drawers turned out on the bed.', Balcony: 'Fresh prints in the snow. They go to the edge and back.' },
};

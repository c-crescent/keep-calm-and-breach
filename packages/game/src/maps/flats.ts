/* What the apartment block looks and sounds like, and the traces of tonight. See house.ts and story.ts. */
import { night, windowPane as win } from '../scene.ts';
import type { Story } from '../story.ts';

const picture = (lit: boolean) =>
  night(
    `<path d="M200 290h900v526h-900z" fill="#1c1f27"/><path d="M186 270h928v24h-928z" fill="#10141b"/><path d="M560 560h180v256h-180z" fill="#07090d"/>${lit ? '<path d="M560 560h180v256h-180z" fill="#ff9d45" opacity=".16"/>' : ''}
    ${[0, 1].map((r) => [230, 350, 470, 600, 730, 850, 970].map((x, i) => win(x, 320 + r * 120, lit && [1, 4, 9, 12, 13].includes(i + r * 7), 84, 78)).join('')).join('')}
    <path d="M200 548h900v14h-900z" fill="#262b35"/>${[230, 350, 850, 970].map((x, i) => win(x, 600, lit && i === 1, 84, 78)).join('')}
    <rect x="462" y="640" width="72" height="176" fill="${lit ? '#b8c79a' : '#0d1218'}"/><path d="M498 640v176" stroke="#1c1f27" stroke-width="5"/><path d="M446 622h104v16h-104z" fill="#10141b"/><rect x="766" y="690" width="64" height="126" fill="#0d1218"/>
    ${[850, 970].map((x) => `<path d="M${x - 8} 522h100v8h-100zM${x - 8} 490h100" stroke="#3a4250" stroke-width="4" fill="#3a4250"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${x - 6 + i * 19} 490v32" stroke="#3a4250" stroke-width="3"/>`).join('')}`).join('')}
    <path d="M870 270v-58M850 226h40M858 212h24" stroke="#2c3340" stroke-width="5"/>`,
    'M430 816l-80 84h300l-86 -84z',
  );

// prettier-ignore
export const flatsStory: Story = {
  title: 'The apartment block',
  place: 'Tanner Court',
  clock: [0, 50],
  brief: ['A gang has run its business from the top floor for months, knocking through from flat to flat. Tonight a neighbour rang us. They saw the first car, blocked the corridor and took whoever was at home.',
    'The barricade cannot be moved. The way past it is through people\'s homes, by the holes the gang made. The doors are thin, and so is everything else.'],
  opening: 'All units, the block is yours. Keep it down, everybody hears everything in there.',
  intel: { suspects: '8 to 10', hostages: '7 to 9' },
  goals: ['The gang\'s accounts are in one of the rooms. Without them there is no case. Find them and bag them.', 'Leon Strake runs the gang. Take him alive.'],
  ways: ['Entrance hall, by the front stairs', 'Back hall, by the other stairs', 'Between the blocks, near both'],
  ending: { won: 'Tanner Court secured', lost: 'Tanner Court is lost.', quiet: 'The corridor is quiet.', people: 'the neighbours', verb: 'are' },
  surfaces: { 'Entrance hall': 't', "Caretaker's office": 'c', Laundry: 't', 'Bike store': 'g', 'Flat 1 kitchen': 't', 'Back hall': 't', 'Bin store': 'g', 'Flat 2 kitchen': 't', 'Flat 2 bathroom': 't', 'Empty shop': 'g', Corridor: 'c', 'Flat 3 kitchen': 't', 'Flat 3 bathroom': 't', 'Flat 4 bathroom': 't', 'Flat 5 bathroom': 't', 'Flat 7 kitchen': 't', 'Flat 1 bedroom': 'c', 'Flat 2 bedroom': 'c', 'Flat 3 bedroom': 'c', 'Flat 4 bedroom': 'c', 'Flat 5 bedroom': 'c', 'Flat 7 bedroom': 'c', Balcony: 'r' },
  labels: { 'Entrance hall': [14, 21.2], Laundry: [6.1, 17.2], 'Bike store': [5.5, 9.4], "Caretaker's office": [7.2, 21.6], 'Back hall': [40.4, 5.4], 'Bin store': [40.4, 15.4], 'Empty shop': [31, 16.6], Corridor: [13.6, 14.4], 'Flat 3 living room': [17, 10.9], 'Flat 5 living room': [24.6, 9.3], 'Flat 6': [36.4, 8.6], 'Flat 7 living room': [23.5, 17.6], 'Flat 8': [36, 18.6], 'Flat 2 bathroom': [28.1, 9.3], 'Flat 2 living room': [34, 5.6], 'Flat 1 living room': [15, 13.6], 'Flat 2 bedroom': [33.2, 11.8], 'Flat 4 living room': [12, 17.7], 'Flat 5 bedroom': [31, 9.3], 'Flat 7 kitchen': [31, 17.9], 'Flat 5 bathroom': [25.7, 5.2], 'Flat 3 bedroom': [10.5, 9.4], 'Flat 1 kitchen': [11, 9.3], 'Flat 1 bedroom': [16, 10], 'Flat 2 kitchen': [28, 5.2], 'Flat 4 bedroom': [5.5, 18.7], 'Flat 4 bathroom': [5.9, 22], 'Flat 7 bedroom': [22.3, 23.2], 'Flat 3 kitchen': [17, 6.3], 'Flat 3 bathroom': [11, 6.4] },
  holes: ['Hole from bike store to flat 1', 'Hole from flat 2 to the shop', 'Hole from flat 3 to flat 5', 'Hole from flat 5 to flat 6', 'Hole from flat 7 to flat 8'],
  machines: [['washer', { f: 0, x: 3, y: 15 }]],
  paths: [[11, 25, 7, 3], [20, 0, 5, 28], [37, 0, 7, 2], [44, 13, 3, 5]],
  // Midnight in a tired building: sodium orange outside, failing tubes in the halls, televisions left on at home
  light: {
    ambient: ['#4a4a55', '#504e52', '#4b484f'], dark: '#100f12', wall: '#3b3b3e',
    lamps: [
      [0, 14, 20.6, 5.6, '#cfe0c4', 'tube'], [0, 18, 22, 3, '#2f9a60'], [0, 6.5, 21.8, 4, '#ffd9a0'], [0, 5.6, 15, 5, '#d8ecf0'], [0, 5.6, 8.9, 3.6, '#ffb060'], [0, 14.6, 13.2, 4.4, '#6fb2ff', 'tv'], [0, 11, 9, 3.4, '#eaf2f4'], [0, 15.6, 9.6, 3.2, '#ff9a6a'],
      [0, 40, 6, 5, '#cfe0c4'], [0, 40.4, 14.6, 4.4, '#ffb060', 'tube'], [0, 34, 4.6, 4.6, '#ffd9a0'], [0, 28, 4.4, 3.4, '#eaf2f4'], [0, 28, 8.8, 3, '#d8ecf0'], [0, 33.6, 11, 3.4, '#ff9a6a'], [0, 28, 15.4, 3.4, '#8fb4d8'], [0, 35.6, 14.6, 3, '#8fb4d8', 'tube'],
      [0, 22.5, 12, 6, '#ff9d45'], [0, 22.5, 20, 6, '#ff9d45'], [0, 14.6, 26, 4.4, '#ff9d45'], [0, 40.6, 1, 4, '#ff9d45'], [0, 45, 15, 4, '#ff9d45'],
      [1, 11.5, 14, 4.4, '#cfe0c4'], [1, 19, 14, 4, '#cfe0c4', 'tube'], [1, 27.4, 14, 3.4, '#ff5a48'], [1, 34, 14, 4.4, '#cfe0c4', 'tube'], [1, 41, 13.6, 3.4, '#2f9a60'],
      [1, 17, 9.6, 4.2, '#ffd9a0'], [1, 17, 6, 3, '#eaf2f4'], [1, 10.6, 9.4, 3.4, '#ff9a6a'], [1, 10.8, 6, 2.8, '#d8ecf0'], [1, 12, 17.6, 4.8, '#6fb2ff', 'tv'], [1, 5, 18.4, 3.4, '#ffd98a'], [1, 6, 21.6, 2.8, '#d8ecf0'],
      [1, 24.4, 9, 5, '#fff0cf'], [1, 25.4, 5, 2.8, '#d8ecf0', 'tube'], [1, 30.6, 9.4, 3.4, '#c46bff'], [1, 36.6, 8.6, 4.4, '#ffd9a0'],
      [1, 23.6, 18, 5, '#ffb060'], [1, 22.4, 23, 3.2, '#ff9a6a'], [1, 31, 17.8, 3.2, '#eaf2f4'], [1, 36.4, 18, 4.2, '#6fb2ff', 'tv'], [1, 37, 23, 3.4, '#ff9d45']],
  },
  beacons: [[9, 27.4], [27, 27.4]],
  picture,
  decor: [[0, 'mat', 14, 23, 1, 1], [0, 'news', 12, 22, 1, 1], [0, 'poster', 15, 17, 1, 1], [0, 'bike', 4, 7, 1, 1], [0, 'bike', 7, 7, 1, 1], [0, 'bike', 5, 10, 1, 1, 40], [0, 'washer', 3, 13, 1, 1], [0, 'washer', 3, 14, 1, 1], [0, 'washer', 3, 15, 1, 1], [0, 'washer', 3, 16, 1, 1], [0, 'washer', 7, 14, 1, 1], [0, 'washer', 7, 15, 1, 1], [0, 'basket', 5, 14, 1, 1], [0, 'puddle', 4, 18, 2, 1], [0, 'monitor', 5, 22, 1, 1], [0, 'phonedown', 8, 22, 1, 1], [0, 'rug', 14, 12, 3, 2], [0, 'hob', 10, 7, 1, 1], [0, 'sink', 12, 7, 1, 1], [0, 'mug', 13, 13, 1, 1], [0, 'poster', 40, 3, 1, 1], [0, 'bottles', 40, 16, 1, 1], [0, 'sink', 27, 3, 1, 1], [0, 'rug', 32, 7, 3, 1], [0, 'news', 31, 15, 1, 1], [0, 'poster', 27, 14, 1, 1], [0, 'clothes', 32, 11, 1, 1],
      [1, 'shoes', 15, 13, 1, 1], [1, 'glass', 22, 14, 1, 1], [1, 'glass', 25, 13, 1, 1], [1, 'mat', 12, 14, 1, 1], [1, 'mat', 36, 13, 1, 1], [1, 'framedown', 28, 14, 1, 1], [1, 'bush', 31, 14, 1, 1], [1, 'hob', 15, 5, 1, 1], [1, 'sink', 18, 5, 1, 1], [1, 'toys', 13, 19, 1, 1], [1, 'teddy', 4, 18, 1, 1], [1, 'dinnerbox', 13, 18, 1, 1], [1, 'cash', 23, 10, 2, 1], [1, 'holdall', 21, 8, 1, 1], [1, 'tools', 21, 9, 2, 1], [1, 'phonelit', 27, 11, 1, 1], [1, 'clothes', 30, 11, 1, 1], [1, 'laptop', 37, 9, 1, 1], [1, 'plant', 34, 10, 1, 1], [1, 'glass', 34, 8, 1, 1, 40], [1, 'hob', 30, 16, 1, 1], [1, 'sink', 32, 16, 1, 1], [1, 'rug', 23, 17, 3, 1], [1, 'bottles', 20, 19, 1, 1], [1, 'suitcase', 21, 23, 1, 1], [1, 'tools', 34, 17, 1, 1], [1, 'bush', 34, 23, 1, 1], [1, 'bush', 35, 23, 1, 1], [1, 'washing', 36, 22, 3, 1], [1, 'nightlight', 4, 21, 1, 1], [1, 'frames', 16, 8, 1, 1], [0, 'frames', 32, 3, 1, 1], [0, 'dinnerbox', 27, 5, 1, 1], [0, 'clothes', 16, 9, 1, 1], [0, 'bottles', 23, 16, 1, 1], [0, 'puddle', 21, 9, 2, 1], [0, 'puddle', 22, 18, 2, 1], [0, 'exit', 18, 23, 1, 1, 180], [1, 'exit', 41, 13, 1, 1], [1, 'pills', 26, 8, 1, 1], [1, 'monitor', 24, 10, 1, 1], [1, 'bottles', 24, 20, 1, 1], [1, 'cushion', 26, 19, 1, 1], [1, 'towel', 25, 5, 1, 1], [1, 'towel', 4, 21, 1, 1], [1, 'mug', 17, 9, 1, 1], [1, 'shoes', 35, 14, 1, 1]],
  notes: {
    'Entrance hall': 'Letterboxes kicked open. Stairs on the right.', "Caretaker's office": 'Phone is off the hook. The caretaker tried.', Laundry: 'A machine is still running. Somebody left in a hurry.', 'Bike store': 'Hole in the wall. They have been coming and going through here.', 'Flat 1 living room': 'Television is on. Nobody is watching it.', 'Flat 1 kitchen': 'Brick dust on the worktop.', 'Flat 1 bedroom': 'Bed is still warm.',
    'Back hall': 'Second stairs. These come out behind the barricade.', 'Bin store': 'It smells as you would expect.', 'Flat 2 living room': 'Family photos. Good people, by the look of it.', 'Flat 2 kitchen': 'Supper for two, untouched.', 'Flat 2 bathroom': 'They came through the bathroom wall.', 'Flat 2 bedroom': 'Clothes everywhere. Somebody packed.', 'Empty shop': 'Closed for years. The shutters are new.',
    Corridor: 'Doors, mattresses, a wardrobe. Nobody is getting through that.', 'Flat 3 living room': 'Hole in the far wall. Next door is theirs.', 'Flat 3 kitchen': 'Kettle is hot.', 'Flat 3 bedroom': 'Quiet. Too tidy.', 'Flat 3 bathroom': 'Barely room to turn round.', 'Flat 4 living room': 'Toys on the floor. There are children living here.', 'Flat 4 bedroom': 'Two small beds. Check under them.', 'Flat 4 bathroom': 'Night light is on.',
    'Flat 5 living room': 'This is where they run it from. Money, bags, tools.', 'Flat 5 bathroom': 'No other way out.', 'Flat 5 bedroom': 'Nobody lives here. They only sleep here.', 'Flat 6': 'One room, and a hole where the wardrobe was.', 'Flat 7 living room': 'Bottles everywhere. This is where the gang drinks.', 'Flat 7 bedroom': 'Suitcase, half packed.', 'Flat 7 kitchen': 'Narrow. The hole goes straight through to flat 8.', 'Flat 8': 'Plaster on the carpet. That hole is new.', Balcony: 'You can see the whole street from up here.' },
};

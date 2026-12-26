/* What the corner shop and the flat above it look like, and the traces of tonight. See house.ts and story.ts. */
import { night, windowPane as win } from '../scene.ts';
import type { Story } from '../story.ts';

const picture = (lit: boolean) =>
  night(
    `<path d="M300 300h700v26h-700z" fill="#10161e"/><path d="M360 232h50v70h-50zM880 220h60v82h-60z" fill="#10161e"/><rect x="316" y="322" width="668" height="494" fill="#1b2028"/><path d="M130 420h170v396h-170zM1000 450h150v366h-150z" fill="#11171f"/>
    ${win(370, 380, false)}${win(500, 380, false)}${win(690, 380, lit)}${win(830, 380, false)}
    <path d="M316 560h668v52h-668z" fill="${lit ? '#6d2f2a' : '#33201f'}"/><path d="M340 586h190M550 586h60M630 586h130" stroke="${lit ? '#f0d9a8' : '#5b5042'}" stroke-width="16" stroke-linecap="round"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${316 + i * 55.7} 612h55.7l-8 34h-55.7z" fill="${i % 2 ? '#2a323c' : lit ? '#7a3a33' : '#3b2725'}"/>`).join('')}
    <rect x="340" y="656" width="450" height="136" fill="${lit ? '#4b4a3a' : '#0c1118'}"/>${[430, 520, 610, 700].map((x) => `<path d="M${x} 660v132" stroke="#12171d" stroke-width="${lit ? 26 : 5}"/>`).join('')}<path d="M340 700h450M340 744h450" stroke="#12171d" stroke-width="4"/><rect x="336" y="652" width="458" height="144" fill="none" stroke="#2c3744" stroke-width="7"/>
    <rect x="840" y="652" width="92" height="164" fill="${lit ? '#4b4a3a' : '#0d1218'}"/><rect x="840" y="652" width="92" height="164" fill="none" stroke="#2c3744" stroke-width="7"/><rect x="864" y="700" width="44" height="26" fill="#10161e"/>`,
    'M840 816l-110 84h270l-60 -84z',
  );

// prettier-ignore
export const shopStory: Story = {
  title: 'The corner shop',
  place: 'Tallow Street',
  clock: [4, 46],
  brief: ['The morning bread was still on the step when the driver found the shop door open. The till light was on and nobody answered.',
    'The family who run the shop live above it. Since then a neighbour has seen strangers at the upstairs window, and heard someone told to keep the children quiet.'],
  opening: 'All units, the shop is yours. A sniper team is watching the front.',
  intel: { suspects: '4 to 6', hostages: '3 to 5' },
  goals: ['The owner kept a second ledger, with names in it. The robbers are still here because they have not found it. Find it first, and bag it.'],
  ways: ['Shop door, facing the aisles', 'Stock room, or up to the terrace', 'Narrow stairs to the flat'],
  shut: ['a crowd has gathered on the corner', 'the yard gate has been chained', 'a lorry is blocking the street'],
  ending: { won: 'Shop secured', lost: 'The shop is lost.', quiet: 'The street is quiet.', people: 'the family', verb: 'is' },
  surfaces: { 'Shop floor': 't', 'Stock room': 'g', 'Cold room': 'g', 'Delivery passage': 'g', 'Back office': 'c', 'Roof terrace': 'r', Kitchen: 't', Bathroom: 't', "Children's room": 'c', 'Front bedroom': 'c' },
  labels: { 'Shop floor': [14.4, 19.7], 'Stock room': [6, 8.7], 'Cold room': [12.3, 5.4], 'Delivery passage': [12, 9.2], 'Back office': [16.4, 10.8], 'Side entry': [21.3, 9.6], 'Roof terrace': [9.6, 7.4], "Children's room": [11.6, 12.7], Bathroom: [15, 12.4], Kitchen: [18.8, 12.4], Landing: [21.5, 15.7], 'Front bedroom': [12, 15.4], 'Living room': [18.4, 19.7] },
  paths: [[0, 21, 27, 3], [24, 0, 3, 21], [5, 0, 3, 2]],
  // Just before dawn: a violet sky, the glow of the fridges, and the shop sign on the wet pavement
  light: {
    ambient: ['#625a7a', '#5f5a72', '#6a6070'], dark: '#120f18', wall: '#413a4a',
    lamps: [
      [0, 6.6, 15.5, 4.6, '#6fe0ff'], [0, 18.6, 14, 4.5, '#ffd27a'], [0, 14, 13, 4, '#fff0d8'], [0, 11, 18.4, 4, '#fff0d8', 'tube'],
      [0, 9, 22.2, 4.5, '#ff7ab8'], [0, 14, 22.2, 4.5, '#ffb45e'], [0, 19.5, 22, 4, '#ff7ab8'],
      [0, 6, 5.4, 4, '#ffd9a0'], [0, 12.4, 4, 3, '#a8e4ff'], [0, 16, 9.4, 3.6, '#ffc070'], [0, 21.4, 8.8, 2.6, '#ffd9a0'], [0, 25.2, 9, 4, '#ffc070'],
      [1, 10.8, 10.6, 3.4, '#ffa03c'], [1, 18.6, 10.9, 4, '#ffe3b0'], [1, 21.4, 14.8, 3, '#ffc98a'], [1, 10.6, 19.2, 4.6, '#ffb45e'], [1, 15.6, 17.5, 5.5, '#6fb2ff', 'tv'], [1, 21.6, 18.4, 3.4, '#ffb45e'], [1, 11, 8.4, 3, '#ffd9a0']],
  },
  beacons: [[6, 25], [17, 25]],
  picture,
  decor: [
    [0, 'mat', 19, 19, 1, 1], [0, 'bread', 18, 19, 1, 1], [0, 'till', 17, 14, 1, 1], [0, 'sweets', 18, 14, 2, 1], [0, 'news', 20, 16, 1, 1], [0, 'poster', 17, 12, 1, 1], [0, 'bottles', 10, 15, 1, 1], [0, 'glass', 11, 16, 1, 1], [0, 'tins', 14, 14, 1, 1], [0, 'tins', 16, 17, 1, 1], [0, 'basket', 16, 19, 1, 1], [0, 'mud', 11, 12, 1, 1], [0, 'mud', 13, 12, 1, 1, 90],
    [0, 'tins', 6, 6, 1, 1], [0, 'mud', 6, 3, 1, 1, 180], [0, 'bottles', 8, 8, 1, 1], [0, 'puddle', 11, 5, 1, 1], [0, 'coats', 12, 7, 1, 1], [0, 'laptop', 15, 9, 1, 1], [0, 'papers', 17, 9, 2, 1], [0, 'news', 21, 8, 1, 1], [0, 'shoes', 20, 8, 1, 1],
    [1, 'puddle', 9, 7, 2, 1], [1, 'puddle', 4, 4, 1, 1], [1, 'washing', 8, 4, 3, 1], [1, 'bush', 13, 5, 1, 1], [1, 'bush', 13, 6, 1, 1], [1, 'toys', 11, 7, 1, 1],
    [1, 'teddy', 12, 10, 1, 1], [1, 'nightlight', 11, 10, 1, 1], [1, 'towel', 15, 11, 1, 1], [1, 'hob', 17, 10, 1, 1], [1, 'sink', 19, 10, 1, 1], [1, 'mug', 18, 10, 1, 1], [1, 'chairdown', 19, 11, 1, 1, 20], [1, 'frames', 22, 14, 1, 1], [1, 'phonedown', 20, 14, 1, 1],
    [1, 'rug', 11, 16, 3, 2], [1, 'clothes', 13, 18, 1, 1], [1, 'lamp', 10, 19, 1, 1], [1, 'rug', 16, 16, 3, 3], [1, 'tv', 15, 16, 1, 3], [1, 'cushion', 17, 17, 1, 1, 30], [1, 'dinnerbox', 19, 18, 1, 1], [1, 'mug', 20, 18, 1, 1], [1, 'chair', 21, 18, 1, 1, 180], [1, 'plant', 22, 17, 1, 1]],
  notes: {
    'Shop floor': 'Shelves above head height. We can\'t see into the next aisle.', 'Stock room': 'Yard door\'s been forced. Boxes moved to make a wall.', 'Cold room': 'Freezing in here. You can\'t hear a thing outside.', 'Delivery passage': 'Tight. One at a time.', 'Back office': 'Safe\'s open and empty. So why are they still here?', 'Side entry': 'Post on the mat. Narrow stairs, no room to turn.',
    'Roof terrace': 'Washing left out in the rain. Terrace door\'s right there.', "Children's room": 'Night light\'s on. Bed\'s still warm.', Bathroom: 'Two doors. Mirror\'s cracked.', Kitchen: 'Breakfast laid out for four.', Landing: 'Phone\'s off the hook. Doors either side of the stairs.', 'Front bedroom': 'Curtains half open. They\'ve been watching the street.', 'Living room': 'Television\'s on, sound down.' },
};

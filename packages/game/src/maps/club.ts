/* What the nightclub looks and sounds like, and the traces of tonight. See house.ts and story.ts. */
import { night, windowPane as win } from '../scene.ts';
import type { Story } from '../story.ts';

const picture = (lit: boolean) =>
  night(
    `<path d="M210 350h860v26h-860z" fill="#10161e"/><rect x="226" y="372" width="828" height="444" fill="#181a24"/><path d="M226 560h828" stroke="#242838" stroke-width="7"/><rect x="60" y="470" width="166" height="346" fill="#10151d"/><rect x="1054" y="440" width="120" height="376" fill="#10151d"/>
    ${[270, 390].map((x) => win(x, 420, false, 84, 84)).join('')}${win(930, 420, lit, 84, 84)}
    <g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="13" stroke="${lit ? '#ff4fa0' : '#4a2a3c'}">${lit ? '<path d="M440 420v108h26q42 0 42 -54t-42 -54zM556 420v74q0 34 34 34t34 -34v-74M672 528v-108l70 108v-108M850 420h-58v108h58M792 474h46" stroke-width="34" opacity=".18"/>' : ''}<path d="M440 420v108h26q42 0 42 -54t-42 -54zM556 420v74q0 34 34 34t34 -34v-74M672 528v-108l70 108v-108M850 420h-58v108h58M792 474h46"/></g>
    <path d="M540 610h210v22h-210z" fill="${lit ? '#3fd0e0' : '#1f3a42'}"/><rect x="560" y="632" width="170" height="184" fill="${lit ? '#3a1d40' : '#0d1218'}"/><path d="M645 632v184" stroke="#181a24" stroke-width="7"/><path d="M576 700v40M714 700v40" stroke="#59606e" stroke-width="5"/>
    ${[280, 400, 820, 940].map((x, i) => `<rect x="${x}" y="640" width="78" height="118" fill="#0f131b"/><rect x="${x + 8}" y="648" width="62" height="102" fill="${lit ? ['#5b2a58', '#1f4c5c', '#6b3a2a', '#33306b'][i] : '#1b202a'}"/><path d="M${x + 16} 670h46M${x + 16} 684h30" stroke="${lit ? '#d8cfe0' : '#39404c'}" stroke-width="5"/>`).join('')}
    ${[470, 510, 780, 820].map((x) => `<path d="M${x} 816v-44" stroke="#8b7440" stroke-width="6"/>`).join('')}<path d="M470 776q20 18 40 0M780 776q20 18 40 0" stroke="#7a2436" stroke-width="6" fill="none"/>`,
    'M560 816l-130 84h360l-60 -84z',
  );

// prettier-ignore
export const clubStory: Story = {
  title: 'The nightclub',
  place: 'Canal Street',
  clock: [2, 24],
  brief: ['They came for the takings, upstairs, while the floor was full. Most of the crowd got out through the front when the first shot was fired. The rest are still inside.',
    'The music never stopped. It runs from the decks at the back of the dance floor, in plain view of the gallery above.'],
  opening: 'All units, the club is yours. The music is still on, so trust your eyes.',
  intel: { suspects: '7 to 10', hostages: '7 to 9' },
  goals: ['Dean Marlow told them when the takings are counted. He is in there with a gun like the rest. Take him alive and he will talk.'],
  ways: ['Foyer, onto the dance floor', 'Bottle store, behind the bar', 'Kitchens, or up the back stairs'],
  ending: { won: 'Nightclub secured', lost: 'The nightclub is lost.', quiet: 'The dance floor is empty.', people: 'the crowd', verb: 'is' },
  surfaces: { 'Dance floor': 'd', 'Main bar': 'p', 'Bottle store': 'g', 'Dressing room': 'c', Backstage: 'g', 'Toilet lobby': 't', Ladies: 't', Gents: 't', Foyer: 'p', Cloakroom: 'c', 'Service corridor': 'g', Cellar: 'g', Kitchen: 't', 'Loading bay': 'g',
    Gallery: 'p', 'Smoking terrace': 'r', 'VIP lounge': 'p', 'Back landing': 'g', "Manager's office": 'c', 'Counting room': 'g', 'Lighting room': 'g' },
  labels: { 'Dance floor': [20, 11.4], 'Main bar': [8, 9.6], 'Bottle store': [6, 5.8], 'Dressing room': [13.4, 4.9], Backstage: [20.4, 5.6], 'Toilet lobby': [8, 18.3], Ladies: [4.9, 22.6], Gents: [9.7, 21.4], Foyer: [16.4, 22.2], Cloakroom: [25.6, 23.7], 'Service corridor': [30, 11.8], Cellar: [34.4, 6.4], Kitchen: [34.4, 11.4], 'Loading bay': [34.4, 19.4],
    Gallery: [20, 8.4], 'Smoking terrace': [8, 12.8], 'VIP lounge': [24, 22.7], 'Back landing': [33, 22.9], "Manager's office": [34.4, 16.5], 'Counting room': [34.6, 12.8], 'Lighting room': [30, 12.6] },
  paths: [[13, 25, 7, 4], [38, 15, 4, 8], [0, 0, 2, 29]],
  light: {
    ambient: ['#434a5e', '#4b465c', '#46405a'], dark: '#0f0c15', wall: '#38334a',
    lamps: [
      [0, 16, 11, 5.5, '#ff3fa4', 'sweep', 'music'], [0, 23.5, 11, 5.5, '#2fb8ff', 'sweep', 'music'], [0, 20, 15.5, 6, '#8a4dff', 'sweep', 'music'], [0, 20.5, 9.4, 4.5, '#ff5fc0', 'beat', 'music'], [0, 14, 17, 3.5, '#2fe0c0', 'sweep', 'music'], [0, 25.5, 16, 4, '#ff7a3f', 'sweep', 'music'],
      [1, 16, 11, 5, '#ff3fa4', 'sweep', 'music'], [1, 23.5, 11, 5, '#2fb8ff', 'sweep', 'music'], [1, 20, 14.5, 6, '#8a4dff', 'sweep', 'music'],
      [0, 4.6, 12, 4.5, '#ffa04d'], [0, 8.5, 9.4, 4, '#ff5a8a'], [0, 5, 15, 3, '#ff5a8a'], [0, 6.5, 5, 4.5, '#cdd8e8', 'tube'], [0, 13.5, 4, 3.6, '#ffe2a8'], [0, 19, 4.5, 4, '#6fa8ff'], [0, 26, 4.5, 3.6, '#6fa8ff'],
      [0, 6.5, 18, 4, '#cfe4ea'], [0, 5, 22, 3.6, '#cfe4ea', 'tube'], [0, 10, 21.6, 3.6, '#cfe4ea'], [0, 16.5, 22, 5, '#ff8aa8'], [0, 24, 21.5, 4, '#ffd9a0'], [0, 25.6, 18.4, 2.4, '#2f9a60'],
      [0, 30, 5, 4, '#cdd8e8'], [0, 30, 13, 4.5, '#cdd8e8', 'tube'], [0, 34.5, 5.5, 4, '#9fc4e8'], [0, 34.5, 10.8, 4.4, '#eaf2f4'], [0, 34.5, 17, 4.5, '#ffd9a0'], [0, 34.4, 21.6, 3.6, '#ffd9a0'],
      [1, 13, 8, 3.4, '#ff5a8a'], [1, 27, 8, 3.4, '#2f9a60'], [1, 17, 18, 4, '#ff5a8a'], [1, 25, 18, 3.4, '#ff5a8a'], [1, 8, 12, 4.4, '#ffb060'], [1, 23.6, 21.8, 4.6, '#c46bff'], [1, 32.6, 22.4, 4.6, '#cdd8e8'],
      [1, 34, 16.8, 4.6, '#ffe0ae'], [1, 34.4, 10.6, 4.4, '#eaf2f4'], [1, 30, 14, 3.6, '#7f6bff', 'beat', 'music'], [1, 30, 9.4, 2.6, '#7f6bff'], [0, 16.5, 26, 4.6, '#ff5fb0'], [0, 39, 19.4, 4, '#ffd9a0']],
  },
  beacons: [[10, 28.4], [24, 28.4]],
  picture,
  decor: [
    [0, 'vinyl', 19, 8, 1, 1], [0, 'vinyl', 21, 8, 1, 1], [0, 'cables', 18, 7, 1, 1], [0, 'streamers', 15, 13, 2, 1], [0, 'streamers', 20, 15, 2, 1, 40], [0, 'streamers', 24, 11, 2, 1, 100], [0, 'heels', 19, 14, 1, 1], [0, 'heels', 16, 10, 1, 1, 60], [0, 'glass', 21, 12, 1, 1], [0, 'handbag', 25, 15, 1, 1], [0, 'phonelit', 18, 16, 1, 1], [0, 'phonelit', 23, 10, 1, 1, 70], [0, 'bottles', 14, 16, 1, 1], [0, 'exit', 25, 18, 1, 1, 180],
    [0, 'taps', 6, 13, 1, 1], [0, 'till', 6, 10, 1, 1], [0, 'cocktail', 5, 12, 1, 1, 90], [0, 'bottles', 9, 11, 1, 1], [0, 'stool', 7, 11, 1, 1], [0, 'stool', 8, 13, 1, 1], [0, 'stooldown', 9, 14, 1, 1, 40], [0, 'glass', 8, 12, 1, 1], [0, 'cocktail', 10, 11, 1, 1],
    [0, 'mud', 3, 5, 1, 1, 90], [0, 'bottles', 6, 4, 1, 1], [0, 'bulbs', 12, 3, 3, 1], [0, 'clothes', 13, 5, 1, 1], [0, 'cables', 21, 4, 2, 1], [0, 'cables', 26, 4, 1, 1, 90], [0, 'poster', 22, 3, 1, 1],
    [0, 'sink', 3, 23, 1, 1], [0, 'sink', 5, 23, 1, 1], [0, 'puddle', 4, 21, 2, 1], [0, 'sink', 11, 21, 1, 1, 90], [0, 'sink', 11, 22, 1, 1, 90], [0, 'poster', 5, 17, 1, 1], [0, 'poster', 8, 17, 1, 1],
    [0, 'mat', 16, 23, 1, 1], [0, 'till', 18, 21, 1, 1, 90], [0, 'rope', 14, 20, 1, 3], [0, 'poster', 16, 20, 1, 1], [0, 'coats', 24, 21, 1, 1], [0, 'coats', 27, 20, 1, 1], [0, 'tickets', 22, 20, 1, 1],
    [0, 'exit', 29, 3, 1, 1], [0, 'mud', 30, 14, 1, 1], [0, 'hob', 33, 9, 1, 1], [0, 'hob', 35, 9, 1, 1], [0, 'tins', 34, 12, 1, 1], [0, 'keg', 32, 3, 1, 1], [0, 'keg', 33, 5, 1, 1], [0, 'keg', 35, 6, 1, 1], [0, 'oil', 34, 18, 1, 1], [0, 'mud', 36, 19, 1, 1, 90], [0, 'holdall', 33, 23, 1, 1],
    [1, 'cocktail', 12, 8, 1, 1], [1, 'cocktail', 19, 7, 1, 1], [1, 'handbag', 16, 17, 1, 1], [1, 'glass', 22, 18, 1, 1], [1, 'phonelit', 13, 13, 1, 1], [1, 'poster', 15, 7, 1, 1], [1, 'exit', 27, 7, 1, 1],
    [1, 'puddle', 8, 9, 2, 1], [1, 'bush', 5, 9, 1, 1], [1, 'bush', 5, 10, 1, 1], [1, 'butts', 9, 13, 1, 1], [1, 'bottles', 6, 13, 1, 1],
    [1, 'bucket', 21, 21, 1, 1], [1, 'cocktail', 25, 23, 1, 1], [1, 'heels', 23, 21, 1, 1, 30], [1, 'monitor', 33, 17, 1, 1], [1, 'papers', 34, 15, 2, 1], [1, 'safeopen', 32, 19, 1, 1], [1, 'phonedown', 34, 18, 1, 1],
    [1, 'cash', 33, 10, 2, 1], [1, 'cash', 34, 12, 1, 1], [1, 'holdall', 32, 9, 1, 1], [1, 'faders', 30, 14, 1, 1, 90], [1, 'cables', 29, 11, 1, 1], [1, 'mud', 30, 22, 1, 1, 90], [1, 'exit', 32, 21, 1, 1]],
  notes: {
    'Dance floor': 'Lights are still going. Shoes, bags, phones ringing. Watch the gallery above.', 'Main bar': 'Drinks half finished. Somebody could be flat behind that bar.', 'Bottle store': 'Alley door\'s been used tonight. Wet footprints.', 'Dressing room': 'Mirror bulbs on. Costume rail\'s blocking the corner.', Backstage: 'The decks are through that door.', 'Toilet lobby': 'Bass comes right through the wall.', Ladies: 'Tap\'s running. Check the stall.', Gents: 'One stall. Door\'s shut.', Foyer: 'Ropes knocked over. They all left at once.', Cloakroom: 'Two hundred coats, and nobody came back for them.',
    'Service corridor': 'Staff only. Long and straight, no cover to speak of.', Cellar: 'Cold. Barrels stacked to the wall.', Kitchen: 'Fryer\'s still hot.', 'Loading bay': 'Their van should be here. So how were they leaving?',
    Gallery: 'You can see the whole floor from the rail. So can they.', 'Smoking terrace': 'Air, at last. One way on, one way off.', 'VIP lounge': 'Ice hasn\'t melted yet.', 'Back landing': 'Door to the lounge, door to the office.', "Manager's office": 'Safe\'s open. Phone\'s off the hook.', 'Counting room': 'Cash all over the table. They never finished.', 'Lighting room': 'Every light in the place runs from this desk.' },
};

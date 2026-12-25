/* What the office building looks and sounds like, and the traces of tonight. See house.ts and story.ts. */
import { night, windowPane as win } from '../scene.ts';
import type { Story } from '../story.ts';

const picture = (lit: boolean) =>
  night(
    `<path d="M240 540h820v276h-820z" fill="#18202a"/><path d="M420 330h420v212h-420z" fill="#1b2430"/><path d="M228 528h844v14h-844zM408 318h444v14h-444z" fill="#10161e"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => win(432 + i * 68, 344, lit && [1, 4].includes(i), 58, 80)).join('')}${[0, 1, 2, 3, 4, 5].map((i) => win(432 + i * 68, 436, lit && i === 2, 58, 80)).join('')}
    ${[0, 1, 2, 3, 4, 8, 9, 10].map((i) => win(256 + i * 72, 560, lit && [0, 3, 9].includes(i), 62, 104)).join('')}${[0, 1, 2, 3, 9, 10].map((i) => win(256 + i * 72, 682, lit && [2, 10].includes(i), 62, 104)).join('')}
    <path d="M556 640h244v176h-244z" fill="${lit ? '#8fc3e8' : '#0d1218'}" ${lit ? 'opacity=".55"' : ''}/><path d="M556 640v176M617 640v176M678 640v176M739 640v176M800 640v176M556 700h244" stroke="#10161e" stroke-width="6"/><path d="M540 624h276v18h-276z" fill="#2a3644"/>
    <path d="M930 330v-90M916 262h28M922 246h16" stroke="#2c3642" stroke-width="5"/><circle cx="930" cy="236" r="6" fill="${lit ? '#ff5a48' : '#4a2422'}"/>${lit ? '<circle cx="930" cy="236" r="30" fill="#ff5a48" opacity=".16"/>' : ''}
    <path d="M868 470h150v58h-150z" fill="#141b24"/><path d="M880 482h126M880 496h126M880 510h126" stroke="#222d3a" stroke-width="5"/>`,
    'M540 816l-70 84h420l-76 -84z',
  );

// prettier-ignore
export const officeStory: Story = {
  title: 'The office',
  place: 'Alder House, Quay Road',
  clock: [21, 40],
  brief: ['A firm closed its doors on two hundred people last month. Tonight some of them came back, armed, with the people who were working late as their hostages and a bomb somewhere in the building.',
    'The timer gives us ten minutes, and nobody will tell us which room it is in. Most of the inside walls are glass: they see through them as well as you do, and shots go straight through.'],
  opening: 'All units, the building is yours. Ten minutes on the clock. Find it.',
  intel: { suspects: '11 to 13', hostages: '8 to 10' },
  goals: ['It is somewhere in the building, and it goes off in ten minutes. Find it and make it safe. All of you carry a bomb disposal kit tonight.'],
  ways: ['Glass front, into reception', 'Straight onto the open floor', 'Shutter, next to the servers'],
  ending: { won: 'Alder House secured', lost: 'Alder House is lost.', quiet: 'The screens go dark, one by one.', people: 'the late shift', verb: 'is' },
  surfaces: { 'Open-plan office': 'c', 'Meeting room 1': 'c', 'Meeting room 2': 'c', Reception: 't', Kitchen: 't', 'Stair hall': 'g', 'Post room': 'g', 'Server room': 't', 'Loading bay': 'g', Landing: 't', "Director's office": 'p', Finance: 'c', 'Design studio': 'c', 'Legal office': 'c', 'Upper stair hall': 'g', 'Roof terrace': 'r' },
  labels: { 'Open-plan office': [13, 10.3], 'Meeting room 1': [6, 20.7], 'Meeting room 2': [12.8, 20], Reception: [21.4, 23.4], Kitchen: [29.5, 9.8], 'Stair hall': [28.6, 13.6], 'Post room': [28.4, 19.8], 'Server room': [39, 12], 'Loading bay': [39.4, 17.3], Landing: [18.4, 16.8], Boardroom: [11.9, 13.7], "Director's office": [12.4, 21.6], Finance: [25.2, 17.2], 'Design studio': [26.4, 13.6], 'Legal office': [26.6, 6.3], 'Upper stair hall': [33, 7], 'Roof terrace': [40, 14.2] },
  machines: [['servers', { f: 0, x: 38, y: 11 }]],
  paths: [[17, 28, 9, 3], [45, 15, 4, 7], [0, 7, 2, 7]],
  // After hours: most of the ceiling is off, and screens, standby lights and the machines light the rest
  light: {
    ambient: ['#414c60', '#424b5a', '#3e4654'], dark: '#0a0e14', wall: '#3a444e',
    lamps: [
      [0, 6.5, 6.4, 4.4, '#7fb8ff', 'tv'], [0, 12.5, 7, 4, '#dfe9f2'], [0, 19.6, 6.6, 4.2, '#7fb8ff'], [0, 7, 12, 4.2, '#7fb8ff'], [0, 15.6, 12, 4.4, '#ffd9a0'], [0, 23.6, 10.6, 3.2, '#8fe0c0'], [0, 3.6, 10, 3, '#2f9a60'], [0, 21, 9.4, 4, '#cfe0f0', 'tube'],
      [0, 6, 18.4, 4, '#cfe0f0'], [0, 13, 18, 3.6, '#6f8dff', 'tv'], [0, 21.4, 20, 5.4, '#ffe6bd'], [0, 21, 25, 4.6, '#cfe6ff'], [0, 29, 7, 4.6, '#ffe0b0'], [0, 32, 5.4, 2.4, '#7fd0ff'], [0, 28.4, 13, 4, '#cfe0c4', 'tube'], [0, 28.4, 19, 4, '#cfe0f0'],
      [0, 36, 11.6, 3.8, '#3d9bff'], [0, 41.6, 11.6, 3.8, '#3d9bff'], [0, 39, 13.2, 2.6, '#39d98a'], [0, 38, 16.4, 4.8, '#ffb060'], [0, 43.4, 19.6, 3.6, '#ffb060', 'tube'],
      [0, 21, 28.6, 5, '#cfe6ff'], [0, 46.4, 18, 5, '#ffb060'], [0, 0.8, 10, 3.6, '#2f9a60'],
      [1, 18.6, 15, 4, '#ffe6bd'], [1, 19.8, 21.6, 3, '#cfe0f0'], [1, 12, 16, 4.6, '#ffe0b0'], [1, 11.4, 21.8, 4, '#ffc27a'], [1, 25, 19.4, 4.4, '#7fb8ff'], [1, 26.6, 23, 3.4, '#cfe0f0', 'tube'], [1, 26.4, 11, 5, '#f0f4ff'], [1, 24.6, 13.6, 2.8, '#ff7ab0'],
      [1, 25, 4.6, 3.8, '#ffc27a'], [1, 33, 5, 3.8, '#cfe0c4', 'tube'], [1, 34, 12, 3, '#2f9a60'], [1, 40, 10, 4, '#6f8dff'], [1, 37.4, 15.4, 3.2, '#ffd9a0'], [1, 43.4, 9.6, 2.6, '#ff5a48']],
  },
  beacons: [[12, 28.6], [31, 28.6]],
  picture,
  decor: [[0, 'mat', 21, 26, 1, 1], [0, 'monitor', 21, 21, 1, 1], [0, 'phonedown', 22, 21, 1, 1], [0, 'mug', 28, 7, 1, 1], [0, 'dinnerbox', 29, 8, 1, 1], [0, 'sink', 28, 5, 1, 1], [0, 'papers', 9, 9, 2, 1], [0, 'papers', 21, 10, 2, 1], [0, 'chairdown', 10, 8, 1, 1, 50], [0, 'handbag', 17, 11, 1, 1], [0, 'plant', 3, 13, 1, 1], [0, 'coats', 24, 5, 1, 1], [0, 'exit', 3, 9, 1, 1],
    [0, 'papers', 5, 18, 2, 1], [0, 'laptop', 5, 17, 1, 1], [0, 'laptop', 12, 17, 1, 1], [0, 'mug', 13, 18, 1, 1], [0, 'phonelit', 11, 19, 1, 1], [0, 'news', 23, 24, 1, 1], [0, 'poster', 18, 16, 1, 1], [0, 'papers', 27, 19, 2, 1], [0, 'papers', 28, 18, 1, 1, 30], [0, 'exit', 29, 15, 1, 1], [0, 'cables', 37, 12, 2, 1], [0, 'tools', 38, 13, 1, 1], [0, 'cables', 42, 13, 2, 1], [0, 'monitor', 36, 13, 1, 1], [0, 'oil', 39, 19, 1, 1], [0, 'holdall', 41, 17, 1, 1],
    [1, 'laptop', 11, 22, 1, 1], [1, 'framedown', 14, 20, 1, 1], [1, 'glass', 12, 20, 1, 1], [1, 'papers', 11, 15, 2, 1], [1, 'glass', 12, 16, 1, 1], [1, 'chairdown', 13, 15, 1, 1, 30], [1, 'rug', 18, 16, 2, 1], [1, 'papers', 26, 20, 2, 1], [1, 'phonedown', 26, 23, 1, 1], [1, 'papers', 25, 10, 2, 1], [1, 'mug', 27, 11, 1, 1], [1, 'poster', 26, 8, 1, 1], [1, 'laptop', 24, 4, 1, 1], [1, 'papers', 26, 5, 2, 1], [1, 'exit', 33, 3, 1, 1], [1, 'plant', 36, 16, 1, 1], [1, 'puddle', 37, 11, 2, 1], [1, 'puddle', 41, 13, 2, 1], [1, 'bottles', 37, 15, 1, 1]],
  notes: {
    'Open-plan office': 'Half the screens are still on. Mind the gaps between the desks.', 'Meeting room 1': 'Glass on this side. They can see us from the whole floor.', 'Meeting room 2': 'Somebody left their phone. It keeps lighting up.', Reception: 'Visitors\' book is open. Last name in it is from last month.', Kitchen: 'Dinner is still in the box. They were working late.', 'Stair hall': 'Back stairs. Bare concrete, so keep your steps light.', 'Post room': 'Parcels everywhere. It could be any one of them.', 'Server room': 'Loud, and rows of racks. You will not hear anybody in here.', 'Loading bay': 'That is their van. Whatever they brought came in this way.',
    Landing: 'Glass all round. Stay low.', Boardroom: 'Long table, one chair over. They held their own meeting in here.', "Director's office": 'His photo is face down on the floor.', Finance: 'Dismissal letters, all over the desks.', 'Design studio': 'Big table, big windows. Not much to hide behind.', 'Legal office': 'Somebody has been reading the contracts.', 'Upper stair hall': 'Out to the terrace on the left, offices on the right.', 'Roof terrace': 'Wind and rain. The vents are the only cover.' },
};

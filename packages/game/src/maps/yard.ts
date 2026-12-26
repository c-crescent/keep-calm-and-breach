/* What the shipping yard looks like, and the traces of tonight. See house.ts and story.ts. */
import { night, windowPane as win } from '../scene.ts';
import type { Story } from '../story.ts';

const box = (x: number, y: number, c: string) =>
  `<rect x="${x}" y="${y}" width="220" height="102" fill="${c}"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${x + 12 + i * 18} ${y + 6}v90" stroke="#00000055" stroke-width="5"/>`).join('')}<rect x="${x}" y="${y}" width="220" height="102" fill="none" stroke="#0d1117" stroke-width="4"/>`;
const picture = (lit: boolean) =>
  night(
    `<path d="M1010 812V170M1180 812V170M940 190h520M1010 260l170 -70M1010 190l170 70M1300 190v150" stroke="#3d4650" stroke-width="12" fill="none"/><rect x="1270" y="330" width="60" height="34" fill="#8a4b32"/>
    <circle cx="1015" cy="168" r="12" fill="${lit ? '#fff3c4' : '#4a4a44'}"/><circle cx="1420" cy="188" r="12" fill="${lit ? '#fff3c4' : '#4a4a44'}"/>
    <rect x="70" y="420" width="330" height="396" fill="#1d222a"/><path d="M50 404h370v20H50z" fill="#2b323b"/>
    ${[110, 210, 310].map((x, i) => win(x, 460, lit && i === 1, 62, 80) + win(x, 600, lit && i === 2, 62, 80)).join('')}<rect x="206" y="716" width="66" height="96" fill="#2a3038"/>
    ${box(430, 710, '#7a3b30') + box(656, 710, '#2f5a6e') + box(452, 606, '#3f6248') + box(676, 606, '#8a6a2e') + box(540, 502, '#5a3d6a') + box(890, 710, '#4a535d')}`,
    'M200 816l-80 84h380l-200 -84z',
  );

// prettier-ignore
export const yardStory: Story = {
  title: 'The shipping yard',
  place: 'Eastern docks, berth 4',
  clock: [3, 40],
  brief: ['A gang that ships stolen goods out through the container port has been tipped off. They are holding the night crew and clearing out before the dawn sailing. A crane driver got one call out before the line went dead.',
    'The containers are stacked too high to see over, so know which lane you are in. Some of the crew are shut in steel containers. The control room upstairs in the office can release them.'],
  opening: 'All units, the yard is yours. It is dead quiet down there, so they will hear you walking.',
  intel: { suspects: '10 to 13', hostages: '6 to 8' },
  goals: ['The shipping manifest lists where everything has gone, and what leaves at dawn. Find it and bag it.', 'Marek Sula is the foreman, and runs it all from the inside. Take him alive.'],
  ways: ['Through the main gate, a few steps from the office door', 'Off a launch at the quayside, by the warehouse', 'Through the cut in the south fence, among the containers'],
  ending: { won: 'Port secured', lost: 'The port is lost.', quiet: 'The ship will not be sailing with that cargo.', people: 'the night crew', verb: 'is' },
  surfaces: { Warehouse: 'g', 'Loading bay': 'g', 'Stair hall': 'g', 'Break room': 't', 'Crew room': 't', Reception: 't', Landing: 'g', 'Records room': 'c', 'Control room': 't', "Manager's office": 'c', Quayside: 'x', 'Crane quay': 'x', Alley: 'x', 'Gate road': 'x', 'North lane': 'x', 'Main lane': 'x', 'Middle lane': 'x', 'South lane': 'x', 'Crane apron': 'x', 'Lorry park': 'x', 'Open container': 'g', 'Cut container': 'g', 'Red container': 'g', 'Blue container': 'g' },
  labels: { Warehouse: [6.6, 12.8], 'Loading bay': [13.5, 9.6], 'Stair hall': [4, 25.6], 'Break room': [8, 19.2], 'Crew room': [13, 21.2], Reception: [10, 25.2], Landing: [4, 19.2], 'Records room': [8, 21.2], 'Control room': [12.6, 21.4], "Manager's office": [10.5, 26.2], Quayside: [15, 4], 'Crane quay': [36, 4], Alley: [9, 16.4], 'Gate road': [30, 29.6], 'North lane': [24.5, 10.2], 'Main lane': [25, 15.8], 'Middle lane': [24, 20.2], 'South lane': [27.5, 26.6], 'Crane apron': [43.5, 10], 'Lorry park': [43.5, 27], 'Open container': [21, 12.7], 'Cut container': [36, 12.7], 'Red container': [22, 23.2], 'Blue container': [34, 23.2] },
  paths: [[0, 0, 0, 0]],
  painted: [[0, 18, 21, 8, 4, '#8a3f34'], [0, 30, 21, 8, 4, '#2f5f7c']],
  // Before dawn: white floodlight in pools down the lanes, sodium at the gate, one strip light over the desks
  light: {
    ambient: ['#46505e', '#55565c', '#505258'], dark: '#0d1014', wall: '#3c4148',
    lamps: [
      [0, 11, 29.6, 7, '#ffb060'], [0, 26, 30, 6, '#ffb060'], [0, 3, 3.6, 5, '#ff9d45'], [0, 12, 3.4, 6, '#dfe8ff'], [0, 28, 3.4, 6, '#dfe8ff', 'tube'], [0, 44, 3.6, 6, '#ff9d45'],
      [0, 8, 16, 4.5, '#ffb060', 'tube'], [0, 17, 9.6, 5.5, '#cfdcff'], [0, 32, 9.6, 5.5, '#cfdcff'], [0, 25, 15.4, 7, '#eaf0ff'], [0, 39, 15.4, 7, '#eaf0ff'], [0, 16.6, 20, 5, '#ff9d45'], [0, 32, 20, 6, '#cfdcff'],
      [0, 17, 26, 5, '#cfdcff'], [0, 28, 26, 5, '#ff9d45'], [0, 43, 10, 7, '#eaf0ff'], [0, 42.5, 25, 6, '#ff9d45'], [0, 21, 12.5, 2.6, '#ffd9a0'], [0, 22, 23, 3, '#8fd8a8'], [0, 34, 23, 3, '#8fd8a8'],
      [0, 6, 9, 5, '#ffe3b0'], [0, 9.6, 12, 4, '#ffd9a0', 'tube'], [0, 13.5, 9, 4, '#d8ecf0'], [0, 4, 24, 4, '#cfe0c4'], [0, 8, 20, 4, '#ffc98a'], [0, 13, 20, 4, '#d8ecf0'], [0, 10, 25, 5, '#ffe3b0'],
      [1, 4, 20, 4, '#cfe0c4'], [1, 7.6, 19.6, 4, '#ffd9a0', 'tube'], [1, 13.4, 19, 4.4, '#6fb2ff', 'tv'], [1, 9.6, 25, 5, '#ffc070']],
  },
  beacons: [[9, 33], [26, 33]],
  picture,
  decor: [
    [0, 'water', 0, 0, 50, 2], [0, 'bollard', 6, 2, 1, 1], [0, 'bollard', 16, 2, 1, 1], [0, 'bollard', 27, 2, 1, 1], [0, 'bollard', 35, 2, 1, 1], [0, 'bollard', 45, 2, 1, 1],
    [0, 'lanemark', 16, 15, 29, 1], [0, 'lanemark', 16, 9, 22, 1], [0, 'lanemark', 16, 26, 22, 1], [0, 'bays', 39, 19, 9, 7], [0, 'gantry', 40, 6, 7, 8],
    [0, 'oil', 37, 26, 1, 1], [0, 'oil', 44, 27, 1, 1], [0, 'puddle', 30, 9, 2, 1], [0, 'puddle', 17, 15, 2, 1], [0, 'news', 26, 20, 1, 1], [0, 'butts', 25, 25, 1, 1], [0, 'tools', 26, 23, 1, 1], [0, 'papers', 22, 26, 1, 1], [0, 'shells', 31, 15, 1, 1],
    [0, 'holdall', 5, 13, 1, 1], [0, 'bottles', 3, 6, 1, 1], [0, 'cash', 14, 8, 1, 1],
    [0, 'mat', 9, 26, 1, 1], [0, 'mug', 12, 20, 1, 1], [0, 'cards', 7, 20, 1, 1], [0, 'coats', 14, 21, 1, 1], [0, 'phonedown', 11, 25, 1, 1], [0, 'chairdown', 9, 24, 1, 1, 30], [0, 'exit', 9, 26, 1, 1],
    [0, 'mat', 22, 22, 1, 1], [0, 'mug', 24, 23, 1, 1], [0, 'clothes', 31, 22, 1, 1],
    [1, 'papers', 9, 18, 1, 1], [1, 'monitor', 14, 19, 1, 1], [1, 'phonelit', 14, 18, 1, 1], [1, 'mug', 12, 19, 1, 1], [1, 'chair', 13, 19, 1, 1], [1, 'laptop', 10, 24, 1, 1], [1, 'bottles', 11, 24, 1, 1], [1, 'rug', 9, 24, 3, 2], [1, 'exit', 3, 18, 1, 1]],
  notes: {
    Warehouse: 'Half the shelves are stripped. They have been loading for hours.', 'Loading bay': 'Pallets wrapped and labelled, ready to go.', 'Stair hall': 'Control room is up these stairs.', 'Break room': 'Cards dealt, coffee cold.', 'Crew room': 'Jackets still on the hooks. The crew never left.', Reception: 'Visitor book is open. Nobody has signed since six.', Landing: 'Someone is moving about up here.', 'Records room': 'Drawers pulled out and emptied.', 'Control room': 'The release for the steel containers is on this desk.', "Manager's office": 'Safe door hanging open.',
    Quayside: 'Moorings are slack. The ship sails at dawn.', 'Crane quay': 'Open water on one side. Stay off the edge.', Alley: 'Narrow, with a door at each side.', 'Gate road': 'Staff cars, and a van with its back doors open.', 'North lane': 'Stacked three high. Check the gaps.', 'Main lane': 'Long and straight. Our sniper has this one.', 'Middle lane': 'Red box here has a voice inside.', 'South lane': 'Forklift still warm.', 'Crane apron': 'Crane legs give some cover. Not much.', 'Lorry park': 'Three rigs, loaded and pointed at the gate.', 'Open container': 'Open both ends. A way through.', 'Cut container': 'Somebody slept in here.', 'Red container': 'Crew, shut in the dark.', 'Blue container': 'More of the crew. Get them out of here.' },
};

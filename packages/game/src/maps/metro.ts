/* What the metro station looks and sounds like, and the traces of tonight. See house.ts and story.ts. */
import { night } from '../scene.ts';
import type { Story } from '../story.ts';

const lamp = (x: number, lit: boolean) =>
  `<path d="M${x} 816v-190" stroke="#26303c" stroke-width="10"/><circle cx="${x}" cy="618" r="14" fill="${lit ? '#ffe3a6' : '#3a424c'}"/>${lit ? `<circle cx="${x}" cy="618" r="70" fill="#ffd98a" opacity=".14"/>` : ''}`;
const picture = (lit: boolean) =>
  night(
    `<rect x="220" y="470" width="880" height="346" fill="#1b222c"/><path d="M190 470h940v-34h-940z" fill="#11161e"/><path d="M300 436q360 -120 720 0z" fill="#1d2531"/>
    <rect x="360" y="500" width="600" height="74" rx="8" fill="#10151d" stroke="#2c3744" stroke-width="5"/><circle cx="412" cy="537" r="25" fill="none" stroke="${lit ? '#ff5f6d' : '#4a3036'}" stroke-width="9"/><path d="M374 537h76" stroke="${lit ? '#7fc4ff' : '#33434c'}" stroke-width="11"/><text x="690" y="552" text-anchor="middle" font-size="42" font-weight="800" letter-spacing="5" fill="${lit ? '#eef3f7' : '#56606b'}">QUAY CENTRAL</text>
    <path d="M330 816v-210h240v210zM750 816v-210h240v210z" fill="${lit ? '#c9a45e' : '#0d1218'}"/><path d="M450 606v210M870 606v210M330 640h240M750 640h240" stroke="#1b222c" stroke-width="7"/>
    <path d="M610 816v-200h100v200z" fill="#0a0d12"/><path d="M620 700h80M628 728h64M636 756h48M644 784h32" stroke="#2c3744" stroke-width="6"/>
    ${lamp(170, lit)}${lamp(1110, lit)}`,
    'M500 816l-110 84h540l-110 -84z',
  );

// prettier-ignore
export const metroStory: Story = {
  title: 'The metro station',
  place: 'Quay Central, last train',
  clock: [23, 50],
  brief: ['Armed robbers running from a jeweller\'s went down into the station, and our cars sealed the street behind them. They stopped the last train at the platform and took everyone on it, the driver too.',
    'They brought tear gas and wear masks against it. The platforms are long and bare, and the train is a row of small rooms with a door to each side. You each have a smoke grenade on loan: use it before you cross.'],
  opening: 'All units, the station is yours. Trains are stopped on both sides of you. Watch for gas.',
  intel: { suspects: '11 to 14', hostages: '9 to 11' },
  goals: ['Reach the driver. Once they know the way is clear they walk out on their own, and they can tell the company what was done to the train.', 'Lenny Sharpe put this gang together. Take him alive.', 'What they took from the jeweller is somewhere down here. Find it and bag it.'],
  ways: ['Down from the street, through the ticket hall', 'Side door from the service yard', 'Up the track, behind the train'],
  ending: { won: 'Station secured', lost: 'The station is lost.', quiet: 'The departure board still says delayed.', people: 'the passengers and staff', verb: 'are' },
  surfaces: { Toilets: 't', Kiosk: 't', 'Control room': 'c', 'Ticket office': 'c', 'Locker room': 'g', 'West stairs': 't', 'Ticket hall': 't', 'East stairs': 't', 'Staff lobby': 't', Forecourt: 'x', 'Service yard': 'x', 'Staff room': 'w', 'Plant room': 'g', 'Signals room': 'c', 'Store room': 'g', 'Staff corridor': 'g', 'Platform 1': 'g', "Driver's cab": 'g', 'Carriage 1': 'p', 'Carriage 2': 'p', 'Carriage 3': 'p', 'Carriage 4': 'p', 'Platform 2': 'g', Tunnel: 'g' },
  labels: { Toilets: [14.5, 10.4], Kiosk: [19.6, 9], 'Control room': [28.4, 10.6], 'Ticket office': [35.4, 9.6], 'Locker room': [42.4, 9.2], 'West stairs': [11.6, 17.4], 'Ticket hall': [23.5, 20.4], 'East stairs': [34.6, 15.6], 'Staff lobby': [42.4, 16.4], Forecourt: [23.5, 29.4], 'Service yard': [49.5, 14.4],
    'Staff room': [9.6, 5.2], 'Plant room': [19, 4.8], 'Signals room': [27.6, 4.8], 'Store room': [33.6, 4.6], 'Staff corridor': [22, 8], 'Platform 1': [23.5, 13.2], "Driver's cab": [7.4, 17.5], 'Carriage 1': [13, 17.5], 'Carriage 2': [20, 17.5], 'Carriage 3': [27, 17.5], 'Carriage 4': [34.5, 17.5], 'Platform 2': [18, 23.8], Tunnel: [43.5, 16] },
  machines: [['boiler', { f: 1, x: 15, y: 4 }], ['servers', { f: 1, x: 27, y: 3 }]],
  paths: [[8, 23, 39, 2], [46, 15, 6, 5]],
  // Near midnight: cold tubes underground, warm carriage lamps, and the orange of the street above
  light: {
    ambient: ['#48506a', '#4a505c', '#404652'], dark: '#0b0e13', wall: '#36404c',
    lamps: [
      [0, 12, 26, 6, '#ff9d45'], [0, 23.5, 25.4, 6, '#ff9d45'], [0, 36, 26, 6, '#ff9d45'], [0, 49.5, 11.6, 4.4, '#ffd9a0'], [0, 48, 18, 4, '#ff9d45'],
      [0, 19.5, 17, 5, '#e6f1f7'], [0, 27.5, 17, 5, '#e6f1f7', 'tube'], [0, 23.5, 14, 4.4, '#e6f1f7'], [0, 11, 17, 5, '#a9c6dc'], [0, 35, 17, 5, '#a9c6dc'], [0, 42.5, 17, 5, '#e6f1f7'],
      [0, 14.5, 10, 3.4, '#cfe0c4', 'tube'], [0, 20.5, 10, 4, '#ffc98a'], [0, 28, 9.6, 4, '#6fb2ff', 'tv'], [0, 35.5, 10, 4, '#ffd9a0'], [0, 42.5, 10, 4, '#cfe0c4'],
      [1, 9, 4.6, 4, '#ffd9a0'], [1, 18, 4.6, 4.4, '#ff8a4a'], [1, 27, 4.6, 4, '#6fb2ff', 'tv'], [1, 34.5, 4.6, 3.6, '#cfe0c4'], [1, 10, 8, 4, '#cfe0c4', 'tube'], [1, 23, 8, 4.4, '#cfe0c4'], [1, 35, 8, 3.6, '#cfe0c4'],
      [1, 9, 12, 5.4, '#dfe9f2'], [1, 17, 12, 5.4, '#dfe9f2'], [1, 25, 12, 5.4, '#dfe9f2', 'tube'], [1, 33, 12, 5.4, '#dfe9f2'],
      [1, 9, 23, 5.4, '#dfe9f2'], [1, 17, 23, 5.4, '#dfe9f2', 'tube'], [1, 25, 23, 5.4, '#dfe9f2'], [1, 33, 23, 5.4, '#dfe9f2'],
      [1, 6.6, 17.5, 3, '#6fb2ff'], [1, 13, 17.5, 3.6, '#ffd9a0'], [1, 20, 17.5, 3.6, '#ffd9a0', 'tube'], [1, 27, 17.5, 3.6, '#ffd9a0'], [1, 34.5, 17.5, 4, '#ffd9a0'],
      [1, 41, 14, 3.6, '#ffb060'], [1, 44, 20, 4, '#ff5a48'], [1, 46.6, 17.5, 3.6, '#ffb060', 'tube']],
  },
  beacons: [[14, 29], [34, 29]],
  picture,
  decor: [
    [0, 'bays', 9, 27, 4, 2], [0, 'bays', 14, 27, 4, 2], [0, 'bays', 28, 27, 4, 2], [0, 'bays', 33, 27, 4, 2], [0, 'bays', 38, 27, 4, 2],
    [0, 'puddle', 20, 27, 2, 1], [0, 'news', 24, 26, 1, 1], [0, 'butts', 17, 23, 1, 1], [0, 'mat', 19, 21, 1, 1], [0, 'mat', 27, 21, 1, 1], [0, 'puddle', 48, 19, 2, 1], [0, 'oil', 49, 14, 1, 1],
    [0, 'suitcase', 24, 20, 1, 1], [0, 'handbag', 18, 19, 1, 1], [0, 'news', 28, 15, 1, 1], [0, 'glass', 21, 15, 1, 1], [0, 'exit', 19, 21, 1, 1], [0, 'poster', 26, 13, 1, 1],
    [0, 'till', 18, 10, 1, 1], [0, 'sweets', 21, 9, 2, 1], [0, 'bottles', 19, 8, 1, 1], [0, 'monitor', 26, 8, 1, 1], [0, 'monitor', 28, 8, 1, 1], [0, 'mug', 29, 8, 1, 1], [0, 'till', 34, 10, 1, 1], [0, 'safeopen', 36, 8, 1, 1], [0, 'coats', 43, 8, 1, 1], [0, 'sink', 13, 8, 1, 1], [0, 'sink', 14, 8, 1, 1], [0, 'towel', 13, 11, 1, 1], [0, 'laptop', 40, 19, 1, 1], [0, 'phonedown', 41, 20, 1, 1],
    [1, 'mug', 8, 4, 1, 1], [1, 'cards', 9, 4, 1, 1], [1, 'pipes', 17, 5, 2, 1], [1, 'tools', 20, 4, 1, 1], [1, 'monitor', 25, 3, 1, 1], [1, 'monitor', 26, 3, 1, 1], [1, 'monitor', 27, 3, 1, 1], [1, 'cables', 32, 4, 2, 1],
    [1, 'suitcase', 14, 13, 1, 1], [1, 'news', 20, 11, 1, 1], [1, 'bottles', 24, 14, 1, 1], [1, 'holdall', 31, 13, 1, 1], [1, 'handbag', 17, 23, 1, 1], [1, 'glass', 30, 21, 1, 1], [1, 'phonelit', 23, 24, 1, 1], [1, 'suitcase', 11, 20, 1, 1],
    [1, 'monitor', 5, 16, 1, 1], [1, 'coats', 11, 16, 1, 1], [1, 'handbag', 18, 17, 1, 1], [1, 'phonelit', 25, 17, 1, 1], [1, 'holdall', 32, 17, 1, 1],
    [1, 'cables', 40, 19, 2, 1], [1, 'puddle', 42, 17, 2, 1], [1, 'tools', 44, 14, 1, 1], [1, 'lamp', 44, 20, 1, 1]],
  notes: {
    Toilets: 'Taps running. Check the stalls.', Kiosk: 'Till is hanging open. Shelves to hide behind.', 'Control room': 'Every platform camera is dead. They found the switch.', 'Ticket office': 'Safe is open. Nobody stopped for the coins.', 'Locker room': 'Lockers to the ceiling. Go slow.', 'West stairs': 'Down to platform one. Long way with no cover.', 'Ticket hall': 'Bags dropped all over. Barriers will not stop a round.', 'East stairs': 'Down to platform two.', 'Staff lobby': 'Someone left in a hurry. Door to the concourse is ahead.', Forecourt: 'Taxis still on the rank, engines cold.', 'Service yard': 'Company van by the wall. Staff door in front of you.',
    'Staff room': 'Cards dealt, tea going cold.', 'Plant room': 'Loud in here. They will not hear much, and nor will we.', 'Signals room': 'Board shows the last train still in the station.', 'Store room': 'Spares and cable drums.', 'Staff corridor': 'Quiet way along the back.', 'Platform 1': 'Long, bare and lit end to end. Think about smoke.', "Driver's cab": 'Keys are still in.', 'Carriage 1': 'Doors on both sides. Watch behind you.', 'Carriage 2': 'Coats on the seats.', 'Carriage 3': 'A phone is still ringing.', 'Carriage 4': 'Back of the train. Tunnel behind it.', 'Platform 2': 'The other side of the train. Nothing to hide behind but pillars.', Tunnel: 'Third rail is off, they tell us. Watch your step.' },
};

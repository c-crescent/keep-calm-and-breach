/* What the bank looks and sounds like, and the traces of tonight. See house.ts and story.ts. */
import { night, windowPane as win } from '../scene.ts';
import type { Story } from '../story.ts';

const picture = (lit: boolean) =>
  night(
    `<rect x="250" y="400" width="800" height="416" fill="#1a212c"/><path d="M220 400h860v-30h-860z" fill="#12171f"/><path d="M260 370l390 -110l390 110z" fill="#1d2531"/><path d="M330 356l320 -90l320 90z" fill="#141a23"/><circle cx="650" cy="322" r="24" fill="${lit ? '#c9a24a' : '#4a4230'}"/><path d="M650 310v24M642 316h12a5 5 0 0 1 0 8h-8a5 5 0 0 0 0 8h12" stroke="#141a23" stroke-width="3.5" fill="none"/>
    ${[290, 410, 830, 950].map((x) => win(x, 470, lit && x === 830, 64, 96)).join('')}${[290, 410, 830, 950].map((x) => win(x, 630, lit, 64, 118)).join('')}
    ${[510, 590, 690, 770].map((x) => `<path d="M${x} 816v-400h28v400z" fill="#2a3442"/><path d="M${x + 8} 806v-380M${x + 19} 806v-380" stroke="#1d2531" stroke-width="3"/><path d="M${x - 7} 400h42v18h-42zM${x - 7} 802h42v14h-42z" fill="#344152"/>`).join('')}
    <rect x="626" y="610" width="56" height="206" fill="${lit ? '#c98f3d' : '#0d1218'}"/><path d="M654 610v206" stroke="#1a212c" stroke-width="5"/>
    <rect x="1050" y="560" width="110" height="256" fill="#141a22"/><rect x="1070" y="640" width="60" height="100" fill="${lit ? '#3d7dc0' : '#16202c'}"/><path d="M1080 660h40M1080 676h26" stroke="${lit ? '#d6ebff' : '#2c3744'}" stroke-width="6"/>
    <g fill="${lit ? '#ff5a48' : '#4a2422'}"><rect x="1010" y="430" width="22" height="16" rx="3"/>${lit ? '<circle cx="1021" cy="438" r="34" opacity=".18"/>' : ''}</g>`,
    'M480 816l-90 84h510l-80 -84z',
  );

// prettier-ignore
export const bankStory: Story = {
  title: 'The bank',
  place: 'Exchange Street',
  clock: [7, 5],
  brief: ['They spent the night digging in from the cellar next door and drilled through the wall of the vault. Then the staff arrived to open up, and walked in on them.',
    'The doors behind the counter and around the vault are steel. The robbers have the codes, and we do not. The desk in the security room releases every one of them.'],
  opening: 'All units, the bank is yours. Steel doors stay locked until you deal with them.',
  intel: { suspects: '10 to 13', hostages: '8 to 10' },
  goals: ['Victor Hale planned this one, and others before it. Take him alive.', 'Somebody gave them the door codes. Find the code list and bag it, and we will know who.'],
  ways: ['Lobby, then the banking hall', 'Van bay, next to the vault stairs', 'Through the robbers\' own tunnel'],
  ending: { won: 'Bank secured', lost: 'The bank is lost.', quiet: 'The vault is quiet.', people: 'the staff and customers', verb: 'are' },
  surfaces: { 'Banking hall': 't', 'Entrance lobby': 't', 'Cash machines': 't', 'Loans office': 'c', "Manager's office": 'c', 'Staff corridor': 'g', 'Staff room': 'c', 'Security room': 'g', 'Cash office': 'g', 'Vault stairs': 'g', Archive: 'g', 'Van bay': 'g', 'Customer lobby': 'p', 'Viewing room': 'p', 'Deposit boxes': 't', Vault: 'g', 'Vault passage': 'g', 'Lower lobby': 'g', 'Coin store': 'g', 'Boiler room': 'g', Tunnel: 'g' },
  labels: { 'Banking hall': [12.5, 17.2], 'Entrance lobby': [15, 23.2], 'Cash machines': [6.6, 23.5], 'Staff room': [22.6, 6.3], 'Vault stairs': [30.4, 5.4], Archive: [37.4, 5.8], 'Van bay': [37, 9.9], 'Loans office': [28.2, 23.2], "Manager's office": [27, 18.7], 'Security room': [29.2, 10.4], 'Cash office': [29.4, 13.7], 'Staff corridor': [25, 11.7],
      'Customer lobby': [7.6, 23.9], 'Viewing room': [13, 25.2], 'Deposit boxes': [11, 20.6], Vault: [22.7, 16.2], 'Lower lobby': [36, 11.9], 'Coin store': [35.4, 16.4], 'Boiler room': [31.2, 21.7], Tunnel: [38, 23.1] },
  holes: ['Hole in the vault wall'],
  machines: [['boiler', { f: 1, x: 32, y: 22 }]],
  paths: [[11, 26, 7, 4], [42, 8, 4, 7], [4, 26, 4, 4]],
  // Before opening: night lighting in the hall, cold strips behind the steel, work lamps and brass in the vault
  light: {
    ambient: ['#465164', '#4a5262', '#42454f'], dark: '#0c0f15', wall: '#364150',
    lamps: [
      [0, 8, 9.6, 5, '#ffd9a0'], [0, 17.5, 9.6, 5, '#ffd9a0'], [0, 6, 15.5, 5, '#8fb4d8'], [0, 13.5, 16.5, 5.5, '#8fb4d8'], [0, 21, 16, 4.5, '#8fb4d8'], [0, 21, 22, 4, '#ffd9a0'], [0, 4, 17.4, 2.6, '#2f9a60'],
      [0, 15, 22.6, 4.4, '#ffe6bd'], [0, 6, 22.2, 4.6, '#5fa8ff'], [0, 28, 22.6, 4, '#ffd9a0'], [0, 27, 18, 4, '#ffd9a0'],
      [0, 22.5, 5.4, 4.6, '#ffe6bd'], [0, 25, 11, 4.4, '#a9c6dc', 'tube'], [0, 30, 9.4, 3.4, '#6fb2ff', 'tv'], [0, 29, 13.6, 3.6, '#dfe9f2'], [0, 30.4, 5, 4.4, '#a9c6dc'], [0, 37.5, 5, 3.6, '#a9c6dc', 'tube'], [0, 36.5, 9.5, 5.4, '#dfe9f2'], [0, 39.6, 12.4, 3, '#ff5a48'],
      [0, 14.6, 27.4, 4.6, '#ffe6bd'], [0, 6.5, 27, 3.6, '#5fa8ff'], [0, 43.4, 11.4, 4.4, '#ffd9a0'],
      [1, 7, 23.6, 5, '#ffd9a0'], [1, 13, 24.6, 2.6, '#ffe6bd'], [1, 8.4, 18.4, 4, '#cfe0f0'], [1, 14, 17.6, 4.2, '#cfe0f0', 'tube'], [1, 23, 15, 5, '#ffcf7a'], [1, 26.4, 19.4, 4.6, '#fff0cf'], [1, 19, 19.4, 3, '#ffcf7a'],
      [1, 24, 11, 5, '#a9c6dc'], [1, 30, 11, 2.6, '#ff5a48'], [1, 36, 10.8, 4.4, '#a9c6dc'], [1, 35, 16.4, 5, '#ffcf7a'], [1, 33, 22, 4, '#ff9a4d', 'fire'], [1, 30, 21, 3.4, '#fff0cf'], [1, 38.4, 23, 3.6, '#ffb060'], [1, 42.6, 22.6, 3, '#ffb060']],
  },
  beacons: [[8, 29], [24, 29]],
  picture,
  decor: [[0, 'till', 5, 11, 1, 1], [0, 'till', 8, 11, 1, 1], [0, 'till', 11, 11, 1, 1], [0, 'till', 15, 11, 1, 1], [0, 'till', 18, 11, 1, 1], [0, 'papers', 9, 13, 2, 1], [0, 'handbag', 15, 18, 1, 1], [0, 'phonelit', 10, 18, 1, 1], [0, 'glass', 17, 12, 1, 1], [0, 'mat', 14, 24, 1, 1], [0, 'cash', 8, 9, 2, 1], [0, 'monitor', 12, 8, 1, 1], [0, 'monitor', 29, 8, 1, 1], [0, 'monitor', 30, 8, 1, 1], [0, 'mug', 31, 8, 1, 1], [0, 'laptop', 26, 22, 1, 1, 90], [0, 'plant', 30, 21, 1, 1], [0, 'laptop', 28, 17, 1, 1, 90], [0, 'cash', 28, 14, 2, 1], [0, 'mug', 22, 4, 1, 1], [0, 'sink', 19, 4, 1, 1, 90], [0, 'papers', 37, 6, 2, 1], [0, 'oil', 39, 10, 1, 1],
      [1, 'bush', 10, 22, 1, 1], [1, 'glass', 8, 23, 1, 1], [1, 'safeopen', 8, 16, 1, 1], [1, 'papers', 10, 20, 2, 1], [1, 'cash', 21, 14, 2, 1], [1, 'cash', 24, 19, 2, 1], [1, 'holdall', 27, 19, 1, 1], [1, 'holdall', 26, 17, 1, 1], [1, 'monitor', 36, 10, 1, 1], [1, 'cables', 30, 21, 2, 1], [1, 'tools', 30, 23, 2, 1], [1, 'mud', 37, 22, 1, 1, 90], [1, 'mud', 34, 21, 1, 1, 90], [1, 'drill', 29, 21, 1, 1], [1, 'cables', 36, 23, 2, 1], [1, 'lamp', 38, 23, 1, 1], [1, 'lamp', 42, 22, 1, 1], [1, 'mud', 40, 23, 1, 1, 90], [0, 'papers', 28, 19, 2, 1], [0, 'coats', 25, 6, 1, 1], [0, 'exit', 3, 17, 1, 1], [0, 'phonedown', 13, 9, 1, 1], [0, 'mug', 26, 23, 1, 1], [0, 'holdall', 33, 10, 1, 1], [0, 'holdall', 30, 14, 1, 1], [1, 'cash', 30, 15, 2, 1], [1, 'phonedown', 34, 10, 1, 1], [1, 'glass', 13, 25, 1, 1]],
  notes: {
    'Banking hall': 'Tills are on, nobody at them. Pillars all the way down, so mind what is behind each one.', 'Entrance lobby': 'Two doors ahead. The staff came in this way an hour ago.', 'Cash machines': 'Screens still lit. Somebody left their card in.', 'Loans office': 'Desk lamp on. Coffee is still warm.', "Manager's office": 'Drawers turned out. They wanted the codes.', 'Staff corridor': 'Steel both sides. Hear that? No, neither do I.', 'Staff room': 'Coats still on the hooks. They had barely arrived.', 'Security room': 'Every camera in the place. This desk opens the steel doors.', 'Cash office': 'Counting tables. They have been through here already.', 'Vault stairs': 'Down to the lower lobby. Stairs are narrow.', Archive: 'Shelves to the ceiling. Tight corners.', 'Van bay': 'Van is theirs. Engine is cold.',
    'Customer lobby': 'Soft carpet. Where people wait to see their boxes.', 'Viewing room': 'One table, one door. Nowhere to go.', 'Deposit boxes': 'Rows of boxes, half of them drilled. Four aisles to check.', Vault: 'So that is how they did it. Straight through the wall.', 'Vault passage': 'Long and bare, with the vault door halfway down.', 'Lower lobby': 'Guard\'s desk. Everything from here on is steel.', 'Coin store': 'Coin by the ton. Good cover, for them too.', 'Boiler room': 'Loud in here. Fresh rubble by the wall.', Tunnel: 'They dug all this by hand. Keep your head down.' },
};

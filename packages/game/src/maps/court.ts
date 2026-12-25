/* What the courthouse looks and sounds like, and the traces of tonight. See house.ts and story.ts. */
import { night, windowPane as win } from '../scene.ts';
import type { Story } from '../story.ts';

const picture = (lit: boolean) =>
  night(
    `<path d="M210 470h880v346h-880z" fill="#201f24"/><path d="M196 456h908v18h-908z" fill="#141318"/><path d="M430 440h440v376h-440z" fill="#26252b"/><path d="M400 440l250 -120l250 120z" fill="#2d2c33"/><path d="M452 426l198 -94l198 94z" fill="#19181d"/>
    <path d="M584 330v-56h132v56z" fill="#26252b"/><path d="M572 276a78 78 0 0 1 156 0z" fill="#2d2c33"/><path d="M650 198v-34" stroke="#3a3942" stroke-width="5"/><circle cx="650" cy="388" r="26" fill="${lit ? '#f3dca6' : '#3b372c'}"/><path d="M650 388v-16M650 388l11 7" stroke="#19181d" stroke-width="4"/>
    ${[238, 318, 944, 1024].map((x, i) => win(x, 510, lit && i === 2, 50, 104)).join('')}${[238, 318, 944, 1024].map((x, i) => win(x, 664, lit && i !== 1, 50, 118)).join('')}
    ${[450, 534, 724, 808].map((x) => `<path d="M${x} 816v-364h40v364z" fill="#34333b"/><path d="M${x + 11} 806v-344M${x + 27} 806v-344" stroke="#26252b" stroke-width="4"/><path d="M${x - 8} 448h56v18h-56zM${x - 8} 798h56v18h-56z" fill="#3f3e48"/>`).join('')}
    ${[592, 664].map((x) => `<path d="M${x} 816v-150a28 28 0 0 1 56 0v150z" fill="${lit ? '#c98f3d' : '#0e0d11'}"/><path d="M${x + 28} 640v176" stroke="#26252b" stroke-width="4"/>`).join('')}
    <path d="M400 816h500v14h-500zM380 830h540v14h-540z" fill="#2d2c33"/>`,
    'M560 844l-60 56h300l-60 -56z',
  );

// prettier-ignore
export const courtStory: Story = {
  title: 'The courthouse',
  place: 'Assize Square',
  clock: [18, 15],
  brief: ['One person saw it happen, and was about to say so in court. Friends of the accused stormed the building before the witness could take the stand. They have the doors, the galleries and the cells.',
    'Court staff hid the witness, but the line went dead before they could tell us where. Get to them first. They will walk out on their own once there is a way through that you have looked over.'],
  opening: 'All units, the courthouse is yours. Reach the witness before they do.',
  intel: { suspects: '12 to 14', hostages: '9 to 11' },
  goals: ['Somewhere in the building, hiding. Reach them, then clear a way to any street door: they only walk through rooms you have looked over. If they die, so does the case.'],
  ways: ['Great hall, past the detectors', 'Custody suite, next to the cells', 'Back corridor and the back stairs'],
  ending: { won: 'Courthouse secured', lost: 'The case is lost.', quiet: 'Only the clock is left, ticking.', people: 'the staff, the jury and the public', verb: 'are' },
  surfaces: { 'Great hall': 't', 'Custody suite': 'g', 'Cell 1': 'g', 'Cell 2': 'g', 'Cell 3': 'g', 'Back stairs': 'g', 'East corridor': 't', 'Court office': 'c', 'Witness room': 'c', 'Jury room': 'c', 'Robing room': 'c', 'Upper landing': 't', Library: 'p', "Judge's chambers": 'p', "Judges' passage": 'p', 'Records room': 'g' },
  labels: { 'Great hall': [23.9, 20.9], 'Main court': [24, 10.8], 'Small court': [8.6, 21], 'Custody suite': [13.2, 9.4], 'Cell 1': [8.5, 5.4], 'Cell 2': [8.5, 10.2], 'Cell 3': [8.5, 13.3], 'Jury room': [33.6, 8.6], 'Robing room': [40, 9.2], 'Back stairs': [40.4, 14.2], 'East corridor': [38.4, 18.7], 'Court office': [35, 21.6], 'Witness room': [41.8, 22.4], 'Public gallery': [24, 12.8], 'Upper landing': [22, 18.6], 'Press room': [11.4, 17.6], Library: [33.4, 19.4], "Judges' passage": [40.4, 18], "Judge's chambers": [39.8, 22.6], 'Records room': [37, 9.8] },
  machines: [['clock', { f: 0, x: 24, y: 17 }]],
  paths: [[19, 26, 10, 4], [46, 15, 3, 7], [10, 0, 7, 3]],
  // Brass and old wood under low lamps, green shades in the library, and hard white light by the cells
  light: {
    ambient: ['#474654', '#4e4640', '#4a433f'], dark: '#120e0c', wall: '#4a4440',
    lamps: [
      [0, 24, 17, 5.6, '#ffd08a'], [0, 24, 23.4, 5, '#ffe0b0'], [0, 18.4, 22.4, 3.8, '#ffc27a'], [0, 29.4, 19.6, 4, '#ffc27a'], [0, 24, 5.6, 4.6, '#ffd08a'], [0, 24, 9.4, 4.6, '#ffe6c4'], [0, 18.6, 10.4, 3.4, '#ffb060'], [0, 29.6, 12.6, 3.4, '#ffb060'],
      [0, 5, 20, 4.4, '#ffd08a'], [0, 11.4, 20, 5, '#ffc27a'], [0, 13, 6, 4.4, '#e2eef4', 'tube'], [0, 13, 12.4, 4, '#e2eef4'], [0, 8.5, 5, 2.6, '#cfe6ea'], [0, 8.5, 9.6, 2.6, '#cfe6ea', 'tube'], [0, 8.5, 13, 2.6, '#cfe6ea'],
      [0, 34.4, 10.6, 4.4, '#ffe0b0'], [0, 41, 8.6, 3.8, '#ff9a6a'], [0, 40, 13.4, 3.4, '#cfe0c4', 'tube'], [0, 35, 17.8, 4, '#ffd9a0'], [0, 42.6, 17.8, 3.6, '#ffd9a0'], [0, 45, 18.4, 2.4, '#2f9a60'], [0, 34.8, 22.4, 3.8, '#7fb8ff'], [0, 42, 22.4, 3.8, '#ffc27a'],
      [0, 24, 27.4, 6, '#ffd08a'], [0, 13.4, 1.6, 4, '#e2eef4'], [0, 47, 18, 4.4, '#ffd9a0'],
      [1, 18, 7, 3.4, '#ffb060'], [1, 30, 7, 3.4, '#ffb060'], [1, 24, 13.6, 4, '#ffc27a'], [1, 21.6, 18, 5, '#ffd08a'], [1, 11.6, 18.6, 4.4, '#7fb8ff', 'tv'], [1, 14, 16.6, 2.6, '#ffe6bd'],
      [1, 32.8, 21.4, 4, '#7fd08a'], [1, 30, 18.4, 3, '#ffc27a'], [1, 34.6, 17, 3, '#ffc27a'], [1, 41, 17.8, 4, '#ffd08a'], [1, 41.6, 22.6, 4, '#7fd08a'], [1, 38, 23.6, 3, '#ffb060', 'fire'], [1, 33, 12, 3.6, '#cfe0c4', 'tube'], [1, 38.6, 12.6, 3.6, '#cfe0c4']],
  },
  beacons: [[14, 28.4], [33, 28.4]],
  picture,
  decor: [[0, 'mat', 22, 24, 1, 1], [0, 'mat', 25, 24, 1, 1], [0, 'papers', 28, 16, 2, 1], [0, 'handbag', 21, 22, 1, 1], [0, 'news', 30, 22, 1, 1], [0, 'shoes', 26, 23, 1, 1], [0, 'monitor', 23, 18, 1, 1], [0, 'papers', 23, 8, 2, 1], [0, 'glass', 25, 8, 1, 1], [0, 'papers', 22, 10, 2, 1, 20], [0, 'phonedown', 26, 13, 1, 1], [0, 'framedown', 28, 4, 1, 1], [0, 'papers', 7, 20, 1, 1], [0, 'chairdown', 8, 19, 1, 1, 40], [0, 'glass', 4, 19, 1, 1],
    [0, 'monitor', 14, 11, 1, 1, 90], [0, 'mug', 14, 12, 1, 1], [0, 'papers', 12, 10, 1, 1], [0, 'shoes', 9, 5, 1, 1], [0, 'towel', 7, 10, 1, 1], [0, 'mug', 34, 10, 1, 1], [0, 'papers', 34, 11, 1, 1], [0, 'coats', 35, 7, 1, 1], [0, 'clothes', 39, 8, 1, 1], [0, 'coats', 40, 7, 1, 1], [0, 'exit', 44, 17, 1, 1], [0, 'laptop', 34, 22, 1, 1], [0, 'phonedown', 36, 21, 1, 1], [0, 'mug', 41, 23, 1, 1], [0, 'news', 43, 23, 1, 1], [0, 'cushion', 43, 22, 1, 1],
    [1, 'handbag', 23, 14, 1, 1], [1, 'coats', 19, 5, 1, 1], [1, 'rug', 21, 18, 3, 1], [1, 'papers', 10, 18, 2, 1], [1, 'laptop', 12, 18, 1, 1], [1, 'cables', 11, 19, 2, 1], [1, 'lamp', 14, 17, 1, 1], [1, 'monitor', 9, 21, 1, 1], [1, 'books', 32, 21, 1, 1], [1, 'books', 30, 22, 1, 1], [1, 'papers', 33, 21, 1, 1], [1, 'rug', 40, 17, 3, 2], [1, 'laptop', 41, 22, 1, 1, 90], [1, 'glass', 41, 23, 1, 1], [1, 'clothes', 38, 23, 1, 1], [1, 'papers', 35, 12, 1, 1], [1, 'papers', 38, 13, 1, 1, 60], [1, 'books', 41, 13, 1, 1]],
  notes: {
    'Great hall': 'Big and bare, and every step echoes. That clock is loud.', 'Main court': 'Gallery above us on three sides. Look up.', 'Small court': 'Benches in rows. Check behind every one.', 'Custody suite': 'Everything steel. The desk opens the cells.', 'Cell 1': 'One bench. One door.', 'Cell 2': 'Blanket on the floor. Somebody was in here today.', 'Cell 3': 'Empty walls. Watch the corner by the door.',
    'Jury room': 'Twelve cups. They had not finished.', 'Robing room': 'Gowns on the rail. They move when the door opens.', 'Back stairs': 'Judges use this one. Straight up to the passage.', 'East corridor': 'Long and straight. Street door at the far end.', 'Court office': 'Phone is off the hook. This is where the call came from.', 'Witness room': 'Tea is still warm. They got out of here in time.',
    'Public gallery': 'You can see the whole court from the rail. So could they.', 'Upper landing': 'Four ways off this landing. Pick one and cover the rest.', 'Press room': 'Camera light is on. Somebody was live when it started.', Library: 'Shelves in the middle, and it is quiet. Too quiet for me.', "Judges' passage": 'Carpet. They will not hear us, and we will not hear them.', "Judge's chambers": 'Safe is shut. They did not come for that.', 'Records room': 'Every case since the war. Narrow aisles.' },
};

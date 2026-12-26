/* What the police training house looks and sounds like, and the traces of tonight. See house.ts and story.ts. */
import { night, windowPane as win } from '../scene.ts';
import type { Story } from '../story.ts';

const picture = (lit: boolean) =>
  night(
    `<path d="M230 560h330v256h-330z" fill="#1d2329"/><path d="M218 546h354v16h-354z" fill="#11161b"/><path d="M540 400h330v416h-330z" fill="#242b32"/><path d="M528 384h354v18h-354z" fill="#141a20"/><path d="M850 520h230v296h-230z" fill="#1d2329"/><path d="M838 506h254v16h-254z" fill="#11161b"/>
    ${[262, 366, 470].map((x, i) => win(x, 600, lit && i === 1, 60, 74)).join('')}${[572, 676, 780].map((x, i) => win(x, 440, lit && i !== 1, 60, 84)).join('')}${win(572, 590, false, 60, 84)}${win(780, 590, lit, 60, 84)}
    <path d="M664 670h84v146h-84z" fill="#0d1218"/><path d="M672 678h68v138h-68z" fill="${lit ? '#a9783c' : '#1c222a'}"/><path d="M880 640h172v176h-172z" fill="#2a323a"/><path d="M880 668h172M880 696h172M880 724h172M880 752h172M880 780h172" stroke="#1a2027" stroke-width="4"/>
    <path d="M910 540h112v52h-112z" fill="#c49a62"/><path d="M910 540l112 52M1022 540l-112 52" stroke="#8f6d43" stroke-width="5"/>
    <path d="M970 506v-120M970 392h44" stroke="#2c3642" stroke-width="7"/><path d="M1000 392h42v14h-42z" fill="${lit ? '#f3f1dc' : '#3a4048'}"/>${lit ? '<path d="M1002 406l-70 410h190l-82 -410z" fill="#f3f1dc" opacity=".07"/>' : ''}
    ${[300, 340].map((x) => `<circle cx="${x}" cy="800" r="17" fill="#0b0d10"/><circle cx="${x}" cy="800" r="7" fill="#1d2329"/>`).join('')}<circle cx="320" cy="772" r="17" fill="#0b0d10"/><circle cx="320" cy="772" r="7" fill="#1d2329"/>`,
    'M664 816l-70 84h240l-86 -84z',
  );

// prettier-ignore
export const trainingStory: Story = {
  title: 'The training house',
  place: 'Harrow Lane Police College',
  clock: [20, 25],
  brief: ['Recruits were in the middle of an evening exercise when armed men walked in. Everyone inside carried blanks. The men want the armoury, and they are holding the class and its instructors until they get it.',
    'You have all trained in this building. So has Carl Voss, who taught here until he was dismissed. It is plywood and corners: nobody sees further than a few steps, and the panels get moved after every class.'],
  opening: 'All units, the training house is yours. This is not an exercise.',
  intel: { suspects: '12 to 14', hostages: '9 to 11' },
  goals: ['Carl Voss taught half of us. He leads them now. Bring him out in handcuffs.', 'Somebody told them which night there would be no live rounds in the building. Find the rota with tonight marked on it.'],
  ways: ['Reception and classroom', 'Into the mock kitchen', 'Shutter, below the armoury'],
  ending: { won: 'Training house secured', lost: 'The training house is lost.', quiet: 'The cardboard figures are the only ones still standing.', people: 'the recruits and their instructors', verb: 'are' },
  surfaces: { Reception: 't', Classroom: 'c', 'Kit store': 'g', 'Back corridor': 't', 'Changing room': 't', 'Mock kitchen': 't', 'Service passage': 'g', 'Mock shop': 't', 'Back stairs': 'g', Armoury: 'g', Workshop: 'g', 'Vehicle bay': 'g',
    'Observation room': 'c', Canteen: 't', 'Lecture room': 'c', 'Props store': 'g', 'Briefing room': 'c', "Instructors' office": 'c', Simulator: 'g', 'Upper back landing': 'g' },
  labels: { Reception: [5.6, 20.7], Classroom: [6, 13.4], 'Kit store': [13.4, 9.8], 'Back corridor': [5.6, 16.6], 'Changing room': [13.9, 19.7], 'Mock living room': [21, 7.7], 'Mock kitchen': [28, 5.7], 'Mock hallway': [25, 11], 'Mock bedroom': [19.6, 12.7], 'Service passage': [21, 20.7], 'Mock shop': [30.4, 12.7],
    'Back stairs': [35, 11.8], Armoury: [40.5, 14.7], Workshop: [40.4, 18.7], 'Vehicle bay': [38, 22], 'Observation room': [8.5, 10.6], Canteen: [13.6, 11.8], 'Lecture room': [10.4, 18.6], 'Props store': [19.6, 6.8], 'Briefing room': [27.6, 4.8], Landing: [24.8, 10.7], "Instructors' office": [20.4, 19.7], Simulator: [29, 17.6], 'Upper back landing': [35, 18.7], Gym: [38, 12.7] },
  machines: [['boiler', { f: 0, x: 39, y: 18 }]],
  paths: [[4, 26, 5, 3], [26, 0, 5, 3], [44, 20, 2, 5]],
  // Work lamps on stands among the plywood, cold tubes in the parts that are real, and the blue of the simulator
  light: {
    ambient: ['#465064', '#4a4a4e', '#46464c'], dark: '#0d0f12', wall: '#4b463e',
    lamps: [
      [0, 6, 19.6, 4.4, '#cfe0f0'], [0, 8.6, 23, 3.2, '#ffd9a0'], [0, 5.4, 10.4, 4.6, '#e6eef4', 'tube'], [0, 13.4, 9.6, 4.2, '#cfe0c4'], [0, 14.6, 12.8, 2.6, '#ffb45e'], [0, 6.4, 15.8, 3.6, '#cfe0f0'], [0, 11, 14.6, 2.8, '#cfe0f0', 'tube'], [0, 3.4, 16.4, 2.4, '#2f9a60'],
      [0, 14.4, 16.4, 3.4, '#e6eef4'], [0, 12.6, 22.6, 4, '#cfe0f0', 'tube'], [0, 20.6, 5.2, 4.4, '#ffb45e'], [0, 19.4, 8.6, 2.8, '#ffb45e'], [0, 27.4, 5.4, 4.4, '#ffd9a0'], [0, 30.4, 8.4, 2.8, '#ffb45e'], [0, 26.4, 9.4, 3.2, '#ff9a4a'], [0, 23, 12, 3, '#ff9a4a'], [0, 25.6, 17, 3.2, '#ffb45e'],
      [0, 20, 15, 3.6, '#ff8a6a'], [0, 21, 20, 3.4, '#cfe0c4', 'tube'], [0, 30.4, 12, 3, '#8fe0c0'], [0, 30.6, 17.4, 3, '#ffd9a0'], [0, 26.4, 20, 2.8, '#ffb45e'],
      [0, 35, 12, 3.4, '#cfe0c4'], [0, 35.6, 17.4, 3.2, '#cfe0c4', 'tube'], [0, 39.4, 13, 3.6, '#ff6a5a'], [0, 41.8, 12.6, 2.8, '#e6eef4'], [0, 40, 17, 3.6, '#ffd9a0'], [0, 37, 21.6, 5, '#ffb060'], [0, 41.4, 23, 3.6, '#ffb060'],
      [0, 6, 27.4, 5, '#cfe0f0'], [0, 28.4, 1.4, 4.6, '#ffd9a0'], [0, 44.8, 22, 4.4, '#ffb060'],
      [1, 8, 11.6, 3.8, '#6fb2ff', 'tv'], [1, 8.4, 14.6, 2.6, '#7fd0ff'], [1, 13.4, 10.6, 4.4, '#ffe0b0'], [1, 15.4, 14, 3, '#ffe0b0'], [1, 10, 18.4, 4.4, '#cfe0f0'], [1, 15.4, 18.4, 3.2, '#cfe0f0', 'tube'], [1, 12, 15, 2.6, '#ffd9a0'],
      [1, 19, 5.4, 3.4, '#ffb45e'], [1, 22, 5, 2.8, '#ffb45e'], [1, 19.4, 9, 3, '#ffb45e'], [1, 27.4, 6, 4.8, '#e6eef4'], [1, 30.6, 9, 3, '#cfe0f0'], [1, 25, 10.4, 4, '#ffd9a0'], [1, 22.8, 14.6, 3, '#ffd9a0'],
      [1, 19.4, 14.4, 3.6, '#ffc27a'], [1, 22, 19.6, 3.2, '#ffc27a'], [1, 30, 13.4, 3.6, '#6f8dff', 'tv'], [1, 29.6, 18.6, 4.4, '#6f8dff', 'tv'], [1, 35, 18.4, 3.4, '#cfe0c4', 'tube'], [1, 38, 12.6, 4.2, '#e6eef4'], [1, 39.6, 18, 3.4, '#cfe0c4']],
  },
  beacons: [[14, 28.2], [30, 28.2]],
  picture,
  decor: [[0, 'mat', 6, 24, 1, 1], [0, 'monitor', 5, 21, 1, 1], [0, 'papers', 7, 19, 1, 1], [0, 'poster', 4, 18, 1, 1], [0, 'poster', 6, 9, 1, 1], [0, 'papers', 4, 11, 2, 1], [0, 'laptop', 6, 11, 1, 1], [0, 'chairdown', 5, 12, 1, 1, 30], [0, 'holdall', 11, 11, 1, 1], [0, 'coats', 14, 9, 1, 1], [0, 'shoes', 13, 12, 1, 1], [0, 'exit', 3, 15, 1, 1],
    [0, 'clothes', 12, 22, 1, 1], [0, 'towel', 13, 22, 1, 1], [0, 'shoes', 14, 24, 1, 1], [0, 'holdall', 14, 16, 1, 1], [0, 'puddle', 11, 24, 2, 1],
    [0, 'dummy', 21, 4, 1, 1], [0, 'tape', 19, 5, 2, 1], [0, 'dummy', 23, 6, 1, 1, 70], [0, 'shells', 20, 7, 2, 1], [0, 'dummy', 27, 5, 1, 1, -30], [0, 'tins', 25, 4, 1, 1], [0, 'shells', 30, 8, 1, 1], [0, 'tape', 25, 9, 2, 1], [0, 'shells', 23, 14, 1, 1], [0, 'dummy', 26, 17, 1, 1, 100], [0, 'dummy', 19, 14, 1, 1, 90], [0, 'phone', 20, 16, 1, 1],
    [0, 'cables', 21, 20, 2, 1], [0, 'till', 29, 18, 1, 1], [0, 'tins', 29, 14, 1, 1], [0, 'dummy', 30, 20, 1, 1, 15], [0, 'tape', 26, 20, 2, 1], [0, 'mud', 36, 15, 1, 1], [0, 'rifles', 38, 13, 2, 1], [0, 'shells', 41, 12, 1, 1], [0, 'tools', 40, 17, 2, 1], [0, 'drill', 41, 17, 1, 1], [0, 'oil', 38, 22, 1, 1], [0, 'mud', 41, 22, 1, 1, 90], [0, 'holdall', 39, 21, 1, 1],
    [1, 'monitor', 7, 12, 1, 1, 90], [1, 'monitor', 7, 13, 1, 1, 90], [1, 'mug', 8, 14, 1, 1], [1, 'papers', 9, 10, 1, 1], [1, 'sink', 15, 9, 1, 1], [1, 'dinnerbox', 12, 10, 1, 1], [1, 'mug', 13, 10, 1, 1], [1, 'chairdown', 12, 11, 1, 1, 60], [1, 'papers', 10, 18, 2, 1], [1, 'poster', 9, 17, 1, 1], [1, 'laptop', 7, 18, 1, 1, 90],
    [1, 'dummy', 19, 6, 1, 1, 20], [1, 'dummy', 19, 7, 1, 1, 160], [1, 'clothes', 21, 6, 1, 1], [1, 'dummy', 22, 4, 1, 1, -15], [1, 'cables', 18, 9, 2, 1], [1, 'papers', 26, 5, 2, 1], [1, 'mug', 27, 6, 1, 1], [1, 'lightbox', 24, 4, 1, 1], [1, 'frames', 26, 9, 1, 1], [1, 'framedown', 27, 10, 1, 1, 20], [1, 'mud', 25, 10, 1, 1],
    [1, 'laptop', 18, 14, 1, 1, 90], [1, 'books', 18, 15, 1, 1], [1, 'papers', 21, 20, 2, 1], [1, 'phonedown', 19, 19, 1, 1], [1, 'cables', 28, 16, 2, 1], [1, 'laptop', 30, 19, 1, 1], [1, 'cables', 28, 20, 2, 1], [1, 'towel', 34, 20, 1, 1], [1, 'towel', 37, 14, 1, 1], [1, 'shoes', 36, 11, 1, 1], [1, 'bottles', 39, 17, 1, 1]],
  notes: {
    Reception: 'Everyone signed in at seven. Nobody has signed out.', Classroom: 'Tonight\'s exercise is still on the board. We are walking through it.', 'Kit store': 'Vests on the hooks. They were training without them.', 'Back corridor': 'Three doors and two corners. Take them one at a time.', 'Changing room': 'Lockers down the middle. Check behind the row.',
    'Mock living room': 'Cardboard man by the wall. Look twice before you shoot.', 'Mock kitchen': 'Empty tins and spent blanks. This one was in use.', 'Mock hallway': 'It bends twice. They used to fail us on this one.', 'Mock bedroom': 'There is a figure in the bed. Cardboard.', 'Service passage': 'Behind the scenery. The instructors use it to get around us.', 'Mock shop': 'Shelves, a till, and somebody has moved the panels.',
    'Back stairs': 'Concrete. This part of the building is real.', Armoury: 'Racks are still full. They never got it open from outside.', Workshop: 'Drill is warm. They were working on that steel door.', 'Vehicle bay': 'Their car, parked nose out.',
    'Observation room': 'Cameras on every room, all switched off. The desk works the steel doors.', Canteen: 'Dinner for the whole class. Still warm.', 'Lecture room': 'Rows of seats and one way to look. Watch the panel.', 'Props store': 'More cardboard people. Count the ones that breathe.', 'Briefing room': 'Our own floor plan is on the table.', Landing: 'Old class photos. Voss is in most of them.',
    "Instructors' office": 'One desk has been cleared out. His, I think.', Simulator: 'The screens are still running. That light moves, so be sure.', 'Upper back landing': 'Quiet. Two doors, same room.', Gym: 'Mats and a bend at the end. We can\'t see all of it from here.' },
};

/* What the health centre looks and sounds like, and the traces of tonight. See house.ts and story.ts. */
import { night, windowPane as win } from '../scene.ts';
import type { Story } from '../story.ts';

const picture = (lit: boolean) =>
  night(
    `<path d="M170 420h1010v24h-1010z" fill="#10161e"/><rect x="190" y="440" width="970" height="376" fill="#19222d"/><path d="M190 610h970" stroke="#222d3a" stroke-width="8"/>${[230, 370, 510, 790, 930].map((x) => win(x, 476, false, 100, 84)).join('')}${win(650, 476, lit, 100, 84)}
    <rect x="230" y="640" width="430" height="150" fill="${lit ? '#33505a' : '#0c1118'}"/>${[338, 445, 552].map((x) => `<path d="M${x} 640v150" stroke="#222b36" stroke-width="6"/>`).join('')}<rect x="226" y="636" width="438" height="158" fill="none" stroke="#2c3744" stroke-width="7"/>${lit ? '<path d="M250 790v-34h50v34M320 790v-34h50v34M390 790v-34h50v34" fill="#0f171d"/>' : ''}
    <rect x="690" y="640" width="110" height="176" fill="${lit ? '#3d5f69' : '#0d1218'}"/><path d="M745 640v176" stroke="#222b36" stroke-width="6"/><path d="M670 622h150v18h-150z" fill="#10161e"/>
    <g transform="translate(985 560)"><rect x="-46" y="-46" width="92" height="92" rx="8" fill="#0d1218"/><path d="M-12 -32h24v20h20v24h-20v20h-24v-20h-20v-24h20z" fill="${lit ? '#4fc58a' : '#24493a'}"/></g><rect x="880" y="664" width="250" height="152" fill="#222c38"/><path d="M1005 664v152" stroke="#19222d" stroke-width="5"/>`,
    'M690 816l-120 84h330l-90 -84z',
  );

// prettier-ignore
export const clinicStory: Story = {
  title: 'The health centre',
  place: 'Marsh Road',
  clock: [19, 52],
  brief: ['Armed robbers came for the drug store at closing time. The alarm brought the first patrol car before they could leave, and they shut themselves in with the staff and the last patients.',
    'A nurse has been shot. They rang us from somewhere on the ground floor, and the call was cut off before they could say which room.'],
  opening: 'All units, the health centre is yours. The car park camera still works.',
  intel: { suspects: '6 to 8', hostages: '4 to 6' },
  wounded: 'the nurse',
  goals: ['One pistol shot the nurse. Whoever fired it has thrown it away somewhere inside. Find it and bag it.'],
  ways: ['Glass front, waiting room', 'Straight into a consulting room', 'Pharmacy wing, back stairs'],
  shut: ['their lookout covers the car park', 'the path is flooded', 'ambulances are waiting in the yard'],
  ending: { won: 'Health centre secured', lost: 'The health centre is lost.', quiet: 'The corridors are quiet.', people: 'the staff and patients', verb: 'are' },
  surfaces: { 'Waiting room': 't', 'Long corridor': 't', Courtyard: 'x', 'Consulting room 1': 't', 'Consulting room 2': 't', 'Consulting room 3': 't', 'Treatment room': 't', 'Minor injuries': 't', 'Stair hall': 't', Pharmacy: 't', 'Drug store': 'g', 'Service corridor': 'g', 'X-ray room': 'g', 'Ambulance bay': 'g', 'Back stairs': 'g', 'Records office': 'c',
    'Practice office': 'c', 'Changing room': 't', 'Flat roof': 'r', 'Plant room': 'g', 'Tank room': 'g' },
  labels: { 'Waiting room': [7.6, 18.6], 'Long corridor': [16.6, 9.6], Courtyard: [15.4, 14.3], 'Consulting room 1': [5.4, 4.9], 'Consulting room 2': [5.6, 10.3], 'Consulting room 3': [5.7, 14.3], 'Treatment room': [12.2, 5.9], 'Minor injuries': [19, 5.7], 'Stair hall': [20.2, 11.9], 'Records office': [17, 21.7], 'X-ray room': [22.6, 18.6],
    'Service corridor': [25.4, 10.2], Pharmacy: [29.4, 9.7], 'Drug store': [34.6, 9.6], 'Ambulance bay': [30.6, 13.2], 'Back stairs': [36, 13.6],
    'Staff room': [14.6, 17.3], 'Changing room': [15, 13.6], 'Practice office': [21.4, 20.6], Landing: [21, 17.4], 'Flat roof': [29.4, 11.4], 'Plant room': [35.4, 9.5], 'Tank room': [34.8, 12.4] },
  paths: [[7, 24, 3, 3], [28, 16, 5, 11], [0, 9, 2, 3]],
  // Closing time: cold strip lights, half of them out and one failing, green signs over the ways out
  light: {
    ambient: ['#43545c', '#52656a', '#4c5d61'], dark: '#0c1214', wall: '#35434a',
    lamps: [
      [0, 6.5, 18, 6, '#a4c6d0'], [0, 11.7, 19.2, 4, '#a4c6d0'], [0, 8.5, 21.8, 4.5, '#a4c6d0'], [0, 10, 14.4, 5, '#a4c6d0', 'tube'], [0, 20, 9, 5.5, '#a4c6d0'], [0, 22.5, 8.6, 3.2, '#2f9a60'],
      [0, 5.5, 5, 4.4, '#a4c6d0'], [0, 5, 14, 3, '#a4c6d0'], [0, 12, 5.4, 5, '#c4dbe2'], [0, 19, 4.6, 3, '#bfe6ee'], [0, 21.5, 17.6, 4.6, '#9fd0ff'], [0, 17.4, 18.6, 3, '#a4c6d0'],
      [0, 25, 10, 4, '#ffb060'], [0, 29.5, 8, 5, '#a4c6d0', 'tube'], [0, 35.4, 8, 4, '#a4c6d0'], [0, 28.5, 11.6, 3.6, '#2f9a60'], [0, 31, 13, 4, '#ffd9a0'], [0, 7, 25.4, 5, '#cfe4ea'], [0, 30, 17, 4.5, '#ffd9a0'],
      [1, 21, 17, 4.5, '#a4c6d0'], [1, 14.5, 18, 6, '#ffe6bd'], [1, 15, 12.4, 4, '#a4c6d0', 'tube'], [1, 22, 21, 4, '#ffe0ae'], [1, 26, 14, 4, '#ffb060'], [1, 35, 7, 4, '#ff9a4d', 'fire'], [1, 34.4, 12.4, 3.4, '#ffe6bd']],
  },
  beacons: [[5.5, 28], [16, 28]],
  picture,
  decor: [
    [0, 'mat', 8, 22, 1, 1], [0, 'plant', 3, 17, 1, 1], [0, 'poster', 5, 17, 1, 1], [0, 'poster', 7, 17, 1, 1], [0, 'papers', 7, 20, 1, 1], [0, 'toys', 4, 22, 2, 1], [0, 'monitor', 10, 18, 1, 1, 90], [0, 'phonedown', 12, 19, 1, 1], [0, 'chairdown', 9, 21, 1, 1, 60], [0, 'mud', 8, 21, 1, 1],
    [0, 'monitor', 4, 3, 1, 1], [0, 'poster', 6, 3, 1, 1], [0, 'chair', 4, 4, 1, 1, 270], [0, 'monitor', 7, 11, 1, 1], [0, 'poster', 5, 8, 1, 1], [0, 'mud', 3, 10, 1, 1, 90], [0, 'monitor', 3, 13, 1, 1, 90], [0, 'gloves', 5, 14, 1, 1],
    [0, 'heartline', 11, 4, 1, 1], [0, 'lamp', 12, 5, 1, 1], [0, 'gloves', 9, 4, 1, 1], [0, 'blood', 13, 6, 1, 1], [0, 'blood', 13, 8, 1, 1, 90], [0, 'blood', 10, 10, 1, 1], [0, 'poster', 19, 3, 1, 1], [0, 'gloves', 18, 5, 1, 1], [0, 'exit', 22, 8, 1, 1],
    [0, 'bush', 14, 12, 1, 1], [0, 'bush', 15, 12, 1, 1], [0, 'bush', 12, 15, 1, 1], [0, 'bush', 16, 14, 1, 1], [0, 'bush', 16, 15, 1, 1], [0, 'puddle', 13, 13, 2, 1], [0, 'mug', 17, 11, 1, 1],
    [0, 'papers', 16, 19, 1, 1], [0, 'monitor', 15, 18, 1, 1, 90], [0, 'papers', 18, 17, 2, 1], [0, 'lightbox', 21, 17, 1, 1], [0, 'poster', 23, 17, 1, 1],
    [0, 'pills', 28, 8, 1, 1], [0, 'pills', 30, 9, 2, 1], [0, 'glass', 27, 9, 1, 1], [0, 'holdall', 33, 7, 1, 1], [0, 'pills', 36, 9, 1, 1], [0, 'mud', 30, 14, 1, 1], [0, 'exit', 28, 11, 1, 1], [0, 'oil', 29, 12, 1, 1],
    [1, 'dinnerbox', 14, 19, 1, 1], [1, 'mug', 13, 18, 1, 1], [1, 'chair', 15, 18, 1, 1, 180], [1, 'chairdown', 13, 20, 1, 1, 110], [1, 'sink', 17, 18, 1, 1], [1, 'coats', 12, 15, 1, 1], [1, 'poster', 16, 15, 1, 1], [1, 'shoes', 13, 13, 1, 1], [1, 'towel', 15, 12, 1, 1], [1, 'clothes', 16, 13, 1, 1],
    [1, 'monitor', 22, 21, 1, 1], [1, 'papers', 20, 20, 2, 1], [1, 'frames', 22, 19, 1, 1], [1, 'plant', 19, 19, 1, 1], [1, 'mud', 23, 14, 1, 1, 90],
    [1, 'puddle', 30, 7, 2, 1], [1, 'puddle', 26, 13, 2, 1], [1, 'puddle', 28, 10, 1, 1], [1, 'pipes', 31, 11, 1, 1], [1, 'pipes', 35, 8, 2, 1], [1, 'oil', 33, 8, 1, 1], [1, 'tools', 34, 11, 1, 1]],
  notes: {
    'Waiting room': 'Coats and bags left behind. The queue screen is still counting.', 'Long corridor': 'Half the lights are out. Blood on the floor, somebody was moved.', Courtyard: 'Open sky. Windows on every side, and any of them could be watching.', 'Consulting room 1': 'Prescription half printed.', 'Consulting room 2': 'Side door was wedged with a chair. Somebody got out this way.', 'Consulting room 3': 'Glove box emptied on the floor. Someone was in a hurry.',
    'Treatment room': 'Monitor\'s still on. There\'s blood by the door.', 'Minor injuries': 'Curtains drawn round both beds.', 'Stair hall': 'Footsteps carry in here.', 'Records office': 'Cabinets forced. Papers everywhere.', 'X-ray room': 'Light box is on. Dark behind the machine.',
    'Service corridor': 'Service lights only.', Pharmacy: 'Counter\'s been smashed. Pills underfoot, mind your step.', 'Drug store': 'A holdall, half full. They never got to finish.', 'Ambulance bay': 'Stretchers out, nobody on them.', 'Back stairs': 'Door above is banging in the wind.',
    Landing: 'Way out to the roof is on the right.', 'Staff room': 'Kettle\'s still warm.', 'Changing room': 'Lockers forced open.', 'Practice office': 'Safe\'s untouched.', 'Flat roof': 'Nothing but rain up here. No cover to speak of.', 'Plant room': 'Boilers are loud. Hard to hear anything.', 'Tank room': 'Dead end. Somebody left a torch burning.' },
};

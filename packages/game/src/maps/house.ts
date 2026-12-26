/* What the house looks lived in with, and the traces of tonight. Decoration only: nothing here blocks
   movement, sight or shots. [floor, kind, x, y, width, height, turn in degrees]. Drawn by art.ts. */
import { night, windowPane as win } from '../scene.ts';
import type { Story } from '../story.ts';

const picture = (lit: boolean) =>
  night(
    `<path d="M250 420L470 220H930L1130 420z" fill="#10161e"/><path d="M820 200h60v120h-60z" fill="#10161e"/><rect x="290" y="416" width="800" height="400" fill="#19222d"/><path d="M290 612h800" stroke="#222d3a" stroke-width="8"/>${win(350, 460, false)}${win(520, 460, false)}${win(690, 460, lit)}${win(900, 460, false)}${win(350, 660, false)}${win(480, 660, false)}<rect x="650" y="652" width="92" height="164" fill="#0d1218"/><rect x="658" y="660" width="76" height="156" fill="#3a2a22"/><circle cx="722" cy="742" r="4" fill="#d6b36a"/><rect x="820" y="664" width="230" height="152" fill="#222c38"/><path d="M820 694h230M820 724h230M820 754h230M820 784h230" stroke="#19222d" stroke-width="4"/>${lit ? '<path transform="translate(170)" d="M556 520a13 13 0 1 1 13 0c14 3 18 14 18 44h-50c0 -30 5 -41 19 -44z" fill="#1c130a"/>' : ''}`,
    'M640 816l-90 84h260l-60 -84z',
  );

// prettier-ignore
export const houseStory: Story = {
  title: 'The barricaded house',
  place: 'Fenwick Lane',
  clock: [2, 17],                       // time of the first turn
  brief: ['A birthday dinner was interrupted at about eleven last night. Neighbours heard shouting, then a single shot, then nothing.',
    'A man with a rifle is holding the family upstairs. Others are with him. He stopped answering the phone twenty minutes ago.'],
  opening: 'All units, you have the house.',
  intel: { suspects: '3 to 5', hostages: '2 to 4' },
  goals: ['Martin Kell is the man with the rifle. Take him alive if you can: the family will want answers.'],
  ways: ['Faces the main stairs', 'Into the kitchen', 'Past the car, side door'],
  shut: ['neighbours are all over the drive', "a floodlight is on and they're watching", 'a van is parked across the side gate'],
  ending: { won: 'House secured', lost: 'The house is lost.', quiet: 'The house is quiet.', people: 'the family', verb: 'is' },
  surfaces: { Kitchen: 't', Bathroom: 't', Utility: 't', Garage: 'g', 'Teen bedroom': 'c', 'Small bedroom': 'c', 'Main bedroom': 'c', 'Spare bedroom': 'c' },
  labels: { Hall: [13.5, 14.6], Landing: [13.4, 6.6], Utility: [21.4, 4.9], Cupboard: [15, 8.65], Study: [19.6, 9.9], Bathroom: [12.7, 4.85], 'Living room': [6.5, 13.8], Garage: [19.4, 13.6], 'Small bedroom': [18.9, 6.6], 'Back passage': [19.4, 10.6], 'Spare bedroom': [20.4, 13.9], 'Main bedroom': [6.8, 7.6], 'Dining room': [6.4, 7.6], Kitchen: [14.4, 6.6], 'Teen bedroom': [6.6, 13.7], 'Box room': [12.7, 15.7] },
  paths: [[13, 17, 3, 2], [13, 0, 3, 2]],
  // Two in the morning: warm lamps left on, the blue of the television, and the hall light on the stairs
  light: {
    ambient: ['#4c5870', '#65616e', '#5c5a68'], dark: '#101116', wall: '#3d3d47',
    lamps: [
      [0, 3.6, 11.5, 6.5, '#6fb2ff', 'tv'], [0, 6.5, 5, 5, '#ffb45e'], [0, 13, 3.6, 3.6, '#ffe3b0'], [0, 15.5, 5.4, 3.4, '#ffe3b0'], [0, 21.5, 3.6, 2.6, '#ffe3b0'], [0, 13.5, 14, 5.5, '#ffbe6e'],
      [0, 21.4, 10.4, 3.6, '#8fc4ff'], [0, 14.6, 8.5, 1.6, '#ffd08a'],
      [1, 3.5, 8.5, 5.5, '#ffb45e'], [1, 13.6, 7, 5, '#ffbe6e'], [1, 14, 4.2, 3, '#e8f0ff'], [1, 17.3, 5.5, 3.6, '#ffa03c'], [1, 8.5, 14.8, 3.8, '#8fc4ff'], [1, 20.5, 12.6, 3.6, '#ffc98a']],
  },
  beacons: [[8.25, 20.25], [19.75, 20.25]],
  picture,
  decor: [
    [0, 'rug', 4, 11, 4, 3], [0, 'tv', 3, 10, 1, 3], [0, 'toys', 8, 13, 1, 1], [0, 'cushion', 6, 11, 1, 1, 20], [0, 'frames', 9, 9, 1, 1],
    [0, 'dinner', 5, 4, 3, 2], [0, 'balloons', 8, 3, 1, 1], [0, 'chair', 4, 4, 1, 1, 0], [0, 'chair', 4, 5, 1, 1, 0], [0, 'chair', 8, 4, 1, 1, 180], [0, 'chairdown', 8, 6, 1, 1, 40], [0, 'glass', 6, 6, 1, 1],
    [0, 'sink', 17, 3, 1, 1], [0, 'hob', 11, 3, 1, 1], [0, 'mug', 15, 5, 1, 1], [0, 'glass', 13, 3, 2, 1], [0, 'mud', 14, 4, 1, 1, 180], [0, 'washer', 20, 3, 1, 1], [0, 'basket', 22, 3, 1, 1],
    [0, 'phone', 11, 14, 1, 1], [0, 'coats', 11, 15, 1, 1], [0, 'mat', 14, 15, 1, 1], [0, 'mud', 13, 13, 1, 1, 0], [0, 'mud', 14, 12, 1, 1, 0], [0, 'shoes', 15, 15, 1, 1],
    [0, 'papers', 19, 9, 2, 1], [0, 'laptop', 21, 10, 1, 1], [0, 'tools', 21, 12, 2, 1], [0, 'oil', 17, 13, 1, 1], [0, 'bike', 22, 15, 1, 1],
    [1, 'rug', 6, 4, 3, 3], [1, 'suitcase', 7, 6, 1, 1, 15], [1, 'papers', 8, 6, 1, 1], [1, 'lamp', 3, 8, 1, 1], [1, 'towel', 12, 4, 1, 1], [1, 'tapdrip', 11, 3, 1, 1],
    [1, 'frames', 11, 8, 1, 1], [1, 'framedown', 12, 9, 1, 1, 30], [1, 'mud', 14, 7, 1, 1, 0], [1, 'toys', 18, 5, 2, 1], [1, 'nightlight', 17, 5, 1, 1], [1, 'teddy', 19, 7, 1, 1],
    [1, 'laptop', 8, 15, 1, 1], [1, 'rug', 5, 11, 3, 2], [1, 'clothes', 6, 13, 1, 1], [1, 'papers', 11, 14, 1, 1], [1, 'basket', 17, 9, 1, 1], [1, 'rug', 18, 12, 3, 2], [1, 'shoes', 20, 14, 1, 1]],
  // Reported once, when the first officer sets foot in the room
  notes: {
    'Dining room': 'Table laid for six. Birthday cake, candles never lit.', 'Living room': 'Television\'s still on, sound off.', 'Kitchen': 'Back door glass is broken. Broken from outside.', 'Utility': 'Washing machine is still warm.',
    'Hall': 'Phone\'s off the hook. Muddy boots went straight up.', 'Cupboard': 'Coats and a torch. Someone has been sitting in here.', 'Study': 'Desk\'s been turned over. They were looking for papers.', 'Garage': 'Engine is cold. Nobody has left tonight.',
    'Landing': 'Family photos on the wall. One\'s on the floor.', 'Main bedroom': 'Suitcase, half packed.', 'Bathroom': 'Tap\'s dripping. Nothing else.', 'Small bedroom': 'Child\'s room. Night light\'s on.', 'Back passage': 'Boards creak here. Mind your step.', 'Teen bedroom': 'Laptop open on a message. Not sent.', 'Box room': 'Boxes piled up against the door side. He\'s been busy.', 'Spare bedroom': 'Guest bed, slept in. Shoes still here.' },
};

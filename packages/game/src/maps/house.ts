/* What the house looks lived in with, and the traces of tonight. Decoration only: nothing here blocks
   movement, sight or shots. [floor, kind, x, y, width, height, turn in degrees]. Drawn by art.ts. */
import type { Story } from '../story.ts';

// prettier-ignore
export const houseStory: Story = {
  title: 'The barricaded house',
  place: 'Fenwick Lane',
  clock: [2, 17],                       // time of the first turn
  brief: ['A birthday dinner was interrupted at about eleven last night. Neighbours heard shouting, then a single shot, then nothing.',
    'A man with a rifle is holding the family upstairs. Others are with him. He stopped answering the phone twenty minutes ago.'],
  intel: { suspects: '4 to 6', hostages: '3 to 5' },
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

/* The words of the introduction. It is played in the training house, so everything else about the place is the same. */
import type { Story } from '../story.ts';
import { trainingStory } from './training.ts';

export const lessonStory: Story = {
  ...trainingStory,
  title: 'Introduction',
  opening: 'This is an exercise. Everyone carries blanks, and Sergeant Moss plays the suspect.',
  goals: ['Sergeant Moss is one of ours, and plays the suspect tonight.'],
  notes: {
    Reception: 'Every exercise starts here.',
    'Changing room': 'Lockers down the middle. Plenty of places to stand behind.',
  },
};

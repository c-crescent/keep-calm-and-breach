/* The introduction: an exercise in the police training house, with a colleague in the suspect's place. It is no mission, so
   it is not in MAPS. The screen walks the player through it: see lesson.ts in the game. */
import type { MapData } from '../types.ts';
import { training } from './training.ts';

export const lesson: MapData = {
  ...training,
  id: 'lesson',
  DRILL: true,
  SPAWNS: {
    squad: [
      {
        name: 'Front path',
        face: [0, -1],
        // prettier-ignore
        at: [[0, 6, 26], [0, 5, 27], [0, 6, 27], [0, 7, 27], [0, 6, 28]],
      },
    ],
    // The one suspect, in sight of the door that the lesson is about
    leader: [[0, 14, 23]],
    count: [1, 1],
    suspects: [],
    civilians: [],
  },
  GOALS: [{ kind: 'arrest', name: 'Sergeant Moss', who: 'leader' }],
};

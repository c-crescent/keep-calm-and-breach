/* Records how the rules play now, for test/recording.test.ts.
   Run it (npm run record -w @kcb/rules) only when you meant to change the rules. */
import { writeFileSync } from 'node:fs';
import { playRandom, playWhole, RANDOM, WHOLE, type Recording } from './recording.ts';

const recording: Recording = {
  random: Array.from({ length: RANDOM }, (_, n) => playRandom(n)),
  whole: WHOLE.map(playWhole),
};
writeFileSync(new URL('../test/recording.json', import.meta.url), JSON.stringify(recording, null, 1) + '\n');

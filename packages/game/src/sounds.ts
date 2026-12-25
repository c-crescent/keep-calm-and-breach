/* Every recording in the game: which files each sound has and how loud it is. Where the files come from and their
   licences are in public/audio/CREDITS.md. A test checks that both lists match the folder. */

/** One sound. Several files are takes of the same thing, so that it never plays twice alike. v evens out loudness. */
export interface Take {
  files: string[];
  v?: number;
  /** Easy to miss, and worth hearing. The music makes way for it. */
  quiet?: boolean;
  /** Plays at exactly the recorded pitch. Everything else varies a little each time. */
  steady?: boolean;
}
export const SOUNDS = {} satisfies Record<string, Take>;
export type SoundName = string;

/** A stretch that joins up with itself, with spare sound on both sides of the join. In seconds. */
export interface Loop {
  file: string;
  from: number;
  to: number;
  v: number;
}
export const LOOPS = {
  rain: { file: 'rain.mp3', from: 0.5, to: 60.5, v: 0.5 },
} satisfies Record<string, Loop>;

/** What the control room says out loud, by the kind of event. Clean voice recordings: the game adds the radio.
    An event without a recording gets the click and murmur that officers have. */
export const OPERATOR: Record<string, string[]> = {};

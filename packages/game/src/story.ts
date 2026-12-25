/* What a map looks and feels like, apart from its layout: the briefing, the lived-in details and the room notes. */

/** [floor, kind, x, y, width, height, turn in degrees] */
export type Decor = [floor: number, kind: string, x: number, y: number, w: number, h: number, turn?: number];
/** What a floor is made of: wood, tiles, bare concrete, carpet, a dance floor, dark plush carpet, a flat roof,
    snow, or the ground outside. Rain and snow fall on the last three. */
export type Surface = 'w' | 't' | 'g' | 'c' | 'd' | 'p' | 'r' | 'n' | 'x';
export interface Story {
  title: string;
  place: string;
  /** Time of the first turn: hours and minutes. */
  clock: [hours: number, minutes: number];
  /** Rain, unless it says otherwise. */
  weather?: 'rain' | 'snow';
  /** What the ground outside is made of, when it is not wet tarmac. */
  ground?: Surface;
  brief: string[];
  /** The last line of the briefing: what the team has to do. */
  task: string;
  /** Control's first words over the radio. */
  opening: string;
  intel: { suspects: string; hostages: string };
  /** Who the wounded hostage is, on a map that has one: "the nurse". */
  wounded?: string;
  /** A few words about each way in, in the order of SPAWNS.squad. */
  ways: string[];
  /** Words for the debrief. people: who was held, such as "the family". */
  ending: { won: string; lost: string; quiet: string; people: string; verb: 'is' | 'are' };
  /** Rooms that are not wood. */
  surfaces: Record<string, Surface>;
  /** Where a room's name stands, for rooms whose middle is taken. In tiles. */
  labels: Record<string, [x: number, y: number]>;
  /** Paved strips outside: x, y, width, height. */
  paths: [x: number, y: number, w: number, h: number][];
  /** Where the police cars throw their light: first red, then blue. In tiles. */
  beacons: [red: [x: number, y: number], blue: [x: number, y: number]];
  /** The scene behind the briefing and the debrief. lit: while it is still going on. */
  picture: (lit: boolean) => string;
  decor: Decor[];
  /** Reported once, when the first officer sets foot in the room. */
  notes: Record<string, string>;
}
/** The story of the map being played. Set by openMap() in maps/index.ts. */
export let D: Story;
export const useStory = (story: Story) => {
  D = story;
};

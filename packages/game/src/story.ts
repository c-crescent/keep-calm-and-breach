/* What a map looks and feels like, apart from its layout: the briefing, the lived-in details and the room notes. */

import type { Tile } from '@kcb/rules';
import type { Flicker } from './shade.ts';

/** [floor, kind, x, y, width, height, turn in degrees] */
export type Decor = [floor: number, kind: string, x: number, y: number, w: number, h: number, turn?: number];
/** What a floor is made of: wood, tiles, bare concrete, carpet, a dance floor, dark plush carpet, a flat roof,
    snow, or the ground outside. Rain and snow fall on the last three. */
export type Surface = 'w' | 't' | 'g' | 'c' | 'd' | 'p' | 'r' | 'n' | 'x';
/** A lamp: floor, where it stands and how far it reaches in tiles, its colour as #rrggbb, how it behaves, and the group
    it is switched with. The middle of tile (x, y) is x + 0.5, y + 0.5. Walls and shut doors stop its light. */
export type Lamp = [
  floor: number,
  x: number,
  y: number,
  reach: number,
  colour: string,
  flicker?: Flicker,
  group?: string,
];
/** The light of a map. It is only for show and changes nothing in the rules.
    The floor is multiplied by these colours, so white leaves it as it is and black hides it. Lamps add to them. */
export interface Light {
  /** Where no lamp reaches: outside, on the ground floor and upstairs. Rooms under the open sky get the first. */
  ambient: [outside: string, ground: string, upstairs: string];
  /** Colour of the dark over what the team can't see. Keep it nearly black. */
  dark: string;
  wall: string;
  lamps: Lamp[];
}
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
  /** Control's first words over the radio. */
  opening: string;
  intel: { suspects: string; hostages: string };
  /** Who the wounded hostage is, on a map that has one: "the nurse". */
  wounded?: string;
  /** What each of the map's own goals is about, in the order of GOALS, in a sentence or two. */
  goals?: string[];
  /** A few words about each way in, in the order of SPAWNS.squad. */
  ways: string[];
  /** Why each way in may be closed on a visit, in a few words. Only for a map that changes. */
  shut?: string[];
  /** Words for the debrief. people: who was held, such as "the family". */
  ending: { won: string; lost: string; quiet: string; people: string; verb: 'is' | 'are' };
  /** Rooms that are not wood. */
  surfaces: Record<string, Surface>;
  /** Doorways, by name, that somebody knocked through a wall. */
  holes?: string[];
  /** Machines that can be heard around the building: a loop from sounds.ts, and where it stands. */
  machines?: [loop: 'washer' | 'boiler' | 'servers' | 'clock', at: Tile][];
  /** Where a room's name stands, for rooms whose middle is taken. In tiles. */
  labels: Record<string, [x: number, y: number]>;
  /** Paved strips outside: x, y, width, height. */
  paths: [x: number, y: number, w: number, h: number][];
  light: Light;
  /** Walls in a colour of their own, such as the sides of a steel container: floor, x, y, w, h, colour. */
  painted?: [floor: number, x: number, y: number, w: number, h: number, colour: string][];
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

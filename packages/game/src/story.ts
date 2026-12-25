/* What a map looks and feels like, apart from its layout: the briefing, the lived-in details and the room notes. */
import { houseStory } from './maps/house.ts';

export type Decor = [floor: number, kind: string, x: number, y: number, w: number, h: number, turn?: number];
export interface Story {
  title: string;
  place: string;
  /** Time of the first turn: hours and minutes. */
  clock: [hours: number, minutes: number];
  brief: string[];
  intel: { suspects: string; hostages: string };
  decor: Decor[];
  notes: Record<string, string>;
}
/** The story of the map being played. */
export const D = houseStory;

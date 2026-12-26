/* Every map the game can load: its layout from the rules, and its story from this folder. */
import { changedMap, inOrder, lesson, MAPS, type Changes, type MapData } from '@kcb/rules';
import { useRules } from '../rules.ts';
import { useStory, type Story } from '../story.ts';
import { bankStory } from './bank.ts';
import { clinicStory } from './clinic.ts';
import { clubStory } from './club.ts';
import { courtStory } from './court.ts';
import { flatsStory } from './flats.ts';
import { houseStory } from './house.ts';
import { lessonStory } from './lesson.ts';
import { lodgeStory } from './lodge.ts';
import { metroStory } from './metro.ts';
import { motelStory } from './motel.ts';
import { officeStory } from './office.ts';
import { shopStory } from './shop.ts';
import { trainingStory } from './training.ts';
import { yardStory } from './yard.ts';

/** One story for each map, by the map's id. */
const STORIES: Record<string, Story> = {
  house: houseStory,
  clinic: clinicStory,
  shop: shopStory,
  club: clubStory,
  lodge: lodgeStory,
  flats: flatsStory,
  bank: bankStory,
  office: officeStory,
  court: courtStory,
  training: trainingStory,
  motel: motelStory,
  yard: yardStory,
  metro: metroStory,
};

/** In the order in which they open. */
export const maps: { data: MapData; story: Story }[] = inOrder(MAPS.map((m) => m.id)).map((id) => ({
  data: MAPS.find((m) => m.id === id)!,
  story: STORIES[id],
}));
/** Makes this the map that the whole screen works on. changed: what a run has altered about it. */
export function openMap(id: string, changed?: Changes) {
  const map = id === lesson.id ? { data: lesson, story: lessonStory } : maps.find((m) => m.data.id === id) || maps[0];
  useRules(changedMap(map.data, changed));
  useStory(map.story);
}

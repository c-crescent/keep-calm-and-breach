/* Every map the rules know. The first one is offered to new players. */
import type { MapData } from '../types.ts';
import { clinic } from './clinic.ts';
import { club } from './club.ts';
import { house } from './house.ts';
import { lodge } from './lodge.ts';
import { shop } from './shop.ts';

export const MAPS: MapData[] = [house, clinic, shop, club, lodge];

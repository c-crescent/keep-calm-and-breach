/* Every map the rules know. The first one is offered to new players. */
import type { MapData } from '../types.ts';
import { bank } from './bank.ts';
import { court } from './court.ts';
import { clinic } from './clinic.ts';
import { club } from './club.ts';
import { flats } from './flats.ts';
import { house } from './house.ts';
import { lodge } from './lodge.ts';
import { metro } from './metro.ts';
import { motel } from './motel.ts';
import { office } from './office.ts';
import { shop } from './shop.ts';
import { training } from './training.ts';
import { yard } from './yard.ts';

export const MAPS: MapData[] = [
  house,
  clinic,
  shop,
  club,
  lodge,
  flats,
  bank,
  office,
  court,
  training,
  motel,
  yard,
  metro,
];

/* The officers of a run of One Last Job have names and looks of their own, drawn at random and not to be changed. Both
   come from the run's number for them and the officer's, so they stay the same for as long as the run does. */
import { LOOKS, type OfficerLook, type Profile, type Trait } from './squad.ts';

const NAMES = [
  'Abara',
  'Becker',
  'Bello',
  'Boyd',
  'Brandt',
  'Carver',
  'Chen',
  'Costa',
  'Dacre',
  'Delgado',
  'Diaz',
  'Doyle',
  'Eze',
  'Farah',
  'Fischer',
  'Flores',
  'Gallo',
  'Grant',
  'Haddad',
  'Haines',
  'Hale',
  'Ibarra',
  'Ivanov',
  'Jansen',
  'Kaur',
  'Keane',
  'Kowal',
  'Larsen',
  'Lowry',
  'Mbeki',
  'Mercer',
  'Moreau',
  'Nakamura',
  'Nair',
  'Nwosu',
  'Ortega',
  'Park',
  'Petrov',
  'Quinn',
  'Rossi',
  'Sato',
  'Shaw',
  'Sokol',
  'Tanaka',
  'Torres',
  'Vance',
  'Walsh',
  'Yilmaz',
];
/** A number from 0 up to 1 that is always the same for the same words. */
function draw(...parts: (string | number)[]) {
  let h = 2166136261;
  for (const c of parts.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}
/** Officer n of the run. No two of a run share a name until the names run out. */
export function runProfile(face: number, n: number): Profile {
  const names = NAMES.map((name) => [draw(face, name), name] as const).sort((a, b) => a[0] - b[0]);
  const pick = (t: Trait) => {
    const all = Object.keys(LOOKS[t].of);
    return all[Math.floor(draw(face, n, t) * all.length)];
  };
  const look = {
    uniform: 'black',
    head: pick('head'),
    hair: pick('hair'),
    tint: pick('tint'),
    skin: pick('skin'),
    face: pick('face'),
  } as OfficerLook;
  return { name: names[n % names.length][1], look };
}

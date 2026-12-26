/* The names and looks of the officers on the roster. They change nothing in the rules, so the host never hears of them. */
import { store } from './dom.ts';

/** Each look is one choice from every list in LOOKS, by its id. */
export const LOOKS = {
  uniform: {
    name: 'Uniform',
    of: { black: '#2b2f35', navy: '#2b4068', olive: '#4d5634', grey: '#666d75', sand: '#8c7855' },
  },
  head: { name: 'Headgear', of: { helmet: 'Helmet', cap: 'Cap', headset: 'Headset', none: 'None' } },
  hair: {
    name: 'Hair',
    of: { short: 'Short', shaved: 'Shaved', curly: 'Curly', bun: 'Bun', long: 'Long', bald: 'Bald' },
  },
  tint: {
    name: 'Hair colour',
    of: { black: '#1c1a1d', brown: '#4a3020', auburn: '#8a4326', blond: '#c9a25c', grey: '#9a9ca0', white: '#dedcd6' },
  },
  skin: {
    name: 'Skin',
    of: { a: '#f2d0b4', b: '#dfae88', c: '#c48d63', d: '#9c6a45', e: '#74492e', f: '#4c3022' },
  },
  face: {
    name: 'Face',
    of: { plain: 'Plain', stubble: 'Stubble', beard: 'Beard', glasses: 'Glasses', both: 'Both' },
  },
} as const;
export type Trait = keyof typeof LOOKS;
export type OfficerLook = { [K in Trait]: keyof (typeof LOOKS)[K]['of'] };
export interface Profile {
  name: string;
  look: OfficerLook;
}
export const TRAITS = Object.keys(LOOKS) as Trait[];
export const NAME_LENGTH = 14;

const look = (
  skin: OfficerLook['skin'],
  hair: OfficerLook['hair'],
  tint: OfficerLook['tint'],
  head: OfficerLook['head'],
  face: OfficerLook['face'],
): OfficerLook => ({ uniform: 'black', head, hair, tint, skin, face });
/** The places in a team, and the colour each has on the map. */
export const PLACES = ['You', 'Blue One', 'Blue Two', 'Green One', 'Green Two'];
export const BANDS = ['#f5f5f2', '#6ba1ff', '#6ba1ff', '#35c79a', '#35c79a'];
/** For whoever is in reserve. */
export const NO_BAND = '#7d838c';
/** The whole roster. The first five go unless the player chooses others. */
export const USUAL_SQUAD: Profile[] = [
  { name: 'Ellis', look: look('b', 'short', 'brown', 'headset', 'plain') },
  { name: 'Okafor', look: look('e', 'shaved', 'black', 'helmet', 'beard') },
  { name: 'Reyes', look: look('c', 'bun', 'black', 'helmet', 'plain') },
  { name: 'Lindqvist', look: look('a', 'long', 'blond', 'cap', 'plain') },
  { name: 'Rahman', look: look('d', 'curly', 'black', 'none', 'glasses') },
  { name: 'Novak', look: look('a', 'short', 'grey', 'headset', 'stubble') },
  { name: 'Adeyemi', look: look('f', 'bun', 'black', 'cap', 'plain') },
  { name: 'Castillo', look: look('c', 'short', 'auburn', 'helmet', 'both') },
];

const tidy = (name: unknown) =>
  typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH).trim() : '';
/** Reads a squad that may come from anywhere. Whatever is missing or unknown stays as in the squad it is laid over. */
export function readSquad(raw: unknown, over = USUAL_SQUAD): Profile[] {
  const list = Array.isArray(raw) ? raw : [];
  return over.map((usual, i) => {
    const { name, look } = (list[i] || {}) as { name?: unknown; look?: Record<string, unknown> };
    return {
      name: tidy(name) || usual.name,
      look: Object.fromEntries(
        TRAITS.map((t) => {
          const want = look?.[t];
          return [t, typeof want === 'string' && Object.hasOwn(LOOKS[t].of, want) ? want : usual.look[t]];
        }),
      ) as OfficerLook,
    };
  });
}
export let squad = readSquad(store.get('squad'));
export function setSquad(next: Profile[]) {
  squad = readSquad(next);
  store.set('squad', squad);
}
/** Who of the roster is on the mission that is showing, by place. */
let aboard: number[] = [];
export function setAboard(crew: number[]) {
  aboard = crew;
}
/** An officer's profile by their id in a mission: o1 to o5. */
export const profile = (id: string): Profile => squad[aboard[+id.slice(1) - 1]];

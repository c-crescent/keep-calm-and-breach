/* What officers carry: a weapon, armour and three slots for items. Every item is one more way to do something.
   None of them makes an officer better at everything. */
import { ARMOUR, WEAPON } from './numbers.ts';
import type { AmmoId, ArmourId, ItemId, KitId, LaterGear, Loadout, NewGear, Setup, WeaponId } from './types.ts';

export const SLOTS = 3;
export interface Item {
  name: string;
  /** How many one slot holds. */
  each: number;
  /** There is no use in carrying a second one. */
  single?: boolean;
  /** What it does, in a sentence or two. */
  text: string;
}
export const ITEMS: Record<ItemId, Item> = {
  flash: { name: 'Flashbang', each: 1, text: 'Stuns everyone near it for three seconds, officers too.' },
  charge: { name: 'Breaching charges', each: 2, text: 'Blow a door in and stun whoever is behind it.' },
  wedge: { name: 'Door wedges', each: 2, text: 'Keep a door shut. Forcing it takes time and makes noise.' },
  camera: { name: 'Door camera', each: 1, single: true, text: 'Looks under a shut door, and finds locks and traps.' },
  ram: {
    name: 'Door ram',
    each: 1,
    single: true,
    text: 'Opens any door at the first blow, locked or wedged. As loud as a kick and a little slower.',
  },
  pepper: {
    name: 'Pepper spray',
    each: 3,
    text: 'Stuns one suspect for four seconds and never misses, but you must be within two metres.',
  },
  taser: {
    name: 'Taser',
    each: 2,
    text: 'Stuns one suspect for five seconds from up to five metres. It can miss, and armour stops it.',
  },
  sensor: { name: 'Door sensors', each: 2, text: 'Stuck on a shut door, it tells you when someone opens it.' },
  shield: {
    name: 'Ballistic shield',
    each: 1,
    single: true,
    text: 'Stops shots from the front, also for those behind it. Not a rifle. Slower, and pistol only.',
  },
  gas: {
    name: 'Tear gas',
    each: 1,
    text: 'Fills a room for ten seconds. Breaks the will to fight, spoils aim and drives people out. Hostages may run.',
  },
  bombkit: {
    name: 'Bomb disposal kit',
    each: 1,
    single: true,
    text: 'Makes a bomb safe. Also disarms a trapped door in one second instead of three.',
  },
  wallmic: {
    name: 'Wall microphone',
    each: 1,
    single: true,
    text: 'Hears exactly where people are up to eight metres behind any wall, steel doors or not. Loud music drowns it.',
  },
  firstaid: {
    name: 'First aid kit',
    each: 1,
    text: 'Gets one wounded officer back to full strength. With it, a bleeding hostage is treated in a third of the time.',
  },
  mirror: {
    name: 'Corner mirror',
    each: 1,
    single: true,
    text: 'Shows what is round a corner or through an open doorway, up to eight metres, without stepping out. Someone calm may notice it.',
  },
  throwcam: {
    name: 'Throwable camera',
    each: 1,
    text: 'Thrown like a flashbang, it shows everything within eight metres for the rest of the mission. Someone calm may spot it and break it.',
  },
  smoke: {
    name: 'Smoke grenade',
    each: 1,
    text: 'Fills a room with smoke for fifteen seconds. Nobody sees or aims through it, on either side.',
  },
  mask: {
    name: 'Gas mask',
    each: 1,
    single: true,
    text: 'Tear gas does nothing to its wearer: no coughing, and no worse aim.',
  },
};
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const WEAPON_TEXT: Record<WeaponId, string> = {
  rifle: 'Two hits in one, and accurate at any distance.',
  smg: 'Fires fastest. Best in small rooms.',
  quietsmg: 'Shots barely carry past the next room. Less accurate than the submachine gun at a distance.',
  shotgun: 'Two hits in one, up to four metres.',
  pistol: 'The only gun that goes with the shield.',
  pepperball:
    'Blinds suspects across a room, armour or not. A short stun, but many give up. The rules for shooting stay the same.',
  breachgun:
    'Shoots the lock out of a door at once, and everyone hears it. A wedge or steel holds. In a fight, good up to three metres.',
  beanbag: 'Knocks suspects over without killing them. The rules for shooting stay the same.',
};
/** What can be loaded instead of standard rounds. Guns that never wound have rounds of their own. */
export const AMMO: Record<AmmoId, { name: string; text: string }> = {
  pierce: {
    name: 'Armour-piercing rounds',
    text: 'Armour counts for nothing. They can go through and hit whoever stands behind.',
  },
  hollow: {
    name: 'Hollow-point rounds',
    text: 'One hit more where there is no armour, so fewer live to be arrested. Armour stops half of them.',
  },
};
export const AMMO_IDS = Object.keys(AMMO) as AmmoId[];
export const ARMOUR_TEXT: Record<ArmourId, string> = {
  none: '',
  light: 'Takes two hits before you go down with the third.',
  heavy: 'Takes one hit more, and you walk a little slower.',
};
/** The armour that officers can choose from. */
export const VESTS: ArmourId[] = ['light', 'heavy'];

/** What missions can unlock. Everything else is there from the start. */
export const NEW_GEAR: NewGear[] = [
  'ram',
  'pepper',
  'taser',
  'beanbag',
  'sensor',
  'shield',
  'gas',
  'bombkit',
  'wallmic',
  'firstaid',
  'pepperball',
  'mirror',
  'breachgun',
  'ammo',
  'quietsmg',
  'throwcam',
  'smoke',
  'mask',
];
export const gearName = (id: NewGear) =>
  id === 'ammo'
    ? 'Ammunition choice'
    : id === 'beanbag' || id === 'pepperball' || id === 'breachgun' || id === 'quietsmg'
      ? WEAPON[id].name
      : ITEMS[id].name;

/** Equipment of later versions, shown so that players know what is coming. It has no rules yet: to bring one in, move it
    to ITEMS or WEAPON, add it to NEW_GEAR and let a mission in CAMPAIGN give it. COMING says which one is planned to. */
export const LATER: Record<LaterGear, { name: string; text: string }> = {
  launcher: { name: 'Grenade launcher', text: 'Sends rubber, gas and flash rounds further than anyone can throw.' },
  sting: { name: 'Sting grenade', text: 'Scatters rubber pellets that stagger everyone near it.' },
  decoy: { name: 'Noise decoy', text: 'Makes a noise where you throw it, to draw suspects there.' },
  barricade: { name: 'Folding barricade', text: 'Cover you carry in and set up where you need it.' },
  pouch: { name: 'Ammo pouch', text: 'Extra ammunition for a long mission.' },
};
export const LATER_IDS = Object.keys(LATER) as LaterGear[];

/** Ready-made picks. */
export const KITS: Record<KitId, Loadout & { name: string }> = {
  assault: { name: 'Assault', weapon: 'rifle', armour: 'light', items: ['flash', 'flash', 'wedge'] },
  breacher: { name: 'Breacher', weapon: 'shotgun', armour: 'heavy', items: ['charge', 'flash', 'wedge'] },
  scout: { name: 'Scout', weapon: 'smg', armour: 'light', items: ['camera', 'flash', 'wedge'] },
};
export const DEFAULT_KITS: KitId[] = ['scout', 'assault', 'breacher', 'assault', 'scout'];
export const loadoutOf = (kit: KitId): Loadout => {
  const { weapon, armour, items } = KITS[kit];
  return { weapon, armour, items: items.slice() };
};
export const usualGear = (): Loadout[] => DEFAULT_KITS.map(loadoutOf);

const carries = (allowed: readonly string[], id: string) =>
  !(NEW_GEAR as string[]).includes(id) || allowed.includes(id);
/** Makes a loadout out of whatever arrives: gear that exists, that is allowed, and that goes together. */
export function fitLoadout(raw: unknown, usual: Loadout, allowed: readonly string[] = NEW_GEAR): Loadout {
  if (typeof raw === 'string') return Object.hasOwn(KITS, raw) ? loadoutOf(raw as KitId) : usual;
  if (!raw || typeof raw !== 'object') return usual;
  const { weapon, ammo, armour, items } = raw as Partial<Record<keyof Loadout, unknown>>,
    kept: ItemId[] = [];
  for (const id of Array.isArray(items) ? items : usual.items)
    if (
      kept.length < SLOTS &&
      typeof id === 'string' &&
      Object.hasOwn(ITEMS, id) &&
      carries(allowed, id) &&
      !(ITEMS[id as ItemId].single && kept.includes(id as ItemId))
    )
      kept.push(id as ItemId);
  const gun = kept.includes('shield')
    ? 'pistol'
    : typeof weapon === 'string' && Object.hasOwn(WEAPON, weapon) && carries(allowed, weapon)
      ? (weapon as WeaponId)
      : usual.weapon;
  return {
    weapon: gun,
    ...(typeof ammo === 'string' && Object.hasOwn(AMMO, ammo) && carries(allowed, 'ammo') && !WEAPON[gun].soft
      ? { ammo: ammo as AmmoId }
      : {}),
    armour:
      VESTS.includes(armour as ArmourId) && Object.hasOwn(ARMOUR, armour as string)
        ? (armour as ArmourId)
        : usual.armour,
    items: kept,
  };
}
/** Everyone's gear out of a setup. Up to version 0.3 a setup held the names of five kits instead. */
export function gearOf(raw: unknown, allowed?: readonly string[]): Loadout[] {
  const { gear, kits } = (raw && typeof raw === 'object' ? raw : {}) as Partial<Setup> & { kits?: unknown },
    given = Array.isArray(gear) ? gear : Array.isArray(kits) ? kits : [];
  return usualGear().map((usual, i) => fitLoadout(given[i], usual, allowed));
}
/** How many of each item a loadout holds. */
export const countItems = (items: ItemId[]) =>
  Object.fromEntries(ITEM_IDS.map((id) => [id, items.filter((q) => q === id).length * ITEMS[id].each])) as Record<
    ItemId,
    number
  >;

import type { ArmourId, KitId, WeaponId } from './types.ts';

// ---- Numbers to tune. 10 ticks = 1 second, 1 tile = 1 m.
export const RULES = {
  turnTicks: 50,
  softCover: 15,
  hardCover: 40,
  walk: 5,
  walkDiag: 7,
  quiet: 8,
  quietDiag: 11,
  heavy: 1,
  knock: 10,
  open: 10,
  pick: 40,
  disarm: 30,
  kick: 8,
  kickLocked: 70,
  camera: 20,
  listen: 25,
  charge: 20,
  blow: 3,
  throwT: 5,
  fuse: 10,
  arrest: 15,
  secure: 10,
  check: 8,
  wedge: 12,
  unwedge: 15,
  force: 100,
  flashRadius: 3.6,
  flashSuspect: 30,
  flashOfficer: 18,
  throwMax: 9,
  react: 4,
  reactAggressive: 3,
  suspectAim: 6,
  shoutEvery: 13,
  holdPatience: 60,
  nerve: 62,
  // Missed shots: how wide of the line they can still hit someone, in metres, and how often (percent)
  stray: { wide: 1.1, chance: 30, wideHostage: 2.5, chanceHostage: 70 },
  noise: { walk: 4, shout: 10, kick: 18, flash: 22, shot: 24, blast: 30, pick: 1.5, force: 14 },
};
// hits: pistol hits to go down. dmg: how many pistol hits one shot counts as.
export const ARMOUR: Record<ArmourId, { name: string; hits: number; slow?: number }> = {
  none: { name: 'No armour', hits: 2 },
  light: { name: 'Light armour', hits: 3 },
  heavy: { name: 'Heavy armour', hits: 4, slow: 1 },
};
export interface Weapon {
  name: string;
  /** Chance to hit at no distance, and how much of it each metre costs. */
  acc: number;
  fall: number;
  /** Tenths of a second between shots. */
  rate: number;
  dmg: (distance: number) => number;
}
export const WEAPON: Record<WeaponId, Weapon> = {
  pistol: { name: 'Pistol', acc: 84, fall: 5, rate: 7, dmg: () => 1 },
  smg: { name: 'Submachine gun', acc: 92, fall: 5, rate: 4, dmg: () => 1 },
  rifle: { name: 'Rifle', acc: 94, fall: 3, rate: 7, dmg: () => 2 },
  shotgun: { name: 'Shotgun', acc: 98, fall: 7, rate: 9, dmg: (d) => (d <= 4 ? 2 : 1) },
};
export interface Kit {
  name: string;
  weapon: WeaponId;
  armour: ArmourId;
  flash: number;
  charge: number;
  wedge: number;
  camera: number;
}
export const KITS: Record<KitId, Kit> = {
  assault: { name: 'Assault', weapon: 'rifle', armour: 'light', flash: 2, charge: 0, wedge: 1, camera: 0 },
  breacher: { name: 'Breacher', weapon: 'shotgun', armour: 'heavy', flash: 1, charge: 2, wedge: 1, camera: 0 },
  scout: { name: 'Scout', weapon: 'smg', armour: 'light', flash: 1, charge: 0, wedge: 3, camera: 1 },
};
export const DEFAULT_KITS: KitId[] = ['scout', 'assault', 'breacher', 'assault', 'scout'];
/** For the maps with music. Like WOUND, kept apart from RULES, which every save carries a copy of. */
export const MUSIC = {
  /** Tenths of a second it takes to cut the music. */
  cut: 20,
  /** How often, out of 100, a suspect in that room who expects trouble goes to cut it, each turn. */
  suspect: 12,
};
/** For the maps with steel doors. */
export const STEEL = {
  /** Tenths of a second it takes to pick the lock. The work stays done if someone else carries on. */
  pick: 120,
  /** Tenths of a second it takes to unlock them all from the panel. */
  release: 20,
};
/** For the maps with a wounded hostage. */
export const WOUND = {
  /** Tenths of a second it takes to stop the bleeding. */
  treat: 40,
  /** How often, out of 100, they call out in a turn when an officer is near enough to hear. */
  callOut: 35,
};

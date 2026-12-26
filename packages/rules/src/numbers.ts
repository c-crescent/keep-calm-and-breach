import type { ArmourId, WeaponId } from './types.ts';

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
  /** Knocks people over and never wounds them. */
  soft?: boolean;
  /** How far a shot is heard, in metres, when it is quieter than RULES.noise.shot. */
  noise?: number;
}
export const WEAPON: Record<WeaponId, Weapon> = {
  pistol: { name: 'Pistol', acc: 84, fall: 5, rate: 7, dmg: () => 1 },
  smg: { name: 'Submachine gun', acc: 92, fall: 5, rate: 4, dmg: () => 1 },
  rifle: { name: 'Rifle', acc: 94, fall: 3, rate: 7, dmg: () => 2 },
  shotgun: { name: 'Shotgun', acc: 98, fall: 7, rate: 9, dmg: (d) => (d <= 4 ? 2 : 1) },
  beanbag: { name: 'Beanbag shotgun', acc: 94, fall: 7, rate: 12, dmg: () => 1, soft: true },
  pepperball: { name: 'Pepper-ball gun', acc: 92, fall: 4, rate: 8, dmg: () => 1, soft: true },
  breachgun: { name: 'Breaching shotgun', acc: 90, fall: 10, rate: 11, dmg: (d) => (d <= 3 ? 2 : 1) },
  quietsmg: { name: 'Suppressed submachine gun', acc: 92, fall: 7, rate: 4, dmg: () => 1, noise: 6 },
};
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
/** For the maps with goals of their own. Times are in tenths of a second. */
export const TASK = {
  bag: 15,
  /** Stays done if someone else carries on. */
  defuse: 60,
  /** Points for an optional goal. */
  bonus: 10,
};
/** How the score is made up. Everything but start is taken off it. */
export const SCORE = {
  start: 100,
  /** For shooting every suspect, all of it justified. Shooting some costs that share of it, so the same restraint earns
      the same grade on a map with 4 suspects and on one with 13. */
  allShot: 24,
  /** For a suspect killed without need, on top of the shot itself. */
  badKill: 25,
  badShot: 4,
  hostage: 25,
  wounded: 4,
  down: 12,
};
/** The least score for each grade, best first. A lost mission is an F, whatever happened in it. */
export const GRADES: [grade: string, least: number][] = [
  ['A', 95],
  ['B', 80],
  ['C', 60],
  ['D', 0],
];
/** The least and the most that a shot can hit, out of 100, whatever helps or hinders it. */
export const HIT = { least: 8, most: 95 };
/** How sound gets about, in metres. How loud things are is RULES.noise and GEAR. */
export const HEARING = {
  /** What a shut door takes off. Thin ones take nothing. */
  door: 3,
  steel: 9,
  /** From how far the team hears footsteps in an ordinary building. */
  steps: 7,
  /** From how far a knock can draw suspects. */
  knock: 16,
};
/** The items that came with versions 0.4 to 0.6. Kept apart from RULES for the same reason. Times are in tenths of a second. */
export const GEAR = {
  /** Time for a blow, and how long whoever stands right behind the door reels. */
  ram: { time: 14, stun: 15 },
  sensor: { time: 12 },
  /** range: how near you must be, in metres. */
  pepper: { time: 5, range: 2.3, chance: 100, stun: 40, noise: 3 },
  taser: { time: 4, range: 5.2, chance: 85, stun: 50, noise: 6 },
  /** How long a hit keeps someone down, with and without armour, and what it does to their will to fight. */
  beanbag: { stun: 25, armoured: 12, morale: 20 },
  /** The powder gets past armour. It costs little courage by itself, but like tear gas it makes giving up likelier. */
  pepperball: { stun: 18, morale: 8 },
  /** Time to shoot the lock out of a door. Louder than a kick, and never fails. */
  breachgun: { time: 6, noise: 30 },
  /** wide, deep: how far off the line and behind the target a round that went through can still hit someone, in metres.
      chance: how often it does, out of 100. */
  pierce: { wide: 0.8, deep: 6, chance: 60 },
  /** Hits more where there is no armour. stopped: how often armour stops the round altogether, out of 100. */
  hollow: { more: 1, stopped: 50 },
  stick: { time: 4 },
  /** reach: how far it hears, in metres. */
  wallmic: { time: 25, reach: 8 },
  /** treat: how long a bleeding hostage takes with the kit at hand. */
  firstaid: { time: 40, treat: 15 },
  /** Time to disarm a door with the right tools. */
  bombkit: { disarm: 10 },
  /** reach: how far it shows, in metres. notice: how often, out of 100, someone calm who could see it does, and from how near. */
  mirror: { time: 15, reach: 8, notice: 25, near: 5 },
  /** A thrown camera. reach: how far it sees, in metres. notice: how often, out of 100, someone calm who sees it from
      that near breaks it, when it lands and after each turn. land: how far off it is heard landing. */
  throwcam: { reach: 8, notice: 20, near: 4, land: 3 },
  /** Extra time for each step. */
  shield: { slow: 1 },
  gas: {
    /** Metres it spreads, and how long it hangs. */
    radius: 3.6,
    lasts: 100,
    noise: 8,
    /** After this long in it people react. */
    bite: 10,
    /** Morale lost each second, and how much likelier giving up gets. */
    morale: 3,
    pressure: 20,
    /** What it takes off everyone's aim. */
    aim: 30,
    /** How often, out of 100, suspects leave and hostages run. */
    leave: 75,
    panic: 50,
    /** How long an officer without a gas mask stands choking when it first bites. */
    choke: 10,
    /** How often, out of 100, a suspect with a grenade who is in a fight throws it, and from how near at least. */
    thrown: 40,
    least: 2.5,
  },
  /** Metres it spreads, and how long it hangs. */
  smoke: { radius: 3.6, lasts: 150, noise: 8 },
};

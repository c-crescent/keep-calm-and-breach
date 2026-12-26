/* The shapes shared by the rules, the host and the screen. Everything here is plain JSON. */

/** A square metre of the map: f = floor (0 ground, 1 upstairs), then column and row. */
export interface Tile {
  f: number;
  x: number;
  y: number;
}
/** A tile and the direction someone on it faces. */
export interface Pose extends Tile {
  fx: number;
  fy: number;
}

// ---- Maps
/** steel: locked from the start. Nobody can kick it in, listen at it or look under it. */
export type DoorKind = 'door' | 'arch' | 'outside' | 'steel';
export interface DoorInfo extends Tile {
  id: number;
  name: string;
  kind: DoorKind;
}
export interface Furniture extends Tile {
  kind: string;
  w: number;
  h: number;
  hard: boolean;
  /** Nobody can see or shoot over it. */
  tall: boolean;
}
export interface Stairs {
  name: string;
  x: number[];
  low: number[];
  high: number[];
  up: number;
}
export type Spot = [floor: number, x: number, y: number];
export type RoomRect = [floor: number, name: string, x: number, y: number, w: number, h: number];
export interface Spawns {
  squad: { name: string; face: [number, number]; at: Spot[]; closed?: boolean }[];
  leader: Spot[];
  count: [least: number, most: number];
  /** How many hostages there are. Four, unless the map says otherwise. */
  hostages?: number;
  suspects: Spot[];
  /** How many of the suspects wear armour, out of 100. 15, unless the map says otherwise. The leader always does. */
  armoured?: number;
  civilians: Spot[];
}
/** Someone outside who sees in through the windows and open doors, and reports it. They never shoot. */
export interface Watcher {
  name: string;
  kind: 'sniper' | 'camera';
  /** Where they are, in tiles. It may lie off the map. */
  x: number;
  y: number;
  /** The floors they can see into, and how far, in metres. */
  floors: number[];
  range: number;
  /** A stretch out of doors that they cover, under the open sky: x, y, w, h. Without it they look into the building
      through its windows and open doors. */
  area?: [x: number, y: number, w: number, h: number];
}
/** Something a map asks for besides securing every suspect. Without optional, the mission can't be completed until it is
    done, and fails if it no longer can be. An optional one gives bonus points and costs nothing when missed.
    name: as in the middle of a sentence, such as "the ledger" or "Dale Pike". */
export type Goal = { name: string; optional?: boolean } & (
  | /** Goes off after this many turns unless someone with a kit makes it safe. at: open floor or low furniture. */
    { kind: 'bomb'; turns: number; at: Spot[] }
    /** One of the hostages. Once an officer has reached them, they walk out alone when the way is clear.
      exits: where they count as out. Any tile outside a street door, unless the map says otherwise. */
  | { kind: 'witness'; at: Spot[]; exits?: Spot[] }
  /** A suspect who has to be taken alive. */
  | { kind: 'arrest'; who: 'leader' | 'other' }
  /** Something to find and bag. at: open floor or low furniture. */
  | { kind: 'evidence'; at: Spot[] }
);
/** A map as written by hand. createMap() works out the rest. */
export interface MapData {
  id: string;
  W: number;
  H: number;
  /** The building's outline on each floor, outside walls included, as one or more rectangles: floor, x, y, w, h.
      Floors may differ. Where a floor lies over a lower one's roof, the roof is drawn. */
  SHELL: [floor: number, x: number, y: number, w: number, h: number][];
  /** Floor 1 lies under the street instead of over it. */
  BASEMENT?: boolean;
  ROOMS: RoomRect[];
  /** Openings in the upper floor: x, y, w, h. People upstairs see across them, and those at the edge see down through them. */
  VOID?: [x: number, y: number, w: number, h: number][];
  DOORS: [floor: number, x: number, y: number, name: string, kind: DoorKind][];
  STAIRS: Stairs[];
  HARD: string[];
  /** Kinds of furniture that also block sight and shots, like a wall. */
  TALL?: string[];
  FURNITURE: [floor: number, kind: string, x: number, y: number, w: number, h: number][];
  SPAWNS: Spawns;
  /** The doors that a run may wall up or knock through, one of each on a visit. Missing: the map does not change. */
  CHANGES?: { walls: string[]; doors?: NonNullable<Changes['opened']>[] };
  /** Set on a map that has been changed. */
  CHANGED?: Changes;
  /** Outside walls with glass in them. Only watchers see through: from inside, the lights turn them into mirrors. */
  WINDOWS?: Spot[];
  WATCHERS?: Watcher[];
  /** Loud music hides every footstep, and listening at doors is no use, until someone cuts it here. */
  MUSIC?: Spot;
  /** Where all the steel doors can be unlocked at once: the panel or desk itself, which nobody can stand on. */
  RELEASE?: Spot;
  /** Doors inside are thin: a locked one gives at the first kick, and sound goes straight through. */
  THIN?: boolean;
  /** Items that everyone has on this map, on top of their own. They take no slot. */
  LENDS?: ItemId[];
  /** How far footsteps carry, compared with an ordinary building. */
  CARRY?: number;
  /** How many of the suspects, out of 100, carry a tear gas grenade and wear a gas mask. The leader always does. */
  GAS?: number;
  /** One hostage is wounded and dies after this many turns unless an officer reaches them. at: where they may lie. */
  WOUNDED?: { turns: number; at: Spot[] };
  /** An exercise, not a mission. Suspects stand still and give up when challenged, nobody shoots or gets hurt, no door is
      locked or trapped, and it always starts the same way. The host saves and records nothing of it. */
  DRILL?: boolean;
  GOALS?: Goal[];
}

// ---- Equipment
export type WeaponId = 'pistol' | 'smg' | 'rifle' | 'shotgun' | 'beanbag' | 'pepperball' | 'breachgun' | 'quietsmg';
/** What a gun is loaded with, when it is not standard rounds. */
export type AmmoId = 'pierce' | 'hollow';
export type ArmourId = 'none' | 'light' | 'heavy';
export type KitId = 'assault' | 'breacher' | 'scout';
export type ItemId =
  | 'flash'
  | 'charge'
  | 'wedge'
  | 'camera'
  | 'ram'
  | 'pepper'
  | 'taser'
  | 'sensor'
  | 'shield'
  | 'gas'
  | 'bombkit'
  | 'wallmic'
  | 'firstaid'
  | 'mirror'
  | 'throwcam'
  | 'smoke'
  | 'mask';
/** What missions can unlock. */
export type NewGear =
  | 'ram'
  | 'pepper'
  | 'taser'
  | 'beanbag'
  | 'sensor'
  | 'shield'
  | 'gas'
  | 'bombkit'
  | 'wallmic'
  | 'firstaid'
  | 'pepperball'
  | 'mirror'
  | 'breachgun'
  | 'ammo'
  | 'quietsmg'
  | 'throwcam'
  | 'smoke'
  | 'mask';
/** Equipment that is listed already and comes with a later version. Nobody can take it yet. */
export type LaterGear = 'launcher' | 'sting' | 'decoy' | 'barricade' | 'pouch';
/** What one officer takes along. */
export interface Loadout {
  weapon: WeaponId;
  /** Missing for standard rounds. */
  ammo?: AmmoId;
  armour: ArmourId;
  items: ItemId[];
}

// ---- People
export interface Moving extends Tile {
  of: number;
  ox: number;
  oy: number;
  t: number;
  n: number;
  done?: boolean;
  via?: Tile[];
}
interface Body extends Pose {
  id: string;
  n: number;
  hp: number;
  max: number;
  armour: ArmourId;
  stun: number;
  mv?: Moving | null;
  look?: Tile | null;
  path?: Tile[] | null;
  wait?: number;
  track?: number;
  aim?: number;
  step?: number;
  stepT?: number;
  /** For how long they have been breathing tear gas. */
  fumes?: number;
}
export type Mode = 'justified' | 'aggressive';
export type Element = 'lead' | 'blue' | 'green';
export type Pair = 'blue' | 'green';
/** How many of each item an officer has left. */
type Carried = Record<ItemId, number>;
export interface Officer extends Body, Carried {
  el: Element;
  weapon: WeaponId;
  ammo?: AmmoId;
  mode: Mode;
  stop: boolean;
  /** Door and side the camera looks into, while it is under a door. */
  cam: [door: number, side: number] | null;
  /** Came into this mission of a run with a wound. */
  hurt?: 1;
  /** The tile they hold a corner mirror over, and which way it is turned. */
  peek?: Pose;
  plan: Step[];
  act: string;
  track: number;
  cd: number;
  shout: number;
  wait: number;
  g?: string;
  low?: boolean;
  halt?: boolean;
  home?: { fx: number; fy: number } | null;
  tgt?: string | null;
  met?: number;
  pathTo?: number;
  /** How many people they have arrested on this mission. */
  arrests?: number;
  /** How many suspects they have shot down on this mission, and how many of those were no threat. Host only: they may not know
      yet. Missing in a mission that began before this was counted. */
  downed?: number;
  wrongly?: number;
  /** ms1, ms2 ...: whether this officer sees that suspect at the moment. Host only. */
  [seen: `ms${string}`]: number;
}
export type SuspectMode = 'calm' | 'wary' | 'contact' | 'fight' | 'threat' | 'up' | 'fake' | 'cuffed';
export interface Suspect extends Body {
  /** Someone the team was sent to arrest. */
  name?: string;
  leader?: boolean;
  weapon: WeaponId;
  mode: SuspectMode;
  morale: number;
  flashed: number;
  timer: number;
  aim: number;
  cd: number;
  goal: Tile | null;
  think: number;
  unseen: number;
  home: string;
  from: Tile | null;
  checked?: number;
  challenged?: number;
  ambush?: number | null;
  /** How many baits this suspect has laid, and on which turn the last one was. */
  lured?: number;
  luredAt?: number;
  /** Called out that they give up, and whether they mean it. */
  word?: 'true' | 'false';
  /** The door they are about to leave ajar. */
  ajar?: number | null;
  drawn?: number;
  held?: string | null;
  watch?: Tile;
  /** On their way to cut the music, so that they can listen. */
  mute?: number;
  work?: number;
  pinned?: number;
  away?: number;
  lost?: number;
  lastBad?: boolean;
  /** The last turn in which they breathed tear gas. */
  gassed?: number;
  /** Tear gas grenades of their own, and the gas mask that comes with them. Only on maps with GAS. */
  gas?: number;
  mask?: 1;
}
export interface Civilian extends Body {
  /** leaving: the witness, on their own way out of the building. */
  mode: 'scared' | 'secured' | 'leaving';
  /** The officer who secured them. Host only. */
  by?: string;
  /** The witness, and what they are called. */
  name?: string;
  nerve: number;
  calls: number;
  /** Bleeding, and unable to move, until an officer sees to them. */
  wounded?: number;
  goal: Tile | null;
  unseen: number;
  comply?: number;
  cried?: number;
  jump?: number;
  work?: number;
}
export type Person = Officer | Suspect | Civilian;

/** How a person looks to someone who sees them. */
export type Look =
  | 'armed'
  | 'aim'
  | 'threat'
  | 'up'
  | 'fake'
  | 'stunned'
  | 'cuffed'
  | 'down'
  | 'checked'
  | 'scared'
  | 'comply'
  | 'panic'
  | 'wounded'
  | 'leaving'
  | 'secured';
/** Where the team last saw someone. gone = they looked again and nobody was there. */
export interface Sighting extends Tile {
  turn: number;
  look: Look;
  gone?: number;
}

export interface DoorState extends Tile {
  id: number;
  open: boolean;
  arch: boolean;
  locked: boolean;
  trapped: boolean;
  charge: boolean;
  wedged: boolean;
  /** How long someone has worked on the lock of a steel door, in tenths of a second. */
  picked?: number;
  /** Reports when someone opens it. */
  sensor?: boolean;
  knowLock: boolean;
  knowTrap: boolean;
  /** What the team last saw: open or shut. */
  seen: boolean;
  /** Set when a suspect opened it out of sight: what the team still believes about it. */
  thought?: { charge: boolean; wedged: boolean; locked: boolean; trapped: boolean };
}

// ---- Orders
/** Counters that a step picks up while it is carried out. */
interface Progress {
  t?: number;
  t2?: number;
  no?: number;
  no2?: number;
  w?: number;
  /** The door being opened on the way, and for how long. */
  on?: number;
  n0?: number;
}
export type DoorWork =
  | 'camera'
  | 'listen'
  | 'knock'
  | 'open'
  | 'disarm'
  | 'kick'
  | 'ram'
  | 'breach'
  | 'charge'
  | 'blow'
  | 'wedge'
  | 'sensor';
/** Something done to a person. auto = the officer decided it, nobody ordered it. */
interface Handling {
  id: string;
  quiet?: boolean;
  auto?: number;
}
export type StepOf =
  | { k: 'move'; to: Tile; quiet?: boolean; must?: number; careful?: number; key?: number }
  | { k: 'face'; to: Tile }
  | { k: 'flash'; to: Tile; g?: string }
  | { k: 'gas'; to: Tile; g?: string }
  | { k: 'throwcam'; to: Tile; g?: string }
  | { k: 'smoke'; to: Tile; g?: string }
  | { k: 'wait'; n: number }
  | { k: 'mark' }
  /** Leaves a light stick where they stand. */
  | { k: 'stick' }
  | { k: 'ahead' }
  | { k: 'follow' }
  | ({ k: 'arrest' } & Handling)
  | ({ k: 'check' } & Handling)
  | ({ k: 'secure' } & Handling)
  | ({ k: 'pepper' } & Handling)
  | ({ k: 'taser' } & Handling)
  /** First aid for an officer. */
  | ({ k: 'aid' } & Handling)
  /** Listens through the wall they stand at. */
  | { k: 'mic' }
  /** Holds the mirror out over eye, a tile within arm's reach, turned towards to. */
  | { k: 'mirror'; eye: Tile; to: Tile }
  /** id: a goal's. */
  | ({ k: 'bag' } & Handling)
  | ({ k: 'defuse' } & Handling)
  | { k: 'cover'; id: string; quiet?: boolean }
  | { k: 'cut' }
  | { k: 'release' }
  | { k: DoorWork; d: number }
  /** code M waits for the player's mark. d = the door it is for, go = that door was opened, which counts as the mark. */
  | { k: 'hold'; code: string; base?: number; d?: number; go?: number }
  | { k: 'until'; n: number; d?: number; bang?: string; gone?: number }
  | { k: 'guard'; post?: number }
  /** Something a pair could be told, for the player's own officer. It becomes steps when they get to it. */
  | { k: 'order'; c: Command }
  | { k: 'sweep'; g: string; quiet?: boolean; to?: number; off?: number; alone?: number; jam?: number };
export type Step = StepOf & Progress;
export type StepKind = Step['k'];

export type CommandKind =
  | 'stack'
  | 'open'
  | 'disarm'
  | 'bang'
  | 'kick'
  | 'ram'
  | 'breach'
  | 'blow'
  | 'camera'
  | 'listen'
  | 'draw'
  | 'wedge'
  | 'sensor'
  | 'clear'
  | 'bangin'
  | 'gasin'
  | 'sweep'
  | 'move'
  | 'look'
  | 'flash'
  | 'gas'
  | 'throwcam'
  | 'smoke'
  | 'cut'
  | 'release'
  | 'pepper'
  | 'taser'
  | 'aid'
  | 'mic'
  | 'mirror'
  | 'arrest'
  | 'check'
  | 'secure'
  | 'bag'
  | 'defuse'
  | 'stick'
  | 'follow'
  | 'hold';
/** An order to a pair. Both pairs act as one when their g matches. */
export interface Command {
  k: CommandKind;
  d?: number;
  to?: Tile;
  id?: string;
  zone?: string;
  also?: 'camera' | 'listen';
  quiet?: boolean;
  mark?: boolean;
  /** One of them leaves a light stick first, and then they get on with this. */
  stick?: boolean;
  g?: string | number;
}
export interface OfficerOrders {
  mode: Mode;
  plan?: Step[];
  stop?: boolean;
  quiet?: boolean;
}
export type Commands = Partial<Record<Pair, Command>>;
/** One turn's orders. Only the player's own officer has a plan; the pairs get commands. */
export interface Orders {
  cmd: Commands;
  officers: Record<string, OfficerOrders>;
}

// ---- Progress between missions
/** The best result on a map: the score, and how many turns that attempt took. */
export interface Best {
  score: number;
  turns: number;
}
/** What the player has completed. It outlives every mission and every version of the game. */
export interface Completed {
  v: 1;
  /** By the map's id. A map that is in here has been completed. */
  done: Record<string, Best>;
}

/** What an officer did on one mission. */
export interface Deeds {
  arrests: number;
  /** Suspects they shot down, and how many of those were no threat. */
  downed: number;
  wrongly: number;
  /** Hostages they secured who are still alive. */
  rescued: number;
}
/** What one officer of the roster has done. */
export interface ServiceRecord extends Deeds {
  missions: number;
  /** For how many of the missions downed, wrongly and rescued were counted. Version 0.6 did not count them. */
  tracked: number;
  /** Missions they ended wounded or down. */
  wounded: number;
}
/** What the team has done together. It can be more than its officers did: a trap belongs to nobody. */
export interface TeamRecord extends Deeds {
  missions: number;
  /** For how many of the missions everything but the arrests was counted. */
  tracked: number;
  won: number;
  /** Hostages who died. */
  lost: number;
}
/** The service records of the whole roster, by an officer's place in it. */
export interface Service {
  v: 1;
  officers: ServiceRecord[];
  team: TeamRecord;
  /** The attempts that are already in it. */
  counted: number[];
}

// ---- The mission, as the host holds it. Never send this to a player: see view.ts.
/** Fewer suspects, less armour on them, or no traps. strong: more of it. */
export interface Ease {
  what: 'suspects' | 'armour' | 'traps';
  strong: boolean;
}
/** What is different about a map in one mission of a run. The choices themselves are kept, not numbers into the map's
    lists, so that a saved mission opens the same after the lists have changed. */
export interface Changes {
  /** The name of the door that is walled up. */
  walled: string;
  /** A door knocked through a wall: floor, x, y, name. */
  opened?: [f: number, x: number, y: number, name: string];
  /** The way in that is closed, as an index into SPAWNS.squad. */
  shut: number;
  /** The room lamps are off. Only for show. */
  dark?: boolean;
}
export interface Setup {
  /** Only in a run, on a map that changes. */
  changed?: Changes;
  /** Only in a run of One Last Job. face: what the screen draws names and looks from. who: the officer in each place,
      by number. There may be fewer than five. */
  run?: { face: number; who: number[]; wounded?: number[] };
  /** Only in a run, when that was the reward: what makes this mission easier. */
  ease?: Ease;
  /** How much harder than usual the mission is: one suspect more for each, and more of them in armour. */
  hard?: number;
  start: number;
  /** One for each officer, your own first. */
  gear: Loadout[];
  /** Who of the roster stands in each place, your own first. Missing in saves from before 0.6: the first five. */
  crew?: number[];
}
export interface Flying extends Tile {
  of: number;
  ox: number;
  oy: number;
  t: number;
  g?: string;
  /** Tear gas, not a flashbang. */
  gas?: number;
  /** A camera, not a flashbang. */
  cam?: number;
  /** Thrown by a suspect. */
  theirs?: 1;
  /** A smoke grenade. */
  smoke?: number;
}
/** Tear gas in the air, and for how many tenths of a second more. */
export interface Cloud extends Tile {
  left: number;
  /** Tear gas that a suspect threw. Officers without a mask choke on it, and on their own only aim worse. */
  theirs?: 1;
}
export interface Heard extends Tile {
  told?: number;
  calm?: boolean;
  lure?: number;
}
export interface Sweep {
  zone: string;
  seen: Record<number, number>;
  done?: number;
  posts?: Record<string, { i: number }>;
}
export interface Stats {
  shots: number;
  bad: number;
  arrests: number;
  killsOk: number;
  killsBad: number;
  civBySquad: number;
}
export type Outcome = 'won' | 'lost' | null;
/** How one of the map's goals stands. */
export interface GoalState {
  /** g1 for the map's first goal. */
  id: string;
  kind: Goal['kind'];
  name: string;
  optional?: boolean;
  /** The bomb or the evidence. */
  at?: Tile;
  /** The suspect or the witness. */
  who?: string;
  /** Bombs: the last turn before it goes off, and how long someone has worked on it. */
  last?: number;
  t?: number;
  /** The team knows where it is, or has reached the witness. */
  found?: number;
  /** Witness: whether there is a safe way out, and if not, the room that has to be cleared first. */
  way?: boolean;
  needs?: string;
  end?: 'done' | 'lost';
}
/** The mission clock. last: the last turn that the wounded hostage survives. end: how it ended. */
export interface Clock {
  last: number;
  end?: 'safe' | 'dead';
}
export interface State {
  v: number;
  /** Which map, by its id. */
  map: string;
  seed: number;
  setup: Setup;
  turn: number;
  rules: typeof import('./numbers.ts').RULES;
  rolls: Record<string, number>;
  over: Outcome;
  why?: string;
  flying: Flying[];
  gas?: Cloud[];
  /** Cameras that were thrown and still send a picture. */
  cams?: Tile[];
  /** Smoke in the air. Nobody sees or aims through it. */
  smoke?: Cloud[];
  /** Light sticks on the floor. They only mark a place, and suspects take no notice. */
  sticks?: Tile[];
  heard: Heard[];
  known: Record<string, Sighting>;
  player: string;
  marks: number;
  bangs: Record<string, number>;
  sweeps: Record<string, Sweep>;
  /** When each pair last saw each armed suspect, for Stop on contact: 'blue:s1' and the turn. */
  spotted?: Record<string, number>;
  /** Lines already heard this mission, so that they don't repeat. */
  said?: string[];
  quiet: number;
  knocks: number;
  cmdN: number;
  task: Record<Pair, string>;
  stats: Stats;
  officers: Officer[];
  suspects: Suspect[];
  civs: Civilian[];
  doors: DoorState[];
  radio?: number;
  fire?: Record<string, number> | null;
  clock?: Clock;
  /** Only on maps that ask for more than securing every suspect. */
  goals?: GoalState[];
  /** Only on maps with a witness: what the team has not looked at yet, by room. A room that is not in it has been cleared. */
  unlooked?: Record<string, number[]>;
  /** All that has to be done is done, and the player may end the mission or go on looking for the rest. */
  clear?: number;
  /** Only on maps with music. */
  music?: 'on' | 'cut';
  /** Only on maps with steel doors that can be released together. */
  steel?: 'locked' | 'released';
  /** The room where the watchers last reported each person. */
  reported?: Record<string, string>;
}

// ---- What happened, tenth of a second by tenth of a second
export interface GameEvent extends Tile {
  t: number;
  turn: number;
  type: string;
  who?: string;
  text?: string;
  /** Whether the team saw or heard it. */
  seen: boolean;
  // Shots only
  at?: string;
  gun?: WeaponId;
  tf?: number;
  tx?: number;
  ty?: number;
  hit?: boolean;
  off?: boolean;
}
export interface OfficerFrame extends Pose {
  id: string;
  hp: number;
  max: number;
  act: string;
  stun: number;
  track: number;
  /** Where they hold a corner mirror, if they do. */
  peek?: Pose;
}
export interface PersonFrame extends Pose {
  id: string;
  n: number;
  look: Look;
  vis: boolean;
  last: Sighting | null;
  /** Suspects only. Filled in for the team's view. */
  weapon?: WeaponId;
  /** Somebody the mission is about. Filled in for the team's view. */
  name?: string;
}
/** 0 shut, 1 open, 2 charge set, 3 wedged, 4 sensor on it */
export type DoorLook = 0 | 1 | 2 | 3 | 4;
export interface Frame {
  ev: GameEvent[];
  /** One entry per tile: 1 where the team can see. */
  vis: Uint8Array;
  doors: DoorLook[];
  fly: Flying[];
  /** Missing when there is none. */
  gas?: Cloud[];
  /** Thrown cameras. Missing when there is none. */
  cams?: Tile[];
  smoke?: Cloud[];
  heard: Heard[];
  officers: OfficerFrame[];
  suspects: PersonFrame[];
  civs: PersonFrame[];
}
export interface TurnResult {
  state: State;
  frames: Frame[];
  log: GameEvent[];
}

// ---- Used while a turn runs
export type Walker = 'o' | 's' | 'n';
export interface Want {
  e: Person;
  to: Tile;
  quiet?: boolean;
  via?: Tile[] | null;
  push?: number;
}
export type Shot = [from: Officer | Suspect, at: Person];
export type Hit = [who: Person, hits: number, by: Officer | Suspect];
export type Say = (
  type: string,
  p: Tile & { id?: string | number },
  text: string,
  seen?: boolean,
  by?: Person | null,
) => void;

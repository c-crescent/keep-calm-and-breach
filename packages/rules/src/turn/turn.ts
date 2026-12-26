/* What the parts of a turn offer each other. */
import type { Civilian, DoorState, Hit, Officer, Person, Shot, Suspect, Tile, Want } from '../types.ts';
import type { Call } from './calls.ts';
import type { Context } from './context.ts';

export interface Events {
  /** People within radius metres hear it, measured along the floor plan. */
  noise(p: Tile, radius: number, why: string): void;
  /** Cuts the music. Everyone inside notices, and knows where it was done. */
  silence(by: Person): void;
  bolt(c: Civilian): void;
  draw(o: Officer): void;
  /** Unlocks every steel door from the panel. */
  release(by: Person): void;
  openDoor(D: DoorState, by: Person, how: 'open' | 'kick' | 'ram' | 'breach' | 'charge' | 'force'): void;
  flashAt(p: Tile, radius: number, len: number, offLen: number, label: string, g?: string): void;
  gasAt(p: Tile, theirs?: 1): void;
  camAt(p: Tile): void;
  /** Lets suspects find the thrown cameras. */
  spotCams(list?: Tile[]): void;
  smokeAt(p: Tile): void;
  /** Smoke thins with time. */
  clears(): void;
  /** What tear gas does in a tenth of a second to everyone who breathes it. */
  fumes(): void;
  /** Leaves a suspect unable to do anything for this long. */
  daze(s: Suspect, ticks: number): void;
  hurt(e: Person, n: number, by?: Person): void;
  shaken(who: Person): void;
  shoot(a: Officer | Suspect, b: Person, hits: Hit[]): void;
}
export interface Officers {
  officer(o: Officer, wants: Want[], shots: Shot[]): void;
}
export interface Suspects {
  contact(s: Suspect, o: Person): void;
  told(c: Civilian): void;
  /** Something the team hears from someone it can't see. bait = it is meant to draw them in. */
  call(who: Suspect | Civilian, from: Tile, kind: Call, bait?: boolean): void;
  cry(c: Civilian): void;
  intend(s: Suspect): void;
  suspect(s: Suspect, wants: Want[], shots: Shot[]): void;
  civilian(c: Civilian, wants: Want[]): void;
}
export interface Movement {
  move(wants: Want[]): void;
  advance(e: Person): void;
  snap(): void;
}
export interface Goals {
  /** What the team has found, and which goals are settled. Called after every tenth of a second. */
  progress(): void;
  /** The witness makes their own way out. */
  leave(c: Civilian, wants: Want[]): void;
  /** Bombs run on. Called when the turn has been played. */
  countdown(): void;
}
/** Everything that runs during one turn. */
export type Turn = Context & Events & Officers & Suspects & Movement & Goals;

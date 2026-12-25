/* What the parts of a turn offer each other. */
import type { Civilian, DoorState, Hit, Officer, Person, Shot, Suspect, Tile, Want } from '../types.ts';
import type { Context } from './context.ts';

export interface Events {
  /** People within radius metres hear it, measured along the floor plan. */
  noise(p: Tile, radius: number, why: string): void;
  bolt(c: Civilian): void;
  draw(o: Officer): void;
  openDoor(D: DoorState, by: Person, how: 'open' | 'kick' | 'charge' | 'force'): void;
  flashAt(p: Tile, radius: number, len: number, offLen: number, label: string, g?: string): void;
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
  intend(s: Suspect): void;
  suspect(s: Suspect, wants: Want[], shots: Shot[]): void;
  civilian(c: Civilian, wants: Want[]): void;
}
export interface Movement {
  move(wants: Want[]): void;
  advance(e: Person): void;
  snap(): void;
}
/** Everything that runs during one turn. */
export type Turn = Context & Events & Officers & Suspects & Movement;

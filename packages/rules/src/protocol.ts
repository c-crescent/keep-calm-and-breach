/* The messages between a player's screen and whoever holds the mission. All of it is plain JSON, so it can travel
   inside one page, over a peer-to-peer link or to a server without changing. */
import type { Unlock } from './campaign.ts';
import type { GameEvent, Orders, Completed, Service, Setup } from './types.ts';
import type { TeamView, TurnReport } from './view.ts';

/** auto is written after every change. slot is the player's own save. */
export type Slot = 'auto' | 'slot';
/** The screen's own notes (draft orders, radio notes, which floor is showing). The host stores them with a save and never reads them. */
export type Desk = unknown;

export type ToHost =
  | { type: 'new'; map: string; setup: Setup }
  /** The same mission from the start, with everyone in the same places. */
  | { type: 'again' }
  | { type: 'orders'; turn: number; orders: Orders; desk: Desk }
  /** Ends a mission in which only optional goals are left. */
  | { type: 'finish'; desk: Desk }
  /** Plays the last turn back. */
  | { type: 'replay' }
  | { type: 'save'; slot: Slot; desk: Desk }
  | { type: 'load'; slot: Slot }
  | { type: 'saves' }
  | { type: 'progress' }
  /** Adds a record that the player exported before. The best of both stays. */
  | { type: 'import'; progress: unknown; service?: unknown };

export interface SaveInfo {
  slot: Slot;
  map: string;
  turn: number;
  over: boolean;
}
/** What has been completed, and what that opens. */
export interface Standing {
  progress: Completed;
  /** The maps that may be played, in order. */
  open: string[];
  unlocked: Unlock[];
  /** What each officer of the roster has done. */
  service: Service;
}
/** Sent with the turn that completes a mission. */
export interface Won {
  before: Standing;
  after: Standing;
}
export type ToPlayer =
  | { type: 'mission'; view: TeamView; log: GameEvent[]; canReplay: boolean; desk: Desk }
  | { type: 'turn'; report: TurnReport; won?: Won }
  | { type: 'finished'; view: TeamView; won: Won }
  | { type: 'saves'; saves: SaveInfo[] }
  | ({ type: 'progress' } & Standing)
  | { type: 'saved'; ok: boolean }
  | { type: 'error'; message: string };

/** How a screen reaches the host. */
export interface Connection {
  ask(message: ToHost): Promise<ToPlayer>;
}

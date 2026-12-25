/* The messages between a player's screen and whoever holds the mission. All of it is plain JSON, so it can travel
   inside one page, over a peer-to-peer link or to a server without changing. */
import type { GameEvent, Orders, Setup } from './types.ts';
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
  /** Plays the last turn back. */
  | { type: 'replay' }
  | { type: 'save'; slot: Slot; desk: Desk }
  | { type: 'load'; slot: Slot }
  | { type: 'saves' };

export interface SaveInfo {
  slot: Slot;
  map: string;
  turn: number;
  over: boolean;
}
export type ToPlayer =
  | { type: 'mission'; view: TeamView; log: GameEvent[]; canReplay: boolean; desk: Desk }
  | { type: 'turn'; report: TurnReport }
  | { type: 'saves'; saves: SaveInfo[] }
  | { type: 'saved'; ok: boolean }
  | { type: 'error'; message: string };

/** How a screen reaches the host. */
export interface Connection {
  ask(message: ToHost): Promise<ToPlayer>;
}

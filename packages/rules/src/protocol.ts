/* The messages between a player's screen and whoever holds the mission. All of it is plain JSON, so it can travel
   inside one page, over a peer-to-peer link or to a server without changing. */
import type { Unlock } from './campaign.ts';
import type { Ease, GameEvent, Orders, Completed, Loadout, NewGear, Service, Setup, Changes } from './types.ts';
export type { Ease };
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
  | { type: 'import'; progress: unknown; service?: unknown; record?: unknown }
  /** How the run of One Last Job stands. */
  | { type: 'run' }
  /** Begins a new run. One that was still going is gone. */
  | { type: 'run-new' }
  /** Equipment for the officers of the run. */
  | { type: 'run-kit'; officers: RunOfficer[] }
  /** Who goes on the run's next mission, by number, your own place first. */
  | { type: 'run-squad'; crew: number[] }
  /** Uses a first aid kit on this wounded officer. */
  | { type: 'run-aid'; officer: number }
  /** Takes one of the rewards on offer, by its place in the list. */
  | { type: 'run-reward'; pick: number }
  /** Picks the next mission out of the maps on offer. */
  | { type: 'run-map'; map: string }
  /** Begins the run's next mission, by the way in with this number. */
  | { type: 'run-go'; start: number }
  /** Goes back into the run's mission. */
  | { type: 'run-load' }
  /** Abandons the run. Only this and a failed mission end one: leaving a mission just pauses it. */
  | { type: 'run-quit' };

export interface RunOfficer {
  /** Stays with the officer all through the run. */
  n: number;
  gear: Loadout;
  /** Takes one hit less until they have sat out a mission or had a first aid kit. */
  wounded?: boolean;
}
/** How many of each piece of found equipment a run has. */
export type Stock = Partial<Record<NewGear, number>>;
/** A reward, for the next mission of a run. */
export type Reward =
  /** A new officer. piece: equipment they bring, after a good mission. */
  | { kind: 'recruit'; n: number; piece?: NewGear }
  /** Equipment for the team, for the rest of the run. */
  | { kind: 'gear'; pieces: NewGear[] }
  /** Makes the next mission easier. */
  | { kind: 'ease'; ease: Ease };
/** The best run so far: how many missions it completed, and their scores added up. */
export interface RunBest {
  missions: number;
  score: number;
}
/** What a screen is told of a run. */
export interface RunInfo {
  face: number;
  cleared: number;
  score: number;
  officers: RunOfficer[];
  /** Who goes next, by number, in the places they take: the first is yours. */
  crew: number[];
  stock: Stock;
  /** What there is to choose from, until one is taken. */
  rewards: Reward[] | null;
  ease: Ease | null;
  /** The maps to choose the next mission from. */
  offer: string[];
  fallen: number[];
  /** The next mission, or the one under way. */
  map: string;
  /** What is different about that map this time. */
  changed?: Changes;
  hard: number;
  start: number;
  /** The turn of the mission under way, or null between missions. */
  turn: number | null;
  over: { why: string; map: string } | null;
  /** How the last mission that ended went. down: who it cost. */
  last: { map: string; won: boolean; score: number; grade: string; down: number[] } | null;
}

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
  /** The best run of One Last Job. */
  record: RunBest;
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
  | { type: 'run'; run: RunInfo | null; record: RunBest }
  | { type: 'error'; message: string };

/** How a screen reaches the host. */
export interface Connection {
  ask(message: ToHost): Promise<ToPlayer>;
}

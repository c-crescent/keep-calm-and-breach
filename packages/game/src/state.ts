/* What this screen is showing right now, and small questions about it.
   ui.view is all the screen knows about the mission. The host decides what is in it. */
import type { KeyName } from './keys.ts';
import { M } from './rules.ts';
import {
  believedState,
  type Frame,
  type GameEvent,
  type Officer,
  type Orders,
  type Pair,
  type State,
  type Step,
  type TeamView,
  type Won,
  type Tile,
} from '@kcb/rules';

/** Who the next order is for. */
export type Scope = 'you' | 'team' | Pair;
/** Someone who can have standing switches: you or one pair. */
export type Group = 'you' | Pair;
export type Toggle = 'quiet' | 'mark' | 'stop';
export type Toggles = Record<Group, { quiet: boolean; mark?: boolean; stop: boolean }>;
/** The orders being drawn up this turn. */
export interface Draft extends Orders {
  tog: Toggles;
}
/** One line of the radio log. v is the colour of the speaker. */
export interface Note {
  turn: number;
  t: number;
  from: string;
  text: string;
  v: string;
}
export type Menu = { to: Tile } & (
  | { kind: 'door'; d: number }
  | { kind: 'tile' | 'music' | 'release' }
  | { kind: 'officer' | 'suspect' | 'hostage'; id: string }
);
export interface Playing {
  frames: Frame[];
  i: number;
  turn: number;
  done: (() => void) | null;
  /** The held breath before anything moves. */
  hush: boolean;
  last: number;
  said: Note[];
  zones: (string | null)[];
  f?: number;
  replay?: boolean;
}
export type Bubble = Omit<GameEvent, 'at'> & { at: number; cap?: string | null; lift: number };
export type Aim = Extract<Step, { k: 'flash' } | { k: 'gas' }>;

interface Ui {
  view: TeamView;
  /** The world as the team believes it to be, for the rules' planning functions. */
  world: State;
  orders: Draft;
  /** Orders are with the host and the answer is not back yet. */
  waiting: boolean;
  canReplay: boolean;
  /** Frames of the last turn, for a replay, and which turn that was. */
  frames: Frame[] | null;
  lastTurn: number;
  pv: { state: State; frames: Frame[]; log: GameEvent[] };
  /** Flashbangs and tear gas that each officer is going to throw. */
  aimed: Record<string, Aim[]>;
  log: GameEvent[];
  notes: Note[];
  scope: Scope;
  hist: string[];
  menu: Menu | null;
  tool: 'face' | 'flash' | 'gas' | null;
  scrub: number;
  playing: Playing | null;
  floor: number;
  /** The player has dragged the map since the turn began, so it stays where they put it. */
  looked: boolean;
  bubbles: Bubble[];
  hot: number[];
  /** How each objective and modifier stood when the last turn began. Nothing before the first. */
  before: Record<string, string> | null;
  panel: 'log' | 'keys' | null;
  seenRooms: string[];
  asking: KeyName | null;
  /** What the mission just won has changed: nothing for one that was loaded. */
  won: Won | null;
}
// view, world, orders and pv are filled in when a mission opens. Nothing reads them before that.
export const ui = {
  waiting: false,
  canReplay: false,
  frames: null,
  lastTurn: 0,
  aimed: {},
  log: [],
  notes: [],
  scope: 'you',
  hist: [],
  menu: null,
  tool: null,
  scrub: 0,
  playing: null,
  floor: 0,
  looked: false,
  bubbles: [],
  hot: [0, 0],
  before: null,
  panel: null,
  seenRooms: [],
  asking: null,
  won: null,
} as unknown as Ui;

export const locked = () => !!ui.playing || ui.waiting || !!ui.view.over;
export const off = (id: string): Officer | undefined => ui.view.officers.find((o) => o.id === id);
export const me = (): Officer => off(ui.view.player)!;
export const plan = (): Step[] => ui.orders.officers[ui.view.player].plan!;
export const men = (el: Pair) => ui.view.officers.filter((o) => o.el === el && o.hp > 0);
export const els = (): Pair[] => (ui.scope === 'team' ? ['blue', 'green'] : ui.scope === 'you' ? [] : [ui.scope]);
export const team = () => els().flatMap(men);
export function show(v: TeamView) {
  ui.view = v;
  ui.world = believedState(v);
}
/** Whether the map's music plays at this moment, also halfway through a turn being played. */
export const music = () => {
  const P = ui.playing,
    cut = P ? P.frames.findIndex((f) => f.ev.some((e) => e.type === 'music')) : -1;
  return P && cut >= 0 ? (P.i < cut ? 'on' : 'cut') : ui.view.music;
};
/** The same for the steel doors. */
export const steel = () => {
  const P = ui.playing,
    done = P ? P.frames.findIndex((f) => f.ev.some((e) => e.type === 'release')) : -1;
  return P && done >= 0 ? (P.i < done ? 'locked' : 'released') : ui.view.steel;
};
/** The light sticks on the floor at this moment, and those that this turn's orders will add. */
export const sticks = (): { down: Tile[]; planned: Tile[] } => {
  const P = ui.playing,
    same = (a: Tile, b: Tile) => a.f === b.f && a.x === b.x && a.y === b.y,
    old = ui.view.sticks;
  if (!P) return { down: old, planned: (ui.pv.state.sticks || []).filter((q) => !old.some((p) => same(p, q))) };
  // A replay starts from before the ones that were dropped in it
  const drops = P.frames.flatMap((f, i) => f.ev.filter((e) => e.type === 'stick').map((e) => ({ e, i })));
  return {
    down: [...old.filter((q) => !drops.some((d) => same(d.e, q))), ...drops.filter((d) => d.i <= P.i).map((d) => d.e)],
    planned: [],
  };
};
export function clear() {
  ui.menu = ui.tool = ui.playing = ui.frames = null;
  ui.before = null;
  ui.waiting = false;
  ui.scrub = 0;
  ui.bubbles = [];
  ui.hist = [];
}
export const known = (id: string) => {
  const k = ui.view.known[id];
  return k && !k.gone ? k : null;
};
// Everyone the team knows of, suspects first
export const everyone = (kind = '') =>
  Object.keys(ui.view.known)
    .filter((id) => id.startsWith(kind) && known(id))
    .sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : +a.slice(1) - +b.slice(1)));
export const SCOPES: [Scope, string][] = [
  ['you', 'You'],
  ['team', 'Team'],
  ['blue', 'Blue'],
  ['green', 'Green'],
];
/** What the two floors of this map are called on the buttons. */
export const floors = () => ['Ground', M.BASEMENT ? 'Basement' : 'Upstairs'];
export const scopesUp = (): Scope[] =>
  SCOPES.map(([q]) => q).filter(
    (q) => q === 'you' || (q === 'team' ? (['blue', 'green'] as const) : [q]).flatMap(men).length,
  );

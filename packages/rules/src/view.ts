/* What the team knows, and nothing else. This is the line that hidden facts must not cross:
   the host turns its State into a TeamView before anything reaches a player.
   When you add something to State, it stays hidden until you add it here. */
import { believed, isSuspect, nameOf } from './people.ts';
import { RULES } from './numbers.ts';
import { deedsOf } from './roster.ts';
import type { Rules } from './rules.ts';
import { score, type Score } from './score.ts';
import type {
  Clock,
  Cloud,
  Civilian,
  Deeds,
  DoorState,
  Flying,
  Frame,
  GameEvent,
  GoalState,
  Officer,
  Orders,
  Outcome,
  Pair,
  PersonFrame,
  Setup,
  Sighting,
  State,
  Suspect,
  Sweep,
  Tile,
  WeaponId,
} from './types.ts';

/** Someone the team has seen. now = they can see them at this moment. */
export interface Known extends Sighting {
  now: boolean;
  weapon?: WeaponId;
  /** Somebody the mission is about. */
  name?: string;
}
/** Everything that comes out once the mission is over. */
export interface Result extends Score {
  why?: string;
  dead: number;
  down: number;
  killsOk: number;
  killsBad: number;
  /** What each officer did, by their place in the team. */
  deeds: Deeds[];
  /** The whole story, including what nobody saw. */
  truth: GameEvent[];
}
export interface TeamView {
  map: string;
  setup: Setup;
  turn: number;
  rules: typeof RULES;
  over: Outcome;
  player: string;
  officers: Officer[];
  /** Doors as the team believes them to be. */
  doors: DoorState[];
  known: Record<string, Known>;
  heard: { f: number; x: number; y: number; told: boolean }[];
  flying: Flying[];
  gas: Cloud[];
  cams: Tile[];
  smoke: Cloud[];
  sticks: Tile[];
  marks: number;
  bangs: Record<string, number>;
  sweeps: Record<string, Sweep>;
  cmdN: number;
  task: Record<Pair, string>;
  clock: Clock | null;
  /** The map's own goals. at and who are missing until the team has found them. */
  goals: GoalState[];
  /** Only optional goals are left: the player may finish. */
  clear: boolean;
  /** Whether loud music plays. Missing on maps without music. */
  music?: 'on' | 'cut';
  /** Whether the steel doors have been released. Missing on maps where they can't be. */
  steel?: 'locked' | 'released';
  result: Result | null;
}
/** One tenth of a second as the team saw it. vis is packed into text: see packTiles(). */
export interface TeamFrame extends Omit<Frame, 'vis'> {
  vis: string;
}
/** What the host tells a player about one turn. */
export interface TurnReport {
  /** The turn that was played. */
  turn: number;
  frames: TeamFrame[];
  log: GameEvent[];
  /** How things stand after it. */
  view: TeamView;
}

/** One hexadecimal digit for every four tiles. */
export function packTiles(vis: Uint8Array): string {
  let s = '';
  for (let i = 0; i < vis.length; i += 4)
    s += ((vis[i] ? 8 : 0) | (vis[i + 1] ? 4 : 0) | (vis[i + 2] ? 2 : 0) | (vis[i + 3] ? 1 : 0)).toString(16);
  return s;
}
export function unpackTiles(text: string): Uint8Array {
  const vis = new Uint8Array(text.length * 4);
  for (let i = 0; i < text.length; i++) {
    const n = parseInt(text[i], 16);
    for (let j = 0; j < 4; j++) vis[i * 4 + j] = (n >> (3 - j)) & 1;
  }
  return vis;
}
export const openFrame = (f: TeamFrame): Frame => ({ ...f, vis: unpackTiles(f.vis) });

/** An officer without the host's notes on who they are looking at. */
function teamOfficer(o: Officer): Officer {
  const copy: Officer = { ...o };
  delete copy.tgt;
  delete copy.met;
  delete copy.downed;
  delete copy.wrongly;
  for (const k in copy) if (/^ms\d+$/.test(k)) delete copy[k as `ms${string}`];
  return copy;
}
const teamDoor = (d: DoorState): DoorState => ({
  id: d.id,
  f: d.f,
  x: d.x,
  y: d.y,
  arch: d.arch,
  open: d.seen,
  seen: d.seen,
  knowLock: d.knowLock,
  knowTrap: d.knowTrap,
  ...(d.picked ? { picked: d.picked } : {}),
  ...(d.sensor ? { sensor: true } : {}),
  ...believed(d),
});
const tile = (p: Tile): Tile => ({ f: p.f, x: p.x, y: p.y });

/** A goal without what the team has yet to find out. */
function teamGoal(S: State, { at, who, end, ...g }: GoalState): GoalState {
  const seen = who && S.known[who],
    // Nobody tells them that the one they were sent for has died out of sight
    told = end !== 'lost' || g.kind !== 'arrest' || (seen && ['down', 'checked'].includes(seen.look));
  return { ...g, ...(at && g.found ? { at } : {}), ...(seen ? { who } : {}), ...(end && told ? { end } : {}) };
}
/** An event as the team noticed it: people they have never seen keep their name to themselves. */
function teamEvent(S: State, e: GameEvent): GameEvent {
  const stranger = [...S.suspects, ...S.civs].filter((p) => !S.known[p.id]),
    hide = (id: string | undefined) => (id && stranger.some((p) => p.id === id) ? id[0] + '?' : id),
    copy = { ...e };
  if (e.who) copy.who = hide(e.who);
  if (e.at) copy.at = hide(e.at);
  if (e.text) for (const p of stranger) copy.text = copy.text!.replaceAll(nameOf(p, S.player), 'Someone');
  return copy;
}
export const teamLog = (S: State, log: GameEvent[]) => log.filter((e) => e.seen).map((e) => teamEvent(S, e));

export function teamView(rules: Rules, S: State, log: GameEvent[] = []): TeamView {
  const known: Record<string, Known> = {};
  for (const p of [...S.suspects, ...S.civs]) {
    const k = S.known[p.id];
    if (k)
      known[p.id] = {
        ...k,
        now: rules.squadSees(S, p),
        ...(isSuspect(p) ? { weapon: p.weapon } : {}),
        ...(p.name ? { name: p.name } : {}),
      };
  }
  return {
    map: S.map,
    setup: S.setup,
    turn: S.turn,
    rules: S.rules,
    over: S.over,
    player: S.player,
    officers: S.officers.map(teamOfficer),
    doors: S.doors.map(teamDoor),
    known,
    heard: S.heard.map((h) => ({ ...tile(h), told: !!h.told })),
    flying: S.flying,
    gas: S.gas || [],
    cams: S.cams || [],
    smoke: S.smoke || [],
    sticks: S.sticks || [],
    marks: S.marks,
    bangs: S.bangs,
    sweeps: S.sweeps,
    cmdN: S.cmdN,
    task: S.task,
    clock: S.clock || null,
    goals: (S.goals || []).map((g) => teamGoal(S, g)),
    clear: !!S.clear,
    ...(S.music ? { music: S.music } : {}),
    ...(S.steel ? { steel: S.steel } : {}),
    result: S.over
      ? {
          ...score(S),
          why: S.why,
          dead: S.civs.filter((c) => c.hp <= 0).length,
          down: S.officers.filter((o) => o.hp <= 0).length,
          killsOk: S.stats.killsOk,
          killsBad: S.stats.killsBad,
          deeds: S.officers.map((o) => deedsOf(S, o)),
          truth: log.filter((e) => e.text),
        }
      : null,
  };
}

/** Frames of a finished turn as the team saw them. S is the state after the turn. */
export function teamFrames(S: State, frames: Frame[]): TeamFrame[] {
  const named = (p: { name?: string }) => (p.name ? { name: p.name } : {}),
    more = Object.fromEntries([
      ...S.suspects.map((s) => [s.id, { weapon: s.weapon, ...named(s) }]),
      ...S.civs.map((c) => [c.id, named(c)]),
    ]);
  const people = (l: PersonFrame[]) =>
    l.flatMap((p): PersonFrame[] =>
      p.vis
        ? [{ ...p, ...more[p.id] }]
        : p.last
          ? [{ ...tile(p.last), id: p.id, n: p.n, fx: 0, fy: 1, look: p.last.look, vis: false, last: p.last }]
          : [],
    );
  return frames.map((f) => ({
    ev: f.ev.filter((e) => e.seen).map((e) => teamEvent(S, e)),
    vis: packTiles(f.vis),
    doors: f.doors,
    fly: f.fly,
    ...(f.gas ? { gas: f.gas } : {}),
    ...(f.cams ? { cams: f.cams } : {}),
    ...(f.smoke ? { smoke: f.smoke } : {}),
    heard: f.heard.map((h) => ({ ...tile(h), ...(h.told ? { told: 1 } : {}) })),
    officers: f.officers,
    suspects: people(f.suspects),
    civs: people(f.civs),
  }));
}

/** The world as the team believes it to be, in the shape the rules work on. Used for planning on the player's side:
    walking distances, which orders are possible, and the preview. People are where they were last seen, and stand still. */
export function believedState(view: TeamView): State {
  const v: TeamView = JSON.parse(JSON.stringify(view)),
    here = (kind: string) =>
      Object.entries(v.known)
        .filter(([id, k]) => id[0] === kind && !k.gone)
        .sort(([a], [b]) => +a.slice(1) - +b.slice(1)),
    body = (id: string, k: Known) => ({
      id,
      n: +id.slice(1),
      ...tile(k),
      fx: 0,
      fy: 1,
      max: 2,
      armour: 'none' as const,
      stun: 0,
      goal: null,
      unseen: 0,
    }),
    is = (k: Known, ...looks: string[]) => looks.includes(k.look),
    known: State['known'] = {};
  for (const [id, { now: _now, weapon: _weapon, name: _name, ...k }] of Object.entries(v.known)) known[id] = k;
  return {
    v: 2,
    seed: 0,
    map: v.map,
    setup: v.setup,
    turn: v.turn,
    rules: v.rules,
    rolls: {},
    over: v.over,
    flying: v.flying,
    gas: v.gas,
    ...(v.cams.length ? { cams: v.cams } : {}),
    smoke: v.smoke,
    sticks: v.sticks,
    heard: [],
    known,
    goals: v.goals,
    ...(v.music ? { music: v.music } : {}),
    ...(v.steel ? { steel: v.steel } : {}),
    player: v.player,
    marks: v.marks,
    bangs: v.bangs,
    sweeps: v.sweeps,
    quiet: 0,
    knocks: 0,
    cmdN: v.cmdN,
    task: v.task,
    stats: { shots: 0, bad: 0, arrests: 0, killsOk: 0, killsBad: 0, civBySquad: 0 },
    officers: v.officers,
    doors: v.doors,
    suspects: here('s').map(([id, k]): Suspect => ({
      ...body(id, k),
      ...(k.name ? { name: k.name } : {}),
      weapon: k.weapon || 'pistol',
      hp: is(k, 'down', 'checked') ? 0 : 2,
      checked: is(k, 'checked') ? 1 : 0,
      mode: is(k, 'cuffed') ? 'cuffed' : is(k, 'up', 'fake', 'stunned') ? 'up' : 'calm',
      morale: 50,
      flashed: 0,
      timer: 0,
      aim: 0,
      cd: 0,
      think: 0,
      home: '',
      from: null,
    })),
    civs: here('c').map(([id, k]): Civilian => ({
      ...body(id, k),
      ...(k.name ? { name: k.name } : {}),
      hp: is(k, 'down') ? 0 : 2,
      mode: is(k, 'secured') ? 'secured' : is(k, 'leaving') ? 'leaving' : 'scared',
      comply: 1,
      ...(is(k, 'wounded') ? { wounded: 1 } : {}),
      calls: 0,
      nerve: 0,
    })),
  };
}
/** What the squad's plan does if nothing goes wrong, built only from what the player knows. */
export const previewTurn = (rules: Rules, view: TeamView, orders: Orders) =>
  rules.resolveTurn(believedState(view), orders, true);

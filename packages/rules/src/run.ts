/* One Last Job, the endless run: a chain of missions with one team, apart from the career. This file says how a run goes
   on from one mission to the next. The host keeps it and saves it. */
import { gearOf } from './gear.ts';
import { CREW } from './roster.ts';
import type { RunBest, RunInfo, RunOfficer } from './protocol.ts';
import { score } from './score.ts';
import type { Loadout, MapData, Setup, State } from './types.ts';
import { inOrder } from './campaign.ts';

export interface Run {
  v: 1;
  /** The screen draws the officers' names and looks from this. It says nothing about any mission. */
  face: number;
  /** Missions completed, and their scores added up. */
  cleared: number;
  score: number;
  /** Who is left, in the places they take on a mission: the first is yours. */
  officers: RunOfficer[];
  /** The officers who went down, by their numbers. */
  fallen: number[];
  /** The mission that is next, or under way. Drawn once, so that leaving a screen never draws another. */
  next: { map: string; seed: number; start: number };
  /** The mission under way, written as a save is. Null between missions. */
  mission: string | null;
  over: { why: string; map: string } | null;
  last: RunInfo['last'];
}

/** A run takes the maps from the smallest to the largest, by how many suspects hold them. */
export function runOrder(maps: MapData[]): string[] {
  const missions = maps.filter((m) => !m.DRILL),
    size = (id: string) => {
      const { count, armoured = 15 } = missions.find((m) => m.id === id)!.SPAWNS;
      return (count[0] + count[1]) * 1000 + armoured;
    };
  // Campaign order first, which decides between maps of one size
  return inOrder(missions.map((m) => m.id)).sort((a, b) => size(a) - size(b));
}
/** Which map comes after this many missions, and how much harder than usual it is. Every map is played once as it is.
    From then on each mission has one suspect more and more of them in armour, as far as a map has room. */
export function runStep(maps: MapData[], cleared: number): { map: string; hard: number } {
  const order = runOrder(maps);
  return { map: order[cleared % order.length], hard: Math.max(0, cleared - order.length + 1) };
}

/** Equipment in a run is what everyone has from the start of a career. */
export const runGear = (officers: { gear?: unknown }[]): Loadout[] =>
  gearOf({ gear: officers.map((o) => o.gear) }, []).slice(0, officers.length);

export function newRun(maps: MapData[], face: number, seed: number): Run {
  const gear = runGear(Array.from({ length: CREW }, () => ({})));
  return {
    v: 1,
    face,
    cleared: 0,
    score: 0,
    officers: gear.map((g, n) => ({ n, gear: g })),
    fallen: [],
    next: { map: runStep(maps, 0).map, seed, start: 0 },
    mission: null,
    over: null,
    last: null,
  };
}
/** New places or equipment for the officers, between missions. Anything but the same officers is refused. */
export function refit(run: Run, officers: unknown): Run {
  const list = Array.isArray(officers) ? (officers as Partial<RunOfficer>[]) : [],
    numbers = list.map((o) => o?.n);
  if (list.length !== run.officers.length || !run.officers.every((o) => numbers.includes(o.n))) return run;
  const gear = runGear(list);
  return { ...run, officers: list.map((o, i) => ({ n: o.n!, gear: gear[i] })) };
}
export const runSetup = (run: Run, maps: MapData[]): Setup => {
  const { hard } = runStep(maps, run.cleared);
  return {
    start: run.next.start,
    gear: run.officers.map((o) => o.gear),
    run: { face: run.face, who: run.officers.map((o) => o.n) },
    ...(hard ? { hard } : {}),
  };
};
/** Takes the run on from a mission that has ended. Whoever went down is gone, with their equipment. */
export function endMission(run: Run, S: State, maps: MapData[], seed: number): Run {
  const who = S.setup.run!.who,
    down = who.filter((_, i) => S.officers[i].hp <= 0),
    result = score(S),
    won = S.over === 'won',
    last = { map: S.map, won, score: result.total, grade: result.grade, down };
  if (!won) return { ...run, mission: null, last, over: { why: S.why || 'The mission failed', map: S.map } };
  const officers = run.officers.filter((o) => !down.includes(o.n)),
    cleared = run.cleared + 1;
  return {
    ...run,
    cleared,
    score: run.score + result.total,
    officers,
    fallen: [...run.fallen, ...down],
    next: { map: runStep(maps, cleared).map, seed, start: 0 },
    mission: null,
    last,
  };
}
export const quitRun = (run: Run): Run => ({
  ...run,
  over: { why: run.mission ? 'You left the mission' : 'You ended the run', map: run.next.map },
  mission: null,
});

// ---- The record of the best run
export const noRecord = (): RunBest => ({ missions: 0, score: 0 });
/** More missions is better, and with the same number, the higher total score. */
export const bestRun = (a: RunBest, b: RunBest): RunBest =>
  b.missions > a.missions || (b.missions === a.missions && b.score > a.score) ? b : a;
export function readRecord(raw: unknown): RunBest {
  const { missions, score } = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof RunBest, unknown>>,
    count = (v: unknown) => (Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : 0);
  return { missions: count(missions), score: count(score) };
}
/** Reads a stored run. Returns null when there is none or it cannot be read. */
export function readRun(text: string | null): Run | null {
  try {
    const run = JSON.parse(text || 'null') as Run | null;
    return run?.v === 1 && Array.isArray(run.officers) && run.officers.length && run.next ? run : null;
  } catch {
    return null;
  }
}

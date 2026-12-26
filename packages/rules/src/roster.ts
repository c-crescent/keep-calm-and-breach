/* The officers of a career: who goes on a mission, and what each of them has done. The rules only know them by their place
   in the roster. Names and looks belong to the screen. */
import type { Deeds, Officer, Service, ServiceRecord, State, TeamRecord } from './types.ts';

/** How many officers there are, and how many go on a mission. */
export const ROSTER = 8,
  CREW = 5;
export const usualCrew = (): number[] => Array.from({ length: CREW }, (_, i) => i);
/** Who goes, out of whatever arrives: five different officers, your own place first. Anything else is the first five. */
export function crewOf(raw: unknown): number[] {
  return Array.isArray(raw) &&
    raw.length === CREW &&
    new Set(raw).size === CREW &&
    raw.every((n) => Number.isInteger(n) && n >= 0 && n < ROSTER)
    ? raw.slice()
    : usualCrew();
}
/** Puts an officer in a place. Whoever held it goes where they came from: their place, or the reserve. */
export function swapIn(crew: number[], officer: number, place: number): number[] {
  const from = crew.indexOf(officer);
  return crew.map((n, i) => (i === place ? officer : i === from ? crew[place] : n));
}

// ---- Service records. They are only for show, and nothing in the rules reads them.
/** How many past attempts are remembered, so that loading a save and ending it twice counts once. */
const KEPT = 50;
const noDeeds = (): Deeds => ({ arrests: 0, downed: 0, wrongly: 0, rescued: 0 });
const blank = (): ServiceRecord => ({ missions: 0, tracked: 0, ...noDeeds(), wounded: 0 });
const blankTeam = (): TeamRecord => ({ missions: 0, tracked: 0, won: 0, ...noDeeds(), lost: 0 });
export const noService = (): Service => ({
  v: 1,
  officers: Array.from({ length: ROSTER }, blank),
  team: blankTeam(),
  counted: [],
});
const rescued = (S: State) => S.civs.filter((c) => c.mode === 'secured' && c.hp > 0);
/** What an officer has done on this mission so far. */
export const deedsOf = (S: State, o: Officer): Deeds => ({
  arrests: o.arrests || 0,
  downed: o.downed || 0,
  wrongly: o.wrongly || 0,
  rescued: rescued(S).filter((c) => c.by === o.id).length,
});
/** Both added up, number by number. */
const plus = <T extends object>(a: T, b: T) => each(a, b, (x, y) => x + y);
const most = <T extends object>(a: T, b: T) => each(a, b, Math.max);
function each<T extends object>(a: T, b: T, f: (x: number, y: number) => number): T {
  const other = b as Record<string, number>;
  return Object.fromEntries(Object.entries(a).map(([k, n]) => [k, f(n, other[k])])) as T;
}
/** Adds a mission that has ended, won or lost. The same attempt never counts twice. */
export function serve(service: Service, S: State, attempt: number): Service {
  if (!S.over || service.counted.includes(attempt)) return service;
  const crew = crewOf(S.setup.crew),
    { arrests, killsOk, killsBad } = S.stats;
  return {
    v: 1,
    officers: service.officers.map((r, n) => {
      const o = S.officers[crew.indexOf(n)];
      if (!o) return r;
      // A mission that began in an older version does not know who did what
      const known = o.downed !== undefined;
      return plus(r, {
        missions: 1,
        tracked: +known,
        ...(known ? deedsOf(S, o) : { ...noDeeds(), arrests: o.arrests || 0 }),
        wounded: +(o.hp < o.max),
      });
    }),
    team: plus(service.team, {
      missions: 1,
      tracked: 1,
      won: +(S.over === 'won'),
      arrests,
      downed: killsOk + killsBad,
      wrongly: killsBad,
      rescued: rescued(S).length,
      lost: S.civs.filter((c) => c.hp <= 0).length,
    }),
    counted: [...service.counted, attempt].slice(-KEPT),
  };
}
/** The higher number of both, so that loading the same file twice changes nothing. */
export const mergeService = (a: Service, b: Service): Service => ({
  v: 1,
  officers: a.officers.map((r, n) => most(r, b.officers[n])),
  team: most(a.team, b.team),
  counted: [...new Set([...a.counted, ...b.counted])].slice(-KEPT),
});
/** Reads service records that may come from anywhere, and keeps what makes sense. */
export function readService(raw: unknown): Service {
  const {
      officers: list,
      team,
      counted,
    } = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Service, unknown>>,
    count = (v: unknown) => (Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : 0),
    /** The numbers that belong in a record, out of whatever stands there. */
    read = <T extends object>(empty: T, from: unknown): T =>
      Object.fromEntries(
        Object.keys(empty).map((k) => [k, count((from as Record<string, unknown> | null | undefined)?.[k])]),
      ) as T,
    officers = noService().officers.map((r, n) => read(r, Array.isArray(list) ? list[n] : null)),
    sum = (k: 'missions' | 'arrests') => officers.reduce((a, r) => a + r[k], 0);
  return {
    v: 1,
    officers,
    // Version 0.6 only kept the officers' records, and five of them went on every mission
    team: team
      ? read(blankTeam(), team)
      : { ...blankTeam(), missions: Math.floor(sum('missions') / CREW), arrests: sum('arrests') },
    counted: (Array.isArray(counted) ? counted : []).filter((n) => Number.isSafeInteger(n)).slice(-KEPT),
  };
}

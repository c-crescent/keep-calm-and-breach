/* The officers of a career: who goes on a mission, and what each of them has done. The rules only know them by their place
   in the roster. Names and looks belong to the screen. */
import type { ServiceRecord, Service, State } from './types.ts';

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
const blank = (): ServiceRecord => ({ missions: 0, arrests: 0, wounded: 0 });
export const noService = (): Service => ({ v: 1, officers: Array.from({ length: ROSTER }, blank), counted: [] });
/** Adds a mission that has ended, won or lost. The same attempt never counts twice. */
export function serve(service: Service, S: State, attempt: number): Service {
  if (!S.over || service.counted.includes(attempt)) return service;
  const crew = crewOf(S.setup.crew);
  return {
    v: 1,
    officers: service.officers.map((r, n) => {
      const o = S.officers[crew.indexOf(n)];
      return o
        ? {
            missions: r.missions + 1,
            arrests: r.arrests + (o.arrests || 0),
            wounded: r.wounded + +(o.hp < o.max),
          }
        : r;
    }),
    counted: [...service.counted, attempt].slice(-KEPT),
  };
}
/** The higher number of both, so that loading the same file twice changes nothing. */
export const mergeService = (a: Service, b: Service): Service => ({
  v: 1,
  officers: a.officers.map((r, n) => ({
    missions: Math.max(r.missions, b.officers[n].missions),
    arrests: Math.max(r.arrests, b.officers[n].arrests),
    wounded: Math.max(r.wounded, b.officers[n].wounded),
  })),
  counted: [...new Set([...a.counted, ...b.counted])].slice(-KEPT),
});
/** Reads service records that may come from anywhere, and keeps what makes sense. */
export function readService(raw: unknown): Service {
  const { officers, counted } = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Service, unknown>>,
    list = Array.isArray(officers) ? officers : [],
    count = (v: unknown) => (Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : 0);
  return {
    v: 1,
    officers: noService().officers.map((_, n) => {
      const r = (list[n] || {}) as Partial<ServiceRecord>;
      return { missions: count(r.missions), arrests: count(r.arrests), wounded: count(r.wounded) };
    }),
    counted: (Array.isArray(counted) ? counted : []).filter((n) => Number.isSafeInteger(n)).slice(-KEPT),
  };
}

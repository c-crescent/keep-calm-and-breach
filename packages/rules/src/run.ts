/* One Last Job, the endless run: a chain of missions with one team, apart from the career. This file says how a run goes
   on from one mission to the next. The host keeps it and saves it. */
import { inOrder } from './campaign.ts';
import { drawChanges } from './changes.ts';
import { DEFAULT_KITS, fitLoadout, loadoutOf, NEW_GEAR } from './gear.ts';
import type { Ease, Reward, RunBest, RunInfo, RunOfficer, Stock } from './protocol.ts';
import { hash } from './random.ts';
import { CREW } from './roster.ts';
import { score } from './score.ts';
import type { Loadout, MapData, NewGear, Setup, State, WeaponId } from './types.ts';

/** How many officers a team can have. Only CREW of them go on a mission. */
export const TEAM = 10;

export interface Run {
  v: 1;
  /** The screen draws the officers' names and looks from this. It says nothing about any mission. */
  face: number;
  /** Missions completed, and their scores added up. */
  cleared: number;
  score: number;
  /** Who is left. */
  officers: RunOfficer[];
  /** Who goes on the next mission, by number, in the places they take: the first is yours. */
  crew: number[];
  /** The officers who went down, by their numbers. */
  fallen: number[];
  /** The equipment the team has found, piece by piece. Basic equipment is not counted: there is enough for all. */
  stock: Stock;
  /** The maps completed since every map last had its turn. */
  played: string[];
  /** The mission that is next, or under way. Its seed is drawn once, so that leaving a screen never draws another. */
  next: { map: string; seed: number; start: number };
  /** What there is to choose from after a mission. Null once chosen. */
  rewards: Reward[] | null;
  /** The reward that makes the next mission easier, when that was the choice. */
  ease: Ease | null;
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
/** The two maps to choose the next mission from: the smallest that have not had their turn. */
export function runOffer(maps: MapData[], played: string[]): string[] {
  const order = runOrder(maps),
    left = order.filter((id) => !played.includes(id));
  return [...left, ...order.filter((id) => !left.includes(id))].slice(0, 2);
}
/** How much harder than usual a mission is after this many. For as many missions as there are maps, not at all. From then
    on each has one suspect more and more of them in armour, as far as a map has room. */
export const runHard = (maps: MapData[], cleared: number) => Math.max(0, cleared - runOrder(maps).length + 1);

const found = (id: string): id is NewGear => (NEW_GEAR as string[]).includes(id);
/** The pieces of found equipment that a loadout takes up. */
export const piecesOf = ({ weapon, ammo, items }: Loadout): NewGear[] =>
  ([weapon, ...(ammo ? ['ammo'] : []), ...items] as string[]).filter(found);
/** Fits loadouts to what the team has found: basic equipment for anyone, and a found piece for one officer each.
    first: whose choice counts first when there is not enough. */
export function fitRunGear(wanted: unknown[], stock: Stock, first = 0): Loadout[] {
  const left: Stock = { ...stock },
    take = (id: string) => {
      if (!found(id)) return true;
      if (!left[id]) return false;
      left[id]--;
      return true;
    },
    out: Loadout[] = [],
    turn = wanted.map((_, i) => i).sort((a, b) => Number(b === first) - Number(a === first) || a - b);
  for (const i of turn) {
    const usual = loadoutOf(DEFAULT_KITS[i % DEFAULT_KITS.length]),
      have = NEW_GEAR.filter((id) => left[id]),
      fit = fitLoadout(wanted[i], usual, have),
      items = fit.items.filter(take),
      weapon: WeaponId = take(fit.weapon) ? fit.weapon : usual.weapon;
    out[i] = fitLoadout(
      { ...fit, weapon, items, ammo: fit.ammo && take('ammo') ? fit.ammo : undefined },
      usual,
      NEW_GEAR,
    );
  }
  return out;
}
/** Hands the found equipment to those who go. Whoever stays back keeps only basic equipment. */
function settle(run: Run): Run {
  const going = fitRunGear(
    run.crew.map((n) => run.officers.find((o) => o.n === n)!.gear),
    run.stock,
  );
  return {
    ...run,
    officers: run.officers.map((o) => {
      const place = run.crew.indexOf(o.n);
      return { ...o, gear: place < 0 ? fitRunGear([o.gear], {})[0] : going[place] };
    }),
  };
}
const recruit = (n: number): RunOfficer => ({ n, gear: loadoutOf(DEFAULT_KITS[n % DEFAULT_KITS.length]) });

export function newRun(maps: MapData[], face: number, seed: number): Run {
  const officers = Array.from({ length: CREW }, (_, n) => recruit(n));
  return {
    v: 1,
    face,
    cleared: 0,
    score: 0,
    officers,
    crew: officers.map((o) => o.n),
    fallen: [],
    stock: {},
    played: [],
    next: { map: runOffer(maps, [])[0], seed, start: 0 },
    rewards: null,
    ease: null,
    mission: null,
    over: null,
    last: null,
  };
}

// ---- Between missions. Whatever does not fit how the run stands changes nothing.
/** New equipment for the officers. */
export function refit(run: Run, officers: unknown): Run {
  const list = Array.isArray(officers) ? (officers as (Partial<RunOfficer> | null)[]) : [];
  return settle({
    ...run,
    officers: run.officers.map((o) => ({ ...o, gear: list.find((q) => q?.n === o.n)?.gear ?? o.gear })),
  });
}
/** Who goes, and in which places: at least one and at most five of the team. */
export function sendCrew(run: Run, crew: unknown): Run {
  const list = Array.isArray(crew) ? (crew as number[]) : [];
  if (!list.length || list.length > CREW || new Set(list).size !== list.length) return run;
  if (!list.every((n) => run.officers.some((o) => o.n === n))) return run;
  return settle({ ...run, crew: list.slice() });
}
/** The stock with some of a piece gone. */
function without(stock: Stock, id: NewGear, many = 1): Stock {
  const { [id]: had = 0, ...rest } = stock;
  return had > many ? { ...rest, [id]: had - many } : rest;
}
/** Uses up a first aid kit on a wounded officer. */
export function giveAid(run: Run, n: unknown): Run {
  if (!run.stock.firstaid || !run.officers.some((o) => o.n === n && o.wounded)) return run;
  return settle({
    ...run,
    stock: without(run.stock, 'firstaid'),
    officers: run.officers.map(({ wounded, ...o }) => (o.n === n || !wounded ? o : { ...o, wounded })),
  });
}
export const chooseMap = (run: Run, maps: MapData[], map: string): Run =>
  runOffer(maps, run.played).includes(map) ? { ...run, next: { ...run.next, map } } : run;
export function takeReward(run: Run, pick: number): Run {
  const reward = run.rewards?.[pick];
  if (!reward) return run;
  const next: Run = { ...run, rewards: null },
    stock = { ...run.stock },
    add = (id: NewGear) => (stock[id] = (stock[id] || 0) + 1);
  if (reward.kind === 'ease') return { ...next, ease: reward.ease };
  if (reward.kind === 'gear') {
    reward.pieces.forEach(add);
    return settle({ ...next, stock });
  }
  const officer = recruit(reward.n),
    { piece } = reward;
  if (piece) {
    add(piece);
    // They arrive carrying it
    const { gear } = officer;
    if (piece === 'ammo') gear.ammo = 'pierce';
    else if (piece === 'beanbag' || piece === 'pepperball' || piece === 'breachgun' || piece === 'quietsmg')
      gear.weapon = piece;
    else gear.items = [piece, ...gear.items.slice(0, 2)];
  }
  return settle({
    ...next,
    stock,
    officers: [...run.officers, officer],
    crew: run.crew.length < CREW ? [...run.crew, officer.n] : run.crew,
  });
}

/** What can be had after a mission: one of each kind, as far as there is any of it left to give. A good grade gives
    better ones. */
function drawRewards(run: Run, seed: number, good: boolean): Reward[] {
  const shuffled = <T extends string>(list: readonly T[], what: string) =>
      list.slice().sort((a, b) => hash(seed, what, a) - hash(seed, what, b)),
    missing = shuffled(
      NEW_GEAR.filter((id) => !run.stock[id]),
      'gear',
    ),
    rewards: Reward[] = [];
  if (run.officers.length < TEAM)
    rewards.push({
      kind: 'recruit',
      n: Math.max(-1, ...run.officers.map((o) => o.n), ...run.fallen) + 1,
      ...(good ? { piece: missing.at(-1) ?? shuffled(NEW_GEAR, 'piece')[0] } : {}),
    });
  if (missing.length) rewards.push({ kind: 'gear', pieces: missing.slice(0, good ? 4 : 3) });
  rewards.push({
    kind: 'ease',
    ease: { what: shuffled(['suspects', 'armour', 'traps'] as const, 'ease')[0], strong: good },
  });
  return rewards;
}

export const runSetup = (run: Run, maps: MapData[]): Setup => {
  const hard = runHard(maps, run.cleared),
    going = run.crew.map((n) => run.officers.find((o) => o.n === n)!),
    wounded = going.filter((o) => o.wounded).map((o) => o.n),
    changed = drawChanges(
      maps.find((m) => m.id === run.next.map)!,
      run.next.seed,
    );
  return {
    start: run.next.start,
    gear: going.map((o) => o.gear),
    run: { face: run.face, who: run.crew.slice(), ...(wounded.length ? { wounded } : {}) },
    ...(hard ? { hard } : {}),
    ...(run.ease ? { ease: run.ease } : {}),
    ...(changed ? { changed } : {}),
  };
};
/** Takes the run on from a mission that has ended. Whoever went down is gone, with the equipment they carried. A wound
    stays until its officer sits out a mission, or a first aid kit is used on it. */
export function endMission(run: Run, S: State, maps: MapData[], seed: number): Run {
  const who = S.setup.run!.who,
    down = who.filter((_, i) => S.officers[i].hp <= 0),
    result = score(S),
    won = S.over === 'won',
    last = { map: S.map, won, score: result.total, grade: result.grade, down };
  if (!won) return { ...run, mission: null, last, over: { why: S.why || 'The mission failed', map: S.map } };

  let stock = run.stock;
  who.forEach((_, i) => {
    const gear = S.setup.gear[i];
    if (S.officers[i].hp <= 0) for (const id of piecesOf(gear)) stock = without(stock, id);
    // A first aid kit that was used is used up
    else
      stock = without(
        stock,
        'firstaid',
        Math.max(0, gear.items.filter((id) => id === 'firstaid').length - S.officers[i].firstaid),
      );
  });

  const officers = run.officers
      .filter((o) => !down.includes(o.n))
      .map(({ wounded: _, ...o }): RunOfficer => {
        const officer = S.officers[who.indexOf(o.n)];
        return officer && officer.hp < officer.max ? { ...o, wounded: true } : o;
      }),
    crew = who.filter((n) => !down.includes(n)),
    cleared = run.cleared + 1;
  // Places that came free go to whoever stayed back, and is rested now
  for (const o of officers) if (crew.length < CREW && !who.includes(o.n)) crew.push(o.n);
  const played = run.played.includes(S.map) ? [S.map] : [...run.played, S.map],
    round = played.length >= runOrder(maps).length ? [] : played;
  const next = settle({
    ...run,
    cleared,
    score: run.score + result.total,
    officers,
    crew,
    fallen: [...run.fallen, ...down],
    stock,
    played: round,
    next: { map: runOffer(maps, round)[0], seed, start: 0 },
    ease: null,
    mission: null,
    last,
  });
  // A team with nobody left has nothing to choose
  if (!next.officers.length) return { ...next, over: { why: 'Nobody came back', map: S.map } };
  return { ...next, rewards: drawRewards(next, seed, result.grade === 'A' || result.grade === 'B') };
}
export const quitRun = (run: Run): Run => ({
  ...run,
  over: { why: 'You abandoned the run', map: run.next.map },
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
    if (run?.v !== 1 || !Array.isArray(run.officers) || !run.next) return null;
    // A run begun before there were rewards has none of what came with them
    const crew = run.officers.slice(0, CREW).map((o) => o.n);
    return { ...{ crew, stock: {}, played: [], rewards: null, ease: null }, ...run };
  } catch {
    return null;
  }
}

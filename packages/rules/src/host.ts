/* Holds a mission and referees it: takes orders in, plays the turn, and answers only with what the team can see.
   Runs wherever the truth should live: in the page for one player, in the host's browser, or on a server.
   The screen must never import this file. Only the code that starts a host may. */
import { CAMPAIGN, inOrder, merge, noProgress, openMaps, readProgress, unlocked } from './campaign.ts';
import { changedMap, drawChanges, openWay } from './changes.ts';
import { checkOrders, checkSetup } from './orders.ts';
import type { Desk, RunBest, RunInfo, SaveInfo, Slot, Standing, ToHost, ToPlayer } from './protocol.ts';
import {
  bestRun,
  chooseMap,
  endMission,
  giveAid,
  newRun,
  noRecord,
  quitRun,
  readRecord,
  readRun,
  refit,
  runHard,
  runOffer,
  runSetup,
  sendCrew,
  takeReward,
  type Run,
} from './run.ts';
import { mergeService, noService, readService, serve } from './roster.ts';
import { createRules, type Rules } from './rules.ts';
import { readSave, writeSave, type Mission } from './saves.ts';
import { score } from './score.ts';
import type { Changes, MapData, Completed, Service, State, TurnResult } from './types.ts';
import { teamFrames, teamLog, teamView, type TurnReport } from './view.ts';

export interface Storage {
  read(slot: Kept): string | null;
  /** Returns false when nothing could be written. */
  write(slot: Kept, text: string): boolean;
}
/** Everything the host keeps: the saved missions, the career, and the run of One Last Job with its record. */
type Kept = Slot | 'progress' | 'service' | 'run' | 'record';
export interface HostOptions {
  maps: MapData[];
  storage: Storage;
  /** Where the people start is drawn from this number, so it stays with the host. */
  newSeed?: () => number;
  /** Opens every mission and all equipment, and records nothing. For trying things out. */
  everything?: boolean;
}
const SLOTS: Slot[] = ['auto', 'slot'];

export function createHost({
  maps,
  storage,
  newSeed = () => Math.floor(Math.random() * 1e9),
  everything = false,
}: HostOptions) {
  const built = new Map<string, Rules>();
  let mission: Mission | null = null;
  // Kept here too, for a browser that refuses to store anything
  let remembered = noProgress(),
    served = noService(),
    going: Run | null = null,
    longest = noRecord();

  const wonIn = (S: State): Completed =>
    S.over === 'won' ? { v: 1, done: { [S.map]: { score: score(S).total, turns: S.turn - 1 } } } : noProgress();
  function progress(): Completed {
    let stored: Completed | null = null;
    try {
      stored = readProgress(JSON.parse(storage.read('progress') || 'null'));
    } catch {
      // Not a record. Start from what the saves show
    }
    // Before 0.4 only the saves could tell that a mission had been completed
    stored ??= SLOTS.map((slot) => readSave(storage.read(slot)))
      .map((save) => (save ? wonIn(save.state) : noProgress()))
      .reduce(merge);
    return merge(stored, remembered);
  }
  function record(more: Completed): Completed {
    if (everything) return progress();
    remembered = merge(progress(), more);
    storage.write('progress', JSON.stringify(remembered));
    return remembered;
  }
  function service(): Service {
    try {
      return mergeService(readService(JSON.parse(storage.read('service') || 'null')), served);
    } catch {
      return served;
    }
  }
  /** Writes a mission that has ended into the service records of those who went. */
  function enlist(m: Mission) {
    // A save from before 0.6 does not say which attempt it is, but its seed nearly does
    keep(serve(service(), m.state, m.attempt ?? m.state.seed));
  }
  function keep(next: Service) {
    if (everything) return;
    served = next;
    storage.write('service', JSON.stringify(next));
  }
  // ---- The run of One Last Job. It never touches the career: no progress, no unlocks, no service records
  const theRun = () => readRun(storage.read('run')) ?? going;
  function keepRun(run: Run) {
    going = run;
    return storage.write('run', JSON.stringify(run));
  }
  function longestRun(): RunBest {
    try {
      return bestRun(readRecord(JSON.parse(storage.read('record') || 'null')), longest);
    } catch {
      return longest;
    }
  }
  function keepRecord(more: RunBest) {
    longest = bestRun(longestRun(), more);
    storage.write('record', JSON.stringify(longest));
  }
  function runInfo(run: Run | null): RunInfo | null {
    if (!run) return null;
    const save = readSave(run.mission);
    return {
      face: run.face,
      cleared: run.cleared,
      score: run.score,
      officers: run.officers,
      crew: run.crew,
      stock: run.stock,
      rewards: run.rewards,
      ease: run.ease,
      offer: runOffer(maps, run.played),
      fallen: run.fallen,
      map: run.next.map,
      // A mission under way keeps what it was begun with
      changed: save ? save.state.setup.changed : drawChanges(dataFor(run.next.map), run.next.seed),
      hard: save ? (save.state.setup.hard ?? 0) : runHard(maps, run.cleared),
      start: run.next.start,
      turn: save ? save.state.turn : null,
      over: run.over,
      last: run.last,
    };
  }
  const runAnswer = (): ToPlayer => ({ type: 'run', run: runInfo(theRun()), record: longestRun() });
  /** A change to the run, which can only be made between its missions. */
  function between(change: (run: Run) => Run): ToPlayer {
    const run = theRun();
    if (run && !run.over && !run.mission) keepRun(change(run));
    return runAnswer();
  }
  /** The run that the mission in hand belongs to, if it is still the one under way. */
  function runOf(m: Mission): Run | null {
    const run = theRun();
    return run && !run.over && run.face === m.state.setup.run?.face ? run : null;
  }
  /** Keeps a mission of the run: as it stands, or what came of it once it is over. */
  function keepRunMission(m: Mission, desk: Desk): boolean {
    const run = runOf(m);
    if (!run) return false;
    if (!m.state.over) return keepRun({ ...run, mission: writeSave(m, desk) });
    const next = endMission(run, m.state, maps, newSeed());
    keepRecord({ missions: next.cleared, score: next.score });
    return keepRun(next);
  }

  function standing(p: Completed): Standing {
    const all = maps.filter((m) => !m.DRILL).map((m) => m.id);
    return {
      progress: p,
      open: everything ? inOrder(all) : openMaps(p, all),
      unlocked: everything ? CAMPAIGN.flatMap((c) => c.gives) : unlocked(p),
      service: service(),
      record: longestRun(),
    };
  }

  /** changed: what a run has altered about the map. */
  function rulesFor(map: string, changed?: Changes): Rules {
    const key = changed ? map + JSON.stringify(changed) : map;
    let rules = built.get(key);
    if (!rules) {
      built.set(key, (rules = createRules(changedMap(dataFor(map), changed))));
    }
    return rules;
  }
  const dataFor = (map: string) => {
    const data = maps.find((m) => m.id === map);
    if (!data) throw new Error('There is no map called ' + map);
    return data;
  };
  const rulesOf = (S: State) => rulesFor(S.map, S.setup.changed);
  const open = (): Mission => {
    if (!mission) throw new Error('No mission is under way');
    return mission;
  };
  /** An exercise leaves no trace: a mission saved before it is still there after it. */
  const drill = () => !!dataFor(open().state.map).DRILL;
  function show(desk: Desk = null): ToPlayer {
    const m = open();
    return {
      type: 'mission',
      view: teamView(rulesOf(m.state), m.state, m.log),
      log: teamLog(m.state, m.log),
      canReplay: !!m.last,
      desk,
    };
  }
  function begin(state: State): ToPlayer {
    mission = { state, log: [], last: null, attempt: Math.floor(Math.random() * 1e9) };
    return show();
  }
  function report(turn: number, r: TurnResult, log = open().log): TurnReport {
    return {
      turn,
      frames: teamFrames(r.state, r.frames),
      log: teamLog(r.state, r.log),
      view: teamView(rulesOf(r.state), r.state, log),
    };
  }

  function answer(msg: ToHost): ToPlayer {
    switch (msg.type) {
      case 'new':
        if (!dataFor(msg.map).DRILL && !standing(progress()).open.includes(msg.map))
          throw new Error('That mission is not open yet');
        return begin(
          rulesFor(msg.map).newMission(
            dataFor(msg.map).DRILL ? 1 : newSeed(),
            checkSetup(dataFor(msg.map), msg.setup, standing(progress()).unlocked),
          ),
        );
      case 'again': {
        const { state } = open();
        if (state.setup.run) throw new Error('A run does not play a mission twice');
        return begin(rulesOf(state).newMission(state.seed, state.setup));
      }
      case 'orders': {
        const m = open(),
          { state } = m,
          rules = rulesOf(state);
        if (state.over) throw new Error('The mission is over');
        if (msg.turn !== state.turn)
          throw new Error('Those orders are for turn ' + msg.turn + ', but it is turn ' + state.turn);
        const orders = checkOrders(rules, state, msg.orders),
          r = rules.resolveTurn(state, orders);
        mission = { ...m, state: r.state, log: m.log.concat(r.log), last: { state, orders } };
        if (drill()) return { type: 'turn', report: report(state.turn, r) };
        if (state.setup.run) {
          keepRunMission(mission, msg.desk);
          return { type: 'turn', report: report(state.turn, r) };
        }
        const before = standing(progress());
        // Saved at once, so closing the page cannot change the result
        storage.write('auto', writeSave(mission, msg.desk));
        if (r.state.over) enlist(mission);
        if (r.state.over !== 'won') return { type: 'turn', report: report(state.turn, r) };
        return {
          type: 'turn',
          report: report(state.turn, r),
          won: { before, after: standing(record(wonIn(r.state))) },
        };
      }
      case 'finish': {
        const m = open();
        if (m.state.over || !m.state.clear) throw new Error('The mission is not done yet');
        const before = standing(progress());
        mission = { ...m, state: { ...m.state, over: 'won' } };
        if (m.state.setup.run) {
          keepRunMission(mission, msg.desk);
          return {
            type: 'finished',
            view: teamView(rulesOf(m.state), mission.state, m.log),
            won: { before, after: before },
          };
        }
        storage.write('auto', writeSave(mission, msg.desk));
        enlist(mission);
        return {
          type: 'finished',
          view: teamView(rulesOf(m.state), mission.state, m.log),
          won: { before, after: standing(record(wonIn(mission.state))) },
        };
      }
      case 'replay': {
        const { last } = open();
        if (!last) throw new Error('There is no turn to replay');
        return {
          type: 'turn',
          report: report(last.state.turn, rulesOf(last.state).resolveTurn(last.state, last.orders)),
        };
      }
      case 'save': {
        const m = open();
        // A run has one save of its own, written every turn. There is no other to go back to
        if (m.state.setup.run)
          return { type: 'saved', ok: msg.slot === 'auto' && !m.state.over && keepRunMission(m, msg.desk) };
        return { type: 'saved', ok: !drill() && storage.write(msg.slot, writeSave(m, msg.desk)) };
      }
      case 'load': {
        const save = readSave(storage.read(msg.slot));
        if (!save) throw new Error('That save cannot be read');
        rulesOf(save.state);
        mission = { state: save.state, log: save.log, last: save.last, attempt: save.attempt };
        return show(save.desk);
      }
      case 'progress':
        return { type: 'progress', ...standing(record(noProgress())) };
      case 'import': {
        const more = readProgress(msg.progress);
        if (!more) throw new Error('That file holds no progress');
        if (msg.service) keep(mergeService(service(), readService(msg.service)));
        if (msg.record) keepRecord(readRecord(msg.record));
        return { type: 'progress', ...standing(record(more)) };
      }
      case 'run':
        return runAnswer();
      case 'run-new':
        mission = null;
        keepRun(newRun(maps, newSeed(), newSeed()));
        return runAnswer();
      case 'run-kit':
        return between((run) => refit(run, msg.officers));
      case 'run-squad':
        return between((run) => sendCrew(run, msg.crew));
      case 'run-aid':
        return between((run) => giveAid(run, msg.officer));
      case 'run-reward':
        return between((run) => takeReward(run, msg.pick));
      case 'run-map':
        return between((run) => chooseMap(run, maps, msg.map));
      case 'run-go': {
        const run = theRun();
        if (!run || run.over) throw new Error('There is no run under way');
        if (run.mission) throw new Error('A mission of the run is already under way');
        if (run.rewards) throw new Error('Choose your reward first');
        const { map, seed } = run.next,
          start = openWay(changedMap(dataFor(map), drawChanges(dataFor(map), seed)), msg.start),
          setup = runSetup({ ...run, next: { ...run.next, start } }, maps);
        const view = begin(rulesFor(map, setup.changed).newMission(seed, setup));
        // Kept before the first turn, so that closing the page cannot draw the mission again
        keepRun({ ...run, next: { ...run.next, start }, mission: writeSave(open(), null) });
        return view;
      }
      case 'run-load': {
        const run = theRun(),
          save = readSave(run?.mission ?? null);
        if (!save) throw new Error('No mission of the run is under way');
        rulesOf(save.state);
        mission = { state: save.state, log: save.log, last: save.last, attempt: save.attempt };
        return show(save.desk);
      }
      case 'run-quit': {
        const run = theRun();
        if (run && !run.over) {
          keepRun(quitRun(run));
          if (mission?.state.setup.run) mission = null;
        }
        return runAnswer();
      }
      case 'saves':
        return {
          type: 'saves',
          saves: SLOTS.flatMap((slot): SaveInfo[] => {
            const save = readSave(storage.read(slot));
            return save ? [{ slot, map: save.state.map, turn: save.state.turn, over: !!save.state.over }] : [];
          }),
        };
    }
  }
  return {
    handle(msg: ToHost): ToPlayer {
      try {
        return answer(msg);
      } catch (e) {
        return { type: 'error', message: e instanceof Error ? e.message : String(e) };
      }
    },
  };
}
export type Host = ReturnType<typeof createHost>;

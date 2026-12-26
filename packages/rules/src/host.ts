/* Holds a mission and referees it: takes orders in, plays the turn, and answers only with what the team can see.
   Runs wherever the truth should live: in the page for one player, in the host's browser, or on a server.
   The screen must never import this file. Only the code that starts a host may. */
import { CAMPAIGN, inOrder, merge, noProgress, openMaps, readProgress, unlocked } from './campaign.ts';
import { checkOrders, checkSetup } from './orders.ts';
import type { Desk, SaveInfo, Slot, Standing, ToHost, ToPlayer } from './protocol.ts';
import { mergeService, noService, readService, serve } from './roster.ts';
import { createRules, type Rules } from './rules.ts';
import { readSave, writeSave, type Mission } from './saves.ts';
import { score } from './score.ts';
import type { MapData, Completed, Service, State, TurnResult } from './types.ts';
import { teamFrames, teamLog, teamView, type TurnReport } from './view.ts';

export interface Storage {
  read(slot: Slot | 'progress' | 'service'): string | null;
  /** Returns false when nothing could be written. */
  write(slot: Slot | 'progress' | 'service', text: string): boolean;
}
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
    served = noService();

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
  function standing(p: Completed): Standing {
    const all = maps.filter((m) => !m.DRILL).map((m) => m.id);
    return {
      progress: p,
      open: everything ? inOrder(all) : openMaps(p, all),
      unlocked: everything ? CAMPAIGN.flatMap((c) => c.gives) : unlocked(p),
      service: service(),
    };
  }

  function rulesFor(map: string): Rules {
    let rules = built.get(map);
    if (!rules) {
      built.set(map, (rules = createRules(dataFor(map))));
    }
    return rules;
  }
  const dataFor = (map: string) => {
    const data = maps.find((m) => m.id === map);
    if (!data) throw new Error('There is no map called ' + map);
    return data;
  };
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
      view: teamView(rulesFor(m.state.map), m.state, m.log),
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
      view: teamView(rulesFor(r.state.map), r.state, log),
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
        return begin(rulesFor(state.map).newMission(state.seed, state.setup));
      }
      case 'orders': {
        const m = open(),
          { state } = m,
          rules = rulesFor(state.map);
        if (state.over) throw new Error('The mission is over');
        if (msg.turn !== state.turn)
          throw new Error('Those orders are for turn ' + msg.turn + ', but it is turn ' + state.turn);
        const orders = checkOrders(rules, state, msg.orders),
          r = rules.resolveTurn(state, orders);
        mission = { ...m, state: r.state, log: m.log.concat(r.log), last: { state, orders } };
        if (drill()) return { type: 'turn', report: report(state.turn, r) };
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
        storage.write('auto', writeSave(mission, msg.desk));
        enlist(mission);
        return {
          type: 'finished',
          view: teamView(rulesFor(m.state.map), mission.state, m.log),
          won: { before, after: standing(record(wonIn(mission.state))) },
        };
      }
      case 'replay': {
        const { last } = open();
        if (!last) throw new Error('There is no turn to replay');
        return {
          type: 'turn',
          report: report(last.state.turn, rulesFor(last.state.map).resolveTurn(last.state, last.orders)),
        };
      }
      case 'save':
        return { type: 'saved', ok: !drill() && storage.write(msg.slot, writeSave(open(), msg.desk)) };
      case 'load': {
        const save = readSave(storage.read(msg.slot));
        if (!save) throw new Error('That save cannot be read');
        rulesFor(save.state.map);
        mission = { state: save.state, log: save.log, last: save.last, attempt: save.attempt };
        return show(save.desk);
      }
      case 'progress':
        return { type: 'progress', ...standing(record(noProgress())) };
      case 'import': {
        const more = readProgress(msg.progress);
        if (!more) throw new Error('That file holds no progress');
        if (msg.service) keep(mergeService(service(), readService(msg.service)));
        return { type: 'progress', ...standing(record(more)) };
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

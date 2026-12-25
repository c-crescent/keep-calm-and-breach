/* Holds a mission and referees it: takes orders in, plays the turn, and answers only with what the team can see.
   Runs wherever the truth should live: in the page for one player, in the host's browser, or on a server.
   The screen must never import this file. Only the code that starts a host may. */
import { checkOrders, checkSetup } from './orders.ts';
import type { Desk, SaveInfo, Slot, ToHost, ToPlayer } from './protocol.ts';
import { createRules, type Rules } from './rules.ts';
import { readSave, writeSave, type Mission } from './saves.ts';
import type { MapData, State, TurnResult } from './types.ts';
import { teamFrames, teamLog, teamView, type TurnReport } from './view.ts';

export interface Storage {
  read(slot: Slot): string | null;
  /** Returns false when nothing could be written. */
  write(slot: Slot, text: string): boolean;
}
export interface HostOptions {
  maps: MapData[];
  storage: Storage;
  /** Where the people start is drawn from this number, so it stays with the host. */
  newSeed?: () => number;
}
const SLOTS: Slot[] = ['auto', 'slot'];

export function createHost({ maps, storage, newSeed = () => Math.floor(Math.random() * 1e9) }: HostOptions) {
  const built = new Map<string, Rules>();
  let mission: Mission | null = null;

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
    mission = { state, log: [], last: null };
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
        return begin(rulesFor(msg.map).newMission(newSeed(), checkSetup(dataFor(msg.map), msg.setup)));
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
        mission = { state: r.state, log: m.log.concat(r.log), last: { state, orders } };
        // Saved at once, so closing the page cannot change the result
        storage.write('auto', writeSave(mission, msg.desk));
        return { type: 'turn', report: report(state.turn, r) };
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
        return { type: 'saved', ok: storage.write(msg.slot, writeSave(open(), msg.desk)) };
      case 'load': {
        const save = readSave(storage.read(msg.slot));
        if (!save) throw new Error('That save cannot be read');
        rulesFor(save.state.map);
        mission = { state: save.state, log: save.log, last: save.last };
        return show(save.desk);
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

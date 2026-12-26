/* Saved missions. A save holds the whole truth, so only the host reads and writes it. */
import { countItems, gearOf } from './gear.ts';
import { RULES } from './numbers.ts';
import type { GameEvent, Orders, State } from './types.ts';
import type { Desk } from './protocol.ts';

export interface Mission {
  state: State;
  /** Everything that has happened, seen or not. */
  log: GameEvent[];
  /** The last turn's starting point and orders, for replays. */
  last: { state: State; orders: Orders } | null;
  /** Tells one attempt from another. Missing in saves from before 0.6. */
  attempt?: number;
}
export interface Save extends Mission {
  v: 3;
  desk: Desk;
}
export const writeSave = (m: Mission, desk: Desk) =>
  JSON.stringify({ v: 3, state: m.state, log: m.log, last: m.last, attempt: m.attempt, desk } satisfies Save);

/** Orders in version 0.1 kept each officer beside cmd and tog: { cmd, tog, o1, o2 ... } */
type OldOrders = { cmd?: Orders['cmd']; tog?: unknown } & Record<string, unknown>;
interface OldSave {
  S: State;
  orders: OldOrders;
  log: GameEvent[];
  prev: { S: State; orders: OldOrders } | null;
  notes?: unknown;
  scope?: unknown;
  seenRooms?: unknown;
  floor?: unknown;
}
function fromOldOrders({ cmd, tog, ...officers }: OldOrders) {
  return { orders: { cmd: cmd || {}, officers } as Orders, tog };
}
// A mission saved by an older version goes on with its own numbers, and gets the ones that have been added since
const upToDate = (S: State): State => ({
  ...S,
  map: S.map || 'house',
  rules: { ...RULES, ...S.rules },
  setup: { ...S.setup, start: S.setup?.start || 0, gear: gearOf(S.setup) },
  officers: S.officers.map((o) => ({ ...countItems([]), ...o })),
});
function fromOldSave(old: OldSave): Save {
  const { orders, tog } = fromOldOrders(old.orders);
  return {
    v: 3,
    state: upToDate(old.S),
    log: old.log,
    last: old.prev ? { state: upToDate(old.prev.S), orders: fromOldOrders(old.prev.orders).orders } : null,
    desk: { orders, tog, notes: old.notes, scope: old.scope, seenRooms: old.seenRooms, floor: old.floor },
  };
}

/** Reads a save from this version or from 0.1. Returns null when there is none or it cannot be read. */
export function readSave(text: string | null): Save | null {
  if (!text) return null;
  try {
    const save = JSON.parse(text);
    if (save?.v === 3 && save.state?.officers)
      return {
        ...save,
        state: upToDate(save.state),
        last: save.last && { ...save.last, state: upToDate(save.last.state) },
      };
    return save?.S?.officers && save.orders ? fromOldSave(save) : null;
  } catch {
    return null;
  }
}

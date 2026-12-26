import * as Sound from './sound.ts';
import type { Orders, ToHost } from '@kcb/rules';
import { M } from './rules.ts';
import { D } from './story.ts';
import { openMap } from './maps/index.ts';
import { ask } from './connection.ts';
import { debrief } from './debrief.ts';
import { $ } from './dom.ts';
import { fit, resetMap, reveal } from './map.ts';
import { freshOrders, oldSwitches } from './orders.ts';
import { showScreen } from './screens.ts';
import { refresh } from './refresh.ts';
import { clear, me, show, ui, type Note, type Scope, type Toggles } from './state.ts';

// What this screen adds to a save. orders are left out once a turn is under way
interface Desk {
  turn: number;
  orders: Orders | null;
  tog: Toggles;
  notes: Note[];
  scope: Scope;
  seenRooms: string[];
  floor: number;
}
export const desk = (draft: Orders | null = ui.orders): Desk => ({
  turn: ui.view.turn,
  orders: draft && { cmd: draft.cmd, officers: draft.officers },
  tog: ui.orders.tog,
  notes: ui.notes,
  scope: ui.scope,
  seenRooms: ui.seenRooms,
  floor: ui.floor,
});
export const save = () => ask({ type: 'save', slot: 'auto', desk: desk() });
/** Goes back into a saved mission: one of the career's, or the run's. */
export async function load(message: Extract<ToHost, { type: 'load' | 'run-load' }>) {
  ui.won = null;
  const r = await ask(message);
  const d = (r.desk || {}) as Partial<Desk>;
  openMap(r.view.map, r.view.setup.changed);
  clear();
  show(r.view);
  ui.log = r.log;
  ui.canReplay = r.canReplay;
  ui.notes = d.notes || [];
  ui.scope = d.scope || 'you';
  ui.seenRooms = d.seenRooms || [];
  ui.floor = d.floor || 0;
  ui.orders = { cmd: {}, officers: {}, tog: oldSwitches(d.tog) };
  if (d.orders && (d.turn === undefined || d.turn === ui.view.turn)) Object.assign(ui.orders, d.orders);
  else freshOrders();
  openGame();
}
export async function start(message: Extract<ToHost, { type: 'new' | 'again' | 'run-go' }>) {
  const r = await ask(message);
  ui.won = null;
  openMap(r.view.map, r.view.setup.changed);
  clear();
  show(r.view);
  ui.log = [];
  ui.canReplay = false;
  ui.scope = 'you';
  ui.floor = 0;
  ui.seenRooms = [];
  freshOrders();
  ui.notes = [
    {
      turn: 1,
      t: 0,
      text:
        D.opening +
        (M.DRILL
          ? ''
          : ' ' +
            (r.view.setup.ease?.what === 'suspects'
              ? 'Fewer armed than usual, '
              : r.view.setup.hard
                ? 'More armed than usual, '
                : D.intel.suspects + ' armed, ') +
            D.intel.hostages +
            ' hostages. Go when ready.'),
      from: 'Control',
      v: '',
    },
  ];
  openGame();
}
export function openGame() {
  showScreen('game');
  Sound.setMusic('mission');
  Sound.weather(D.weather);
  $('title').textContent = D.title;
  resetMap();
  ui.hot = [0, 0];
  fit();
  reveal(me(), true);
  refresh();
  if (ui.view.over) debrief();
}

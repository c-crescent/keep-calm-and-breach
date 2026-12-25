/* The panel at the top right of the map: objectives above, modifiers below. It folds to one line, which keeps every
   deadline in sight. */
import { M } from './rules.ts';
import { conditions, icon, objectives, type Item } from './conditions.ts';
import { $, esc, phone, store } from './dom.ts';
import { KEYS, label } from './keys.ts';
import { music, steel, ui } from './state.ts';

// A phone has little room, so there it starts folded
let folded: boolean = store.get('folded') ?? phone.matches,
  drawn = '';
const FOLD =
  '<svg class="fold" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 15l7-7l7 7"/></svg>';

/** Everything on the panel, as it stands at this moment of the turn. */
function items() {
  const P = ui.playing,
    past = P && P.turn === ui.view.turn ? Math.floor(P.i / 10) : 0,
    cut = music(),
    locks = steel();
  return {
    goals: objectives(M, ui.view, past),
    mods: conditions(M, { ...ui.view, ...(cut ? { music: cut } : {}), ...(locks ? { steel: locks } : {}) }),
  };
}
const mark = (q: Item) => q.label + q.short;
/** Remembers how things stand as a turn begins. What differs from it stays lit until the next turn. */
export function remember() {
  const { goals, mods } = items();
  ui.before = Object.fromEntries([...goals, ...mods].map((q) => [q.id, mark(q)]));
}
export function toggleStatus() {
  folded = !folded;
  store.set('folded', folded);
  drawStatus();
}
export function drawStatus() {
  const { goals, mods } = items(),
    look = (q: Item) => `${q.state} ${ui.before && ui.before[q.id] !== mark(q) ? 'fresh' : ''} ${q.hurt ? 'hurt' : ''}`,
    time = (q: Item) =>
      q.left === undefined
        ? ''
        : `<span class="time ${q.left <= 60 ? 'low' : ''}">${Math.floor(q.left / 60)}:${String(q.left % 60).padStart(2, '0')}</span>`,
    row = (q: Item) =>
      `<li class="${look(q)}" tabindex="0">${icon(q.icon)}<span class="what"><span class="top"><b>${esc(q.label)}</b>${time(q)}</span><span class="short">${esc(q.short)}</span></span><span class="tip">${esc(q.text)}</span></li>`,
    small = (q: Item) =>
      `<span class="${look(q)}" role="img" aria-label="${esc(q.label)}: ${esc(q.short)}">${icon(q.icon, 18)}</span>${time(q)}`,
    key = `<kbd>${label(KEYS.status)}</kbd>`,
    // Only optional objectives are left, so the player may stop here
    end =
      ui.view.clear && !ui.view.over && !ui.playing
        ? '<button class="finish" data-complete="1"><kbd>Enter</kbd>Finish the mission</button>'
        : '',
    html =
      (folded
        ? `<button class="line" data-do="status" aria-expanded="false" title="Show objectives and modifiers">${key}${goals.map(small).join('')}${mods.length ? '<i></i>' : ''}${mods.map(small).join('')}${FOLD}</button>`
        : `<button class="head" data-do="status" aria-expanded="true">${key}Objectives${FOLD}</button><ul>${goals.map(row).join('')}</ul>${mods.length ? `<h2>Modifiers</h2><ul>${mods.map(row).join('')}</ul>` : ''}`) +
      end,
    el = $('goals');
  el.classList.toggle('folded', folded);
  el.classList.toggle('through', !!ui.tool);
  // Left alone while nothing changes, so that an open explanation stays open
  if (html === drawn) return;
  const held = el.contains(document.activeElement) && document.activeElement!.tagName === 'BUTTON';
  el.innerHTML = drawn = html;
  if (held) el.querySelector('button')!.focus({ preventScroll: true });
}
// Pressing on the panel must not take the keyboard away from the map
$('goals').addEventListener('mousedown', (ev) => ev.preventDefault());

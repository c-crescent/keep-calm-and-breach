/* The card that explains something the first time it comes up. It shows while time is stopped, at most one each turn. What
   it says, and when, is in hint-list.ts. */
import { $, button, esc, store } from './dom.ts';
import { nextHint, type Hint } from './hint-list.ts';
import { rulebook } from './rulebook.ts';
import { openPanel } from './settings.ts';
import { ui } from './state.ts';

/** The introduction's map. It does its own explaining, so no hints show there, and none count as shown. */
const LESSON = 'lesson';
const stored: unknown = store.get('hints-seen');
let seen: string[] = Array.isArray(stored) ? stored : [],
  card: Hint | null = null,
  /** The moment that the card belongs to. Every turn and every mission opened brings a new one. */
  at: unknown = null;
/** The switch in the settings. */
export const hints = {
  on: (store.get('hints') ?? true) as boolean,
  set(on: boolean) {
    hints.on = on;
    store.set('hints', on);
    drawHint();
  },
  /** Nothing has been explained yet. */
  get fresh() {
    return !seen.length;
  },
  /** Explains everything once more. */
  again() {
    remember([]);
    hints.set(true);
  },
};
function remember(ids: string[]) {
  seen = ids;
  store.set('hints-seen', ids);
}
export function drawHint() {
  const el = $('tip'),
    quiet = $('game').hidden || !hints.on || ui.view.map === LESSON || !!ui.playing || !!ui.view.over;
  if (!quiet && at !== ui.view) {
    at = ui.view;
    card = nextHint(
      ui.view,
      ui.log.filter((e) => e.seen && e.turn === ui.view.turn - 1),
      seen,
    );
    if (card) {
      remember([...seen, card.id]);
      el.innerHTML = `<b>${esc(card.title)}</b><p>${esc(card.text)}</p><div><button data-tip="close">Got it</button><button data-tip="more">Read the rules</button></div>`;
    }
  }
  el.hidden = quiet || !card;
}
/** Puts the card away. Answers whether there was one. */
export function closeHint() {
  if ($('tip').hidden) return false;
  card = null;
  drawHint();
  return true;
}
$('tip').addEventListener('click', (ev) => {
  const what = button(ev)?.dataset.tip;
  if (!what || !card) return;
  if (what === 'more') {
    rulebook.topic = card.more;
    openPanel('rules');
    // Whoever uses the keyboard goes along
    if (!ev.detail) $('panel').focus({ preventScroll: true });
  }
  closeHint();
});
// Pressing on the card must not take the keyboard away from the map
$('tip').addEventListener('mousedown', (ev) => ev.preventDefault());

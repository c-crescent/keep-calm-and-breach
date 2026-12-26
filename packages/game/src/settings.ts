/* The settings menu, over whichever screen shows. It draws nothing itself: panels.ts does. */
import * as Sound from './sound.ts';
import { $, button, effects, motion, tabKey } from './dom.ts';
import { hints } from './hints.ts';
import { paintLight } from './light.ts';
import { drawPanel, panels } from './panels.ts';
import { rulebook, type Topic } from './rulebook.ts';
import { ui, type Panel } from './state.ts';

/** Opens a page of the menu, or closes it. */
export function openPanel(to: Panel | null) {
  ui.panel = to;
  ui.asking = null;
  ui.quitting = false;
  $('game').hidden ? drawPanel() : panels();
}
let opener: HTMLElement | null = null;
document.addEventListener('click', (ev) => {
  const b = button(ev),
    to = b?.dataset.panel;
  if (!b || !to) return;
  Sound.start();
  const was = ui.panel,
    byKey = !ev.detail;
  if (!was) opener = b;
  openPanel(to === 'close' || (to === 'toggle' && was) ? null : to === 'toggle' ? 'settings' : (to as Panel));
  // Whoever uses the keyboard goes along into the menu, and back to where they were
  if (byKey) (ui.panel ? $('panel') : opener)?.focus({ preventScroll: true });
});
$('panel').addEventListener('click', (ev) => {
  const b = button(ev),
    set = b?.dataset.set;
  if (!b || !set) return;
  Sound.start();
  if (ev.detail) b.blur();
  if (set === 'sound') Sound.toggle();
  if (set === 'motion') motion.set(!motion.less);
  if (set === 'effects') effects.set(!effects.on);
  if (set === 'hints') hints.set(!hints.on);
  if (set === 'again') hints.again();
  if (set !== 'sound' && !$('game').hidden) paintLight(performance.now(), true);
  drawPanel();
});
// The rules, one topic at a time
$('panel').addEventListener('click', (ev) => {
  const topic = button(ev)?.dataset.topic as Topic | undefined;
  if (!topic) return;
  rulebook.topic = topic;
  drawPanel();
  $('panel').scrollTop = 0;
  $('panel').querySelector<HTMLElement>(`[data-topic=${topic}]`)!.focus({ preventScroll: true });
});
$('panel').addEventListener('keydown', tabKey);
$('panel').addEventListener('input', (ev) => {
  const el = ev.target as HTMLInputElement,
    kind = el.dataset.volume as Sound.Kind | undefined;
  if (!kind) return;
  Sound.start();
  Sound.volume(kind, +el.value / 100);
  // Only what changed: drawing the slider anew would take it out of the player's hand
  el.nextElementSibling!.textContent = el.value;
  const b = $('panel').querySelector('[data-set=sound]')!;
  b.classList.toggle('yes', Sound.levels.on);
  b.setAttribute('aria-pressed', String(Sound.levels.on));
});
// During a mission input.ts has the keys
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape' || !$('game').hidden || !ui.panel) return;
  openPanel(null);
  opener?.focus({ preventScroll: true });
});

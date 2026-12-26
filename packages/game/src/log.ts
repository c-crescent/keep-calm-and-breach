/* The radio log, on the right of the map. A button keeps it open while you play, or puts it away. */
import { $, store } from './dom.ts';
import { KEYS, label } from './keys.ts';
import { li, soFar } from './radio.ts';

/** Whether it is open, which this browser remembers. */
export let logOpen: boolean = store.get('log') ?? false;
let drawn = '';
export function toggleLog() {
  logOpen = !logOpen;
  store.set('log', logOpen);
}
export function drawLog() {
  const b = $('logB'),
    el = $('log'),
    list = $('lines');
  $('game').classList.toggle('logged', logOpen);
  el.hidden = !logOpen;
  b.classList.toggle('yes', logOpen);
  b.setAttribute('aria-pressed', String(logOpen));
  b.querySelector('kbd')!.textContent = label(KEYS.log);
  if (!logOpen) return;
  const html = soFar().map(li).join('');
  if (html === drawn) return;
  // The newest line is on top. Whoever has scrolled down to read keeps their place
  const { scrollTop, scrollHeight } = list;
  list.innerHTML = drawn = html;
  if (scrollTop) list.scrollTop = scrollTop + list.scrollHeight - scrollHeight;
}
// Pressing on it must not take the keyboard away from the map
$('log').addEventListener('mousedown', (ev) => ev.preventDefault());

/* Fingers on the map. One finger drags it, two move and zoom it. A finger held still fans the orders out: slide to one and
   let go, or let go at once and tap one. A tap does what a click does, and comes from input.ts. */
import * as Sound from './sound.ts';
import { $, effects, hand } from './dom.ts';
import { pointed, type Point } from './fan.ts';
import { moved, pickAt } from './input.ts';
import { drag, pinch, wide } from './map.ts';
import { choose, fan } from './menu.ts';
import { refresh } from './refresh.ts';
import { locked, ui } from './state.ts';

// Ahead of everything else that hears of it
addEventListener('pointerdown', (ev) => (hand.touch = ev.pointerType === 'touch'), true);

/** How long a finger must stay down, and how far it may wander meanwhile. */
const HOLD = 320,
  WANDER = 9;
const fingers = new Map<number, Point>();
/** Where the first finger came down. */
let start: Point = { x: 0, y: 0 },
  timer = 0,
  dragging = false,
  /** The fan was opened by the finger that is still down. */
  holding = false,
  /** The order under that finger. */
  picked = -1;

const buzz = () => effects.on && navigator.vibrate?.(8);
const point = (n: number) => {
  if (n === picked) return;
  picked = n;
  fan.buttons.forEach((b, i) => b.classList.toggle('hot', i === n));
  if (n >= 0) buzz();
};
const pair = () => {
  const [a, b] = [...fingers.values()];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) };
};
function hold() {
  if (locked() || ui.menu) return;
  moved();
  pickAt(start.x, start.y, true);
  if (!ui.menu) return;
  holding = true;
  picked = -1;
  buzz();
}
$('map').addEventListener('pointerdown', (ev) => {
  if (ev.pointerType !== 'touch') return;
  const at = { x: ev.clientX, y: ev.clientY };
  // The first finger of a new gesture. Whatever an interrupted one left behind is gone
  if (ev.isPrimary) {
    fingers.clear();
    holding = dragging = false;
  }
  fingers.set(ev.pointerId, at);
  // Told about this finger until it lifts, wherever it goes
  $('map').setPointerCapture(ev.pointerId);
  clearTimeout(timer);
  if (holding) return;
  if (fingers.size === 1) {
    start = at;
    timer = window.setTimeout(hold, HOLD);
  } else moved();
});
$('map').addEventListener('pointermove', (ev) => {
  const was = fingers.get(ev.pointerId);
  if (!was) return;
  const now = { x: ev.clientX, y: ev.clientY };
  if (holding) {
    fingers.set(ev.pointerId, now);
    if (ui.menu && ev.isPrimary) point(pointed(fan.boxes, start, now));
    return;
  }
  if (fingers.size === 2) {
    const a = pair();
    fingers.set(ev.pointerId, now);
    const b = pair(),
      s = $('stage').getBoundingClientRect();
    ui.looked = true;
    drag(b.x - a.x, b.y - a.y);
    pinch(b.apart / a.apart, b.x - s.left, b.y - s.top);
    return;
  }
  if (!dragging && Math.hypot(now.x - start.x, now.y - start.y) < WANDER) return;
  clearTimeout(timer);
  dragging = true;
  moved();
  fingers.set(ev.pointerId, now);
  if (!wide || fingers.size > 2) return;
  ui.looked = true;
  drag(now.x - was.x, now.y - was.y);
});
for (const type of ['pointerup', 'pointercancel'] as const)
  $('map').addEventListener(type, (ev) => {
    if (!fingers.delete(ev.pointerId)) return;
    clearTimeout(timer);
    // After a pinch, the finger that is left goes on dragging
    if (fingers.size) return void (dragging = true);
    if (!holding) return;
    holding = false;
    Sound.start();
    const n = picked;
    point(-1);
    if (type === 'pointerup' && n >= 0 && ui.menu) choose(n);
  });
// A tap beside the orders puts them away. Lifting the finger that opened them can also send a click, which means nothing
let tapped = false;
addEventListener('pointerdown', (ev) => (tapped = $('menu').contains(ev.target as Node)), true);
$('menu').addEventListener(
  'click',
  (ev) => {
    if (!$('menu').classList.contains('fan')) return;
    // A keyboard or a screen reader clicks without a pointer
    if (!tapped && ev.detail) return ev.stopPropagation();
    if ((ev.target as Element).closest('button')) return;
    ui.menu = null;
    refresh();
  },
  true,
);

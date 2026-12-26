/* The moments that hit hard: a door blown in, a flashbang, a shot, an arrest. Drawn over the map for as long as they
   last and then gone. Only events that the team noticed get here, so nothing gives away what is out of sight. */
import type { GameEvent } from '@kcb/rules';
import { C } from './art.ts';
import { $, motion, effects } from './dom.ts';
import { around, burst, darken, shape } from './light.ts';
import { view } from './map.ts';
import { M } from './rules.ts';
import type { Point } from './shade.ts';
import { ui } from './state.ts';

type Pen = CanvasRenderingContext2D;
/** Something drawn for a while. t runs from 0 to 1 over its life. The pen works in tiles. */
interface Passing {
  f: number;
  born: number;
  life: number;
  /** What walls leave open. Nothing is drawn beyond it. */
  within: Point[];
  draw: (g: Pen, t: number, ms: number) => void;
}
let passing: Passing[] = [],
  running = false,
  white = 0,
  held = 0,
  shake = { size: 0, born: 0, life: 1 };
/** People knocked back for a moment, in tiles. */
const pushed: Record<string, { x: number; y: number; born: number }> = {};

/** What the event being shown can reach. */
let within: Point[] = [];
const show = (f: number, life: number, draw: Passing['draw']) =>
  passing.push({ f, life, draw, within, born: performance.now() });
const out3 = (t: number) => 1 - (1 - t) ** 3;
const some = (n: number) => Array.from({ length: n }, () => Math.random());
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const TAU = Math.PI * 2;

function dot(g: Pen, x: number, y: number, r: number, colour: string, alpha: number) {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, colour);
  f.addColorStop(1, colour + '00');
  g.globalAlpha = Math.max(0, alpha);
  g.fillStyle = f;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
/** Dust that drifts off. Thin enough to see people through it. */
function dust(f: number, x: number, y: number, angle: number, spread: number, n: number, far: number) {
  for (const q of some(n)) {
    const a = angle + (Math.random() - 0.5) * spread,
      go = far * (0.35 + q * 0.65),
      size = 0.5 + Math.random() * 0.7;
    show(f, 700 + q * 900, (g, t) =>
      dot(
        g,
        x + Math.cos(a) * go * out3(t),
        y + Math.sin(a) * go * out3(t),
        size * (0.6 + t),
        '#c9c2b6',
        0.3 * (1 - t),
      ),
    );
  }
}
/** Splinters and sparks. */
function bits(f: number, x: number, y: number, angle: number, spread: number, n: number, far: number, colour: string) {
  for (const q of some(n)) {
    const a = angle + (Math.random() - 0.5) * spread,
      go = far * (0.3 + q * 0.7),
      long = 0.1 + Math.random() * 0.24,
      turn = (Math.random() - 0.5) * 14;
    show(f, 320 + q * 420, (g, t) => {
      g.save();
      g.globalAlpha = 1 - t ** 3;
      g.fillStyle = colour;
      g.translate(x + Math.cos(a) * go * out3(t), y + Math.sin(a) * go * out3(t));
      g.rotate(a + turn * out3(t));
      g.fillRect(-long / 2, -0.035, long, 0.07);
      g.restore();
    });
  }
}
const ring = (f: number, x: number, y: number, from: number, to: number, life: number, wide: number, colour = '#fff') =>
  show(f, life, (g, t) => {
    g.globalAlpha = (1 - t) * 0.9;
    g.strokeStyle = colour;
    g.lineWidth = wide * (1 - t * 0.7);
    g.beginPath();
    g.arc(x, y, from + (to - from) * out3(t), 0, TAU);
    g.stroke();
  });
/** White light filling whatever it can reach. */
function flare(f: number, outline: Point[], life: number) {
  const now = performance.now(),
    // Never two full flashes close together
    strength = !effects.on ? 0.3 : now - white < 450 ? 0.35 : 0.95;
  white = now;
  show(f, life, (g, t) => {
    g.globalAlpha = strength * (1 - t) ** 1.6;
    g.fillStyle = '#fff';
    shape(g, outline, 1);
  });
}
/** Everything around this spot steps back for a moment. */
const spotlight = (f: number, x: number, y: number, life: number, dark: number) => {
  within = [];
  show(f, life, (g, t) => {
    const s = g.createRadialGradient(x, y, 1.1, x, y, 5);
    s.addColorStop(0, '#05070a00');
    s.addColorStop(1, '#05070a');
    g.globalAlpha = dark * Math.min(1, t * 8, (1 - t) * 2.2);
    g.fillStyle = s;
    g.fillRect(x - 80, y - 80, 160, 160);
  });
};
function jolt(size: number, life: number) {
  if (!effects.on || motion.less) return;
  const now = performance.now(),
    left = shake.size * Math.max(0, 1 - (now - shake.born) / shake.life);
  if (size >= left) shake = { size, life, born: now };
}
/** Pushes someone away from a spot for a moment. */
function push(id: string | undefined, from: { x: number; y: number }, at: { x: number; y: number }, far: number) {
  const d = Math.hypot(at.x - from.x, at.y - from.y);
  if (id && d && !motion.less)
    pushed[id] = { x: ((at.x - from.x) / d) * far, y: ((at.y - from.y) / d) * far, born: performance.now() };
}
export function pushOf(id: string): Point {
  const p = pushed[id];
  if (!p) return [0, 0];
  const t = (performance.now() - p.born) / 260;
  if (t >= 1) {
    delete pushed[id];
    return [0, 0];
  }
  const k = Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) * (1 - t * 0.5);
  return [p.x * k, p.y * k];
}

/** Shows an event. Returns for how many milliseconds time should stand still, so that the blow lands. */
export function impact(e: GameEvent): number {
  const x = e.x + 0.5,
    y = e.y + 0.5,
    text = e.text || '',
    here = e.f === ui.floor,
    F = ui.playing!.frames[ui.playing!.i],
    by = F.officers.find((o) => o.id === e.who),
    door = e.type === 'door' && M.doorAt(e.f, e.x, e.y),
    // Straight through a door, away from whoever opened it
    [near, far] = door ? M.sides(door).sort((a, b) => (by ? gap(a, by) - gap(b, by) : 0)) : [e, e],
    angle = Math.atan2(far.y - near.y, far.x - near.x),
    { f } = e;
  let stop = 0;
  within = around(e, 7);
  if (e.type === 'door' && /charge blows/.test(text)) {
    burst(e, 11, '#ffc27a', 1, 620);
    dust(f, x, y, angle, 1.5, 16, 3.6);
    dust(f, x, y, angle + Math.PI, 1.6, 6, 1.6);
    bits(f, x, y, angle, 1.3, 26, 5, '#e9dfcc');
    bits(f, x, y, angle, 1.8, 12, 3.4, '#ffb35c');
    ring(f, x, y, 0.3, 4.2, 420, 0.22);
    if (here) jolt(13, 520);
    stop = 130;
  } else if (e.type === 'door' && /shot out/.test(text)) {
    burst(e, 6, '#ffdf9e', effects.on ? 0.75 : 0.3, 130);
    dust(f, x, y, angle, 1.2, 9, 2.2);
    bits(f, x, y, angle, 1.1, 18, 3.6, '#e9dfcc');
    if (here) jolt(8, 260);
    stop = 70;
  } else if (e.type === 'door' && /rammed in/.test(text)) {
    dust(f, x, y, angle, 1.4, 10, 2.4);
    bits(f, x, y, angle, 1.2, 14, 3, '#e9dfcc');
    if (here) jolt(8, 300);
    stop = 80;
  } else if (e.type === 'door' && /kicked in/.test(text)) {
    dust(f, x, y, angle, 1.4, 7, 1.8);
    bits(f, x, y, angle, 1.4, 9, 2.2, '#e9dfcc');
    if (here) jolt(5, 220);
    stop = 50;
  } else if (e.type === 'door' && /holds/.test(text)) {
    dust(f, x, y, angle + Math.PI, 1.4, 4, 0.8);
    if (here) jolt(3, 160);
  } else if (e.type === 'flash') {
    const breach = /Breach/.test(text);
    burst(e, breach ? 5 : 6.5, '#ffffff', 1, 900);
    flare(f, around(e, breach ? 5 : 6.5), breach ? 420 : 750);
    ring(f, x, y, 0.2, breach ? 3 : 4, 380, 0.14);
    if (!breach) {
      dust(f, x, y, 0, TAU, 9, 1.7);
      if (here) jolt(8, 380);
      stop = 90;
    }
  } else if (e.type === 'gas' || e.type === 'smoke') {
    dust(f, x, y, 0, TAU, 10, 2);
  } else if (e.type === 'taser' && by) {
    // One steady crooked line, not a flicker
    const from = { x: by.x + 0.5, y: by.y + 0.5 },
      kinks = some(7).map((q) => (q - 0.5) * 0.3);
    within = [];
    burst(e, 2.4, '#8fd8ff', 0.6, 520);
    show(f, 520, (g, t) => {
      const nx = -(y - from.y) / (gap(from, { x, y }) || 1),
        ny = (x - from.x) / (gap(from, { x, y }) || 1);
      g.globalAlpha = 1 - t ** 2;
      for (const [c, w] of [
        ['#0c0d0f', 0.13],
        ['#a9e4ff', 0.06],
      ] as const) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(from.x, from.y);
        kinks.forEach((q, i) => {
          const s = (i + 1) / 8;
          g.lineTo(from.x + (x - from.x) * s + nx * q, from.y + (y - from.y) * s + ny * q);
        });
        g.lineTo(x, y);
        g.stroke();
      }
    });
  } else if (e.type === 'pepper' && by) {
    const a = Math.atan2(e.y - by.y, e.x - by.x);
    dust(f, by.x + 0.5, by.y + 0.5, a, 0.5, 12, gap(by, e) + 0.6);
  } else if (e.type === 'block') {
    const o = F.officers.find((q) => q.id === e.who),
      a = o ? Math.atan2(o.fy, o.fx) : 0,
      [sx, sy] = [x + Math.cos(a) * 0.55, y + Math.sin(a) * 0.55];
    bits(f, sx, sy, a, 2.2, 9, 1.3, '#ffd08a');
    ring(f, sx, sy, 0.1, 0.8, 260, 0.1);
    if (here) jolt(3, 140);
  } else if (e.type === 'bean' || e.type === 'vest') {
    dust(f, x, y, 0, TAU, 5, 0.8);
    if (here) jolt(3, 140);
  } else if (e.type === 'sensor') {
    within = [];
    ring(f, x, y, 0.3, 2, 900, 0.12, '#7fe3ff');
  } else if (e.type === 'blast' || e.type === 'bomb') {
    burst(e, 9, '#ff9a4d', 1, 800);
    dust(f, x, y, 0, TAU, 18, 2.6);
    bits(f, x, y, 0, TAU, 26, 3.6, '#ffb35c');
    ring(f, x, y, 0.2, 3.4, 420, 0.24, '#ffd9b0');
    if (here) jolt(14, 600);
    stop = 160;
  } else if (e.type === 'shot') {
    const a = Math.atan2(e.ty! - e.y, e.tx! - e.x);
    burst(e, 6, '#ffdf9e', effects.on ? 0.75 : 0.3, 110);
    within = around({ f: e.tf ?? f, x: e.tx!, y: e.ty! }, 2);
    bits(e.tf ?? f, e.tx! + 0.5, e.ty! + 0.5, a + Math.PI, 2, e.hit ? 5 : 8, 0.9, e.hit ? '#fff' : '#ffd08a');
    if (e.hit) push(e.at, e, { x: e.tx!, y: e.ty! }, 0.2);
    push(e.who, { x: e.tx!, y: e.ty! }, e, 0.09);
    if (here) jolt(e.gun === 'shotgun' || e.gun === 'breachgun' ? 4 : 2.2, 110);
  } else if (e.type === 'cuff' && !/checked/.test(text)) {
    // Two halves snap shut around them
    within = [];
    spotlight(f, x, y, 900, 0.5);
    burst(e, 3.2, '#ffffff', 0.55, 700);
    show(f, 850, (g, t, ms) => {
      const k = Math.min(1, ms / 190),
        r = 1.7 - 0.97 * k ** 3,
        gap = 0.9 * (1 - k ** 3),
        after = Math.max(0, (t - 0.55) / 0.45);
      g.globalAlpha = Math.min(1, ms / 60) * (1 - after);
      g.lineWidth = 0.1 + 0.08 * Math.max(0, 1 - Math.abs(ms - 210) / 130);
      g.lineCap = 'round';
      for (const side of [0, Math.PI]) {
        for (const [c, w] of [
          ['#0c0d0f', 0.1],
          ['#fff', 0],
        ] as const) {
          g.save();
          g.strokeStyle = c;
          g.lineWidth += w;
          g.beginPath();
          g.arc(x, y, r, side + gap - 0.02, side + Math.PI - gap + 0.02);
          g.stroke();
          g.restore();
        }
      }
    });
    stop = 70;
  } else if (e.type === 'safe') {
    within = [];
    ring(f, x, y, 0.5, 1.5, 650, 0.1);
    burst(e, 3, '#fff0d0', 0.5, 800);
  } else if (e.type === 'hit') {
    const officer = e.who?.[0] === 'o',
      gone = /is down|killed/.test(text);
    if (gone && e.who?.[0] !== 's') {
      spotlight(f, x, y, 1300, 0.62);
      if (here) jolt(9, 420);
      stop = 170;
    } else if (officer && here) jolt(6, 260);
  }
  if (!running) {
    running = true;
    $('impact').hidden = false;
    requestAnimationFrame(frame);
  }
  const now = performance.now();
  if (!stop || !here || !effects.on || motion.less || now - held < 500) return 0;
  held = now;
  return stop;
}
/** Ends everything at once, for when a turn is skipped or left. */
export function settle() {
  passing = [];
  shake.size = 0;
  for (const id in pushed) delete pushed[id];
  darken();
}
function frame(now: number) {
  const c = $('impact'),
    g = c.getContext('2d')!,
    k = view.k * C,
    d = c.width / Math.max(1, c.clientWidth);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  passing = passing.filter((p) => now - p.born < p.life);
  g.setTransform(k * d, 0, 0, k * d, view.x * d, view.y * d);
  for (const p of passing) {
    if (p.f !== ui.floor) continue;
    const ms = Math.max(0, now - p.born);
    g.save();
    if (p.within.length) {
      g.beginPath();
      for (const [x, y] of p.within) g.lineTo(x, y);
      g.clip();
    }
    p.draw(g, ms / p.life, ms);
    g.restore();
  }
  const s = shake.size * Math.max(0, 1 - (now - shake.born) / shake.life) ** 1.5,
    a = Math.random() * TAU;
  $('world').style.transform = s > 0.2 ? `translate(${Math.cos(a) * s}px,${Math.sin(a) * s}px)` : '';
  running = passing.length > 0 || s > 0.2;
  if (running) requestAnimationFrame(frame);
  else c.hidden = true;
}

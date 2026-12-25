import { M } from './rules.ts';
import { $, motion } from './dom.ts';
import { beat } from './light.ts';
import { screen } from './map.ts';
import { D } from './story.ts';
import { ui } from './state.ts';

// ---- Rain or snow on the garden, drawn over everything but the house
export const drops = Array.from({ length: 150 }, () => [Math.random(), Math.random(), 0.6 + Math.random() * 0.8]);
export let rainAt = 0;
export function rainfall(now: number) {
  requestAnimationFrame(rainfall);
  if ($('game').hidden || document.hidden || (motion.less ? !rainAt : beat(now) === rainAt)) return;
  const c = $('rain'),
    g = c.getContext('2d')!;
  if (motion.less) {
    // Switched off just now: the last drops must not hang in the air
    rainAt = 0;
    return g.clearRect(0, 0, c.width, c.height);
  }
  rainAt = beat(now);
  const // Roofs and rooms with a wall keep it out. A courtyard or a terrace does not
    box = ([, x, y, w, h]: readonly number[]) => ({ a: screen(x, y), b: screen(x + w, y + h) }),
    dry = M.SHELL.filter((s) => s[0] === ui.floor).map(box),
    open = M.ROOMS.filter((r) => r[0] === ui.floor && 'xrn'.includes(D.surfaces[r[1]] || 'w')).map(
      ([f, , x, y, w, h]) => box([f, x, y, w, h]),
    ),
    within = (l: typeof dry, x: number, y: number) =>
      l.some(({ a, b }) => x > a.x - 3 && x < b.x + 3 && y > a.y - 12 && y < b.y);
  g.clearRect(0, 0, c.width, c.height);
  // Underground there is no sky to see
  if (M.BASEMENT && ui.floor) return;
  const snow = D.weather === 'snow';
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#b9cbe0';
  g.globalAlpha = snow ? 0.75 : 0.28;
  g.lineWidth = 1.2;
  g.beginPath();
  for (const d of drops) {
    d[1] += (snow ? 0.004 : 0.035) * d[2];
    if (snow) d[0] += Math.sin(now / 1400 + d[2] * 20) * 0.0006;
    if (d[1] > 1) {
      d[1] = 0;
      d[0] = Math.random();
    }
    const x = d[0] * c.width,
      y = d[1] * c.height;
    if (within(dry, x, y) && !within(open, x, y)) continue;
    if (snow) {
      g.moveTo(x, y);
      g.arc(x, y, 1.4 * d[2], 0, 7);
      continue;
    }
    g.moveTo(x, y);
    g.lineTo(x - 2, y + 11 * d[2]);
  }
  if (snow) g.fill();
  else g.stroke();
}
requestAnimationFrame(rainfall);

import { M } from './rules.ts';
import { $, calmMotion } from './dom.ts';
import { screen } from './map.ts';

// ---- Rain on the garden, drawn over everything but the house
export const drops = Array.from({ length: 150 }, () => [Math.random(), Math.random(), 0.6 + Math.random() * 0.8]);
export let rainAt = 0;
export function rainfall(now: number) {
  requestAnimationFrame(rainfall);
  if ($('game').hidden || calmMotion || document.hidden || now - rainAt < 33) return;
  rainAt = now;
  const c = $('rain'),
    g = c.getContext('2d')!,
    F = M.FOOT,
    a = screen(F.x, F.y),
    b = screen(F.x + F.w, F.y + F.h);
  g.clearRect(0, 0, c.width, c.height);
  g.strokeStyle = '#b9cbe0';
  g.globalAlpha = 0.28;
  g.lineWidth = 1.2;
  g.beginPath();
  for (const d of drops) {
    d[1] += 0.035 * d[2];
    if (d[1] > 1) {
      d[1] = 0;
      d[0] = Math.random();
    }
    const x = d[0] * c.width,
      y = d[1] * c.height;
    if (x > a.x - 3 && x < b.x + 3 && y > a.y - 12 && y < b.y) continue;
    g.moveTo(x, y);
    g.lineTo(x - 2, y + 11 * d[2]);
  }
  g.stroke();
}
requestAnimationFrame(rainfall);

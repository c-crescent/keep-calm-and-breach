/* Everything drawn on the map, as SVG text. No state and no rules: each function takes plain values. */
import type {
  DoorInfo,
  DoorLook,
  Furniture,
  Look,
  OfficerFrame,
  Pose,
  Tile,
  WeaponId,
  Element as Unit,
} from '@kcb/rules';
import { ICON } from './conditions.ts';
import { E, M } from './rules.ts';
import { D, type Surface } from './story.ts';

/** Size of a tile on the drawing. */
export const C = 40;
export const rect = (x: number, y: number, w: number, h: number, c: string, r = 0, x2 = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${x2}/>`;
const path = (d: string, c: string, w = 2, x = '') =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${x}/>`;
const circ = (x: number, y: number, r: number, c: string, x2 = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${x2}/>`;
type Box = Pick<Furniture, 'x' | 'y' | 'w' | 'h'>;
const box = (o: Box, i = 3): [number, number, number, number] => [
  o.x * C + i,
  o.y * C + i,
  o.w * C - 2 * i,
  o.h * C - 2 * i,
];
const slab = (o: Box, c: string, r: number, i = 3) => {
  const [x, y, w, h] = box(o, i);
  return rect(x + 1, y + 5, w, h, '#0000002e', r) + rect(x, y, w, h, c, r);
};

// ---- Furniture that gives cover
const FURN: Record<string, (o: Box) => string> = {
  sofa: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#6f7a86', 9) +
      rect(x + 5, y + 9, w - 10, h - 13, '#8d98a4', 5) +
      (o.w > 1 ? path(`M${x + w / 3} ${y + 11}v${h - 17}M${x + (w * 2) / 3} ${y + 11}v${h - 17}`, '#6f7a86', 2) : '')
    );
  },
  table: (o) => slab(o, '#a98a63', 4) + rect(...box(o, 7), '#b69872', 3),
  bath: (o) => slab(o, '#eef0ef', 12) + rect(...box(o, 9), '#b9c9cc', 10),
  bed: (o) => {
    const up = o.h >= o.w,
      [x, y, w, h] = box(o);
    return (
      slab(o, '#7f8794', 5) +
      (up
        ? rect(x + 5, y + 4, w - 10, 20, '#f1eee6', 5) + rect(x + 2, y + 30, w - 4, h - 34, '#9aa3b1', 4)
        : rect(x + 4, y + 5, 20, h - 10, '#f1eee6', 5) + rect(x + 30, y + 2, w - 34, h - 4, '#9aa3b1', 4))
    );
  },
  cabinet: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#7c6a53', 2) +
      rect(x + 3, y + 3, w - 6, h - 6, '#8b785f', 1) +
      (o.w > o.h
        ? path(`M${x + w / 2} ${y + 3}v${h - 6}`, '#65553f')
        : path(`M${x + 3} ${y + h / 2}h${w - 6}`, '#65553f'))
    );
  },
  wardrobe: (o) => FURN.cabinet(o),
  counter: (o) => slab(o, '#8d9197', 2) + rect(...box(o, 6), '#b3b7bb', 2),
  boxes: (o) =>
    Array.from({ length: o.w }, (_, i) => {
      const x = (o.x + i) * C,
        y = o.y * C;
      return (
        rect(x + 4, y + 7, 33, 33, '#0000002e') +
        rect(x + 3, y + 3, 33, 33, i % 2 ? '#a9895f' : '#b59468', 1) +
        path(`M${x + 19} ${y + 4}v31`, '#d8bd90', 5)
      );
    }).join(''),
  seats: (o) =>
    Array.from({ length: o.w * o.h }, (_, i) => {
      const x = (o.x + (o.w > 1 ? i : 0)) * C,
        y = (o.y + (o.w > 1 ? 0 : i)) * C;
      return (
        rect(x + 4, y + 8, 32, 30, '#0000002e', 6) +
        rect(x + 4, y + 4, 32, 32, '#3f6a78', 6) +
        rect(x + 8, y + 8, 24, 24, '#5a8a99', 4)
      );
    }).join(''),
  turnstile: (o) =>
    Array.from({ length: o.w * o.h }, (_, i) => {
      const x = (o.x + (i % o.w)) * C,
        y = (o.y + ((i / o.w) | 0)) * C;
      return (
        rect(x + 7, y + 4, 26, 32, '#0000002e', 6) +
        rect(x + 6, y + 2, 26, 32, '#7d8a93', 6) +
        rect(x + 10, y + 6, 18, 7, '#48e08a', 2) +
        path(`M${x + 8} ${y + 24}h22`, '#d3dbe0', 5)
      );
    }).join(''),
  planter: (o) => slab(o, '#6b5a48', 4) + rect(...box(o, 7), '#3c2f25', 3),
  vent: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#8c959b', 3) +
      Array.from({ length: Math.floor((h - 10) / 8) }, (_, i) =>
        rect(x + 6, y + 7 + i * 8, w - 12, 4, '#565e64', 1),
      ).join('')
    );
  },
  desk: (o) => slab(o, '#8f7a5e', 3) + rect(...box(o, 6), '#a28d6f', 2),
  couch: (o) => {
    const [x, y, w] = box(o);
    return slab(o, '#5d7f86', 6) + rect(...box(o, 7), '#8fb3b9', 4) + rect(x + 6, y + 5, w - 12, 16, '#f1f3f1', 4);
  },
  trolley: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#9aa3a8', 5) +
      rect(...box(o, 7), '#eef1f0', 4) +
      (w > h ? rect(x + 6, y + 7, 18, h - 14, '#c7d6da', 4) : rect(x + 7, y + 6, w - 14, 18, '#c7d6da', 4))
    );
  },
  // Taller than a person, so it is drawn dark, close to a wall
  shelf: (o) => {
    const [x, y, w, h] = box(o, 1),
      long = Math.max(o.w, o.h) * 3,
      tins = ['#8d5148', '#6b7f58', '#a98d52', '#54708a'];
    return (
      rect(x + 3, y + 6, w, h, '#00000048', 1) +
      rect(x, y, w, h, '#2b2f36', 1) +
      Array.from({ length: long }, (_, i) =>
        [0, 1]
          .map((s) => {
            const a = 4 + i * 13,
              c = tins[(i * 7 + s * 3 + o.x + o.y) % 4];
            return o.h >= o.w ? rect(x + 4 + s * 18, y + a, 12, 9, c, 1) : rect(x + a, y + 4 + s * 18, 9, 12, c, 1);
          })
          .join(''),
      ).join('') +
      rect(x, y, w, h, 'none', 1, 'stroke="#14171b" stroke-width="2"')
    );
  },
  locker: (o) => {
    const [x, y, w, h] = box(o, 1),
      up = o.h >= o.w,
      n = Math.max(o.w, o.h) * 2;
    return (
      rect(x + 3, y + 6, w, h, '#00000048', 1) +
      rect(x, y, w, h, '#2f3c47', 1) +
      Array.from({ length: n }, (_, i) =>
        up
          ? rect(x + 4, y + 3 + (i * h) / n, w - 8, h / n - 5, '#46596a', 1)
          : rect(x + 3 + (i * w) / n, y + 4, w / n - 5, h - 8, '#46596a', 1),
      ).join('')
    );
  },
  scanner: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#b9c0c4', 6) +
      rect(x + 6, y + 8, w - 12, h - 16, '#e6eaea', 4) +
      circ(x + w / 2, y + h / 2, 13, '#7d868c') +
      circ(x + w / 2, y + h / 2, 7, '#2f3a42')
    );
  },
  boiler: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#6d7378', 10) +
      circ(x + w / 2, y + h / 2, w / 2 - 8, '#868d92') +
      circ(x + w / 2, y + h / 2, 11, '#4b5055') +
      circ(x + w / 2 + 3, y + h / 2 - 3, 3, '#ff8a4c')
    );
  },
  booth: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#4a2338', 12) +
      rect(x + 5, y + 5, w - 10, h - 10, '#7d3a58', 8) +
      Array.from({ length: Math.max(o.w, o.h) * 2 - 1 }, (_, i) =>
        o.w >= o.h ? circ(x + 20 + i * 19, y + h / 2, 2, '#4a2338') : circ(x + w / 2, y + 20 + i * 19, 2, '#4a2338'),
      ).join('')
    );
  },
  decks: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#15171d', 3) +
      rect(x + 2, y + h - 5, w - 4, 3, '#ff4fa0', 1) +
      rect(x + w / 2 - 12, y + 5, 24, h - 14, '#2c3040', 2) +
      [-7, 0, 7].map((i) => rect(x + w / 2 + i - 1.5, y + 9 + Math.abs(i), 3, 8, '#7fe3ee', 1)).join('')
    );
  },
  podium: (o) =>
    slab(o, '#23212f', 5) +
    rect(...box(o, 6), '#5b5478', 4) +
    rect(...box(o, 11), 'none', 3, 'stroke="#8d82b8" stroke-width="2"'),
  pillar: (o) => slab(o, '#1c1e25', 4, 1) + rect(...box(o, 6), '#343844', 2),
  speaker: (o) => {
    const [x, y, w, h] = box(o, 1);
    return (
      rect(x + 3, y + 6, w, h, '#00000048', 1) +
      rect(x, y, w, h, '#14161b', 3) +
      Array.from(
        { length: o.w * o.h },
        (_, i) => circ(x + w / 2, y + 19 + i * C, 13, '#2b2e37') + circ(x + w / 2, y + 19 + i * C, 5, '#4a4e5b'),
      ).join('')
    );
  },
  stall: (o) =>
    slab(o, '#6d8087', 2) + rect(...box(o, 6), '#93a7ae', 2) + rect(o.x * C + 12, o.y * C + 12, 16, 16, '#eef0ef', 7),
  stove: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#3b4046', 3) +
      rect(x + 4, y + 4, w - 8, h - 8, '#565d64', 2) +
      path(`M${x + 6} ${y + h - 4}h${w - 12}`, '#ff9a4c', 2)
    );
  },
  safe: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#3c444c', 3) +
      rect(x + 5, y + 5, w - 10, h - 10, '#525c66', 2) +
      circ(x + w / 2, y + h / 2, 7, '#c9ced2') +
      circ(x + w / 2, y + h / 2, 3, '#3c444c')
    );
  },
  // Coats, taller than a person when they hang
  rail: (o) => {
    const [x, y, w, h] = box(o, 1),
      n = Math.max(o.w, o.h) * 4;
    return (
      rect(x + 3, y + 6, w, h, '#00000048', 2) +
      rect(x, y, w, h, '#1d2026', 2) +
      Array.from({ length: n }, (_, i) => {
        const c = ['#3f5b52', '#7a4a42', '#3c4660', '#6b5a48', '#59405e'][(i * 3 + o.x) % 5];
        return o.w >= o.h
          ? rect(x + 2 + (i * (w - 4)) / n, y + 4, w / n - 2, h - 8, c, 3)
          : rect(x + 4, y + 2 + (i * (h - 4)) / n, w - 8, h / n - 2, c, 3);
      }).join('')
    );
  },
  hearth: (o) => {
    const [x, y, w, h] = box(o, 1);
    return (
      rect(x + 3, y + 6, w, h, '#00000048', 3) +
      rect(x, y, w, h, '#4b4a4c', 5) +
      [
        [4, 4, 24, 15],
        [31, 4, 19, 15],
        [53, 4, 20, 15],
        [4, 59, 18, 14],
        [25, 59, 26, 14],
        [54, 59, 19, 14],
        [4, 22, 13, 17],
        [4, 42, 13, 14],
        [61, 22, 12, 14],
        [61, 39, 12, 17],
      ]
        .map(([a, b, c, d], i) => rect(x + a, y + b, c, d, i % 3 ? '#706d6c' : '#827e7b', 3))
        .join('') +
      rect(x + 20, y + 22, w - 40, h - 44, '#1a1210', 3)
    );
  },
  billiard: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#5d3f28', 5) +
      rect(x + 7, y + 7, w - 14, h - 14, '#2f7355', 2) +
      [0, 0.5, 1]
        .map(
          (i) => circ(x + 8 + i * (w - 16), y + 8, 4, '#14100c') + circ(x + 8 + i * (w - 16), y + h - 8, 4, '#14100c'),
        )
        .join('')
    );
  },
  piano: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#1c1714', 4) +
      rect(x + 5, y + 5, w - 10, 10, '#f1eee6', 1) +
      path(Array.from({ length: 9 }, (_, i) => `M${x + 11 + i * 7} ${y + 6}v5`).join(''), '#1c1714', 2.5) +
      rect(x + 5, y + 19, w - 10, h - 24, '#2f2620', 2)
    );
  },
  snowcat: (o) => {
    const [x, y, w, h] = box(o);
    return (
      rect(x - 1, y + 4, 15, h - 4, '#17191c', 5) +
      rect(x + w - 14, y + 4, 15, h - 4, '#17191c', 5) +
      path(
        Array.from(
          { length: Math.floor(h / 10) },
          (_, i) => `M${x + 1} ${y + 10 + i * 10}h11M${x + w - 12} ${y + 10 + i * 10}h11`,
        ).join(''),
        '#3b4046',
        3,
      ) +
      rect(x + 10, y + 12, w - 20, h - 20, '#b0483c', 7) +
      rect(x + 16, y + 34, w - 32, 38, '#22303c', 5) +
      rect(x + 20, y + 38, w - 40, 12, '#5f7f94', 3) +
      rect(x - 2, y - 2, w + 4, 11, '#e0a83a', 3) +
      path(`M${x + 18} ${y + 92}h${w - 36}M${x + 18} ${y + 104}h${w - 36}`, '#8a342b', 3)
    );
  },
  logs: (o) =>
    Array.from({ length: o.w * o.h * 5 }, (_, i) => {
      const n = o.w * o.h,
        t = Math.floor(i / 5),
        [dx, dy] = [
          [10, 11],
          [29, 11],
          [10, 29],
          [29, 29],
          [20, 20],
        ][i % 5],
        x = (o.x + (o.w > 1 ? t : 0)) * C + dx,
        y = (o.y + (o.w > 1 ? 0 : t)) * C + dy;
      return circ(x, y, 10, '#5b432e') + circ(x, y, 7.5, n && i % 2 ? '#b08a5e' : '#a17c52') + circ(x, y, 3, '#8a6843');
    }).join(''),
  bench: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#9b7448', 2) +
      path(
        o.w >= o.h
          ? `M${x + 2} ${y + 11}h${w - 4}M${x + 2} ${y + 22}h${w - 4}`
          : `M${x + 11} ${y + 2}v${h - 4}M${x + 22} ${y + 2}v${h - 4}`,
        '#c79c68',
        6,
      )
    );
  },
  // Cash machines, side by side
  machine: (o) => {
    const [x, y, w, h] = box(o, 2);
    return (
      slab(o, '#2c3f58', 3, 2) +
      rect(x + 5, y + 6, w - 10, 11, '#8fd0ff', 1) +
      rect(x + 7, y + 20, w - 14, 7, '#9aa7b5', 1) +
      rect(x + 9, y + h - 7, w - 18, 3, '#0d131b', 1)
    );
  },
  // Doors, drawers and a mattress, piled to the ceiling
  barricade: (o) => {
    const [x, y, w, h] = box(o, 1),
      plank = (cx: number, cy: number, l: number, t: number, a: number, c: string) =>
        `<g transform="translate(${x + cx * w},${y + cy * h}) rotate(${a})">${rect(-l / 2, -t / 2, l, t, c, 2, 'stroke="#14171b" stroke-width="2"')}</g>`;
    return (
      rect(x + 3, y + 6, w, h, '#00000048', 2) +
      rect(x, y, w, h, '#23201d', 2) +
      plank(0.3, 0.3, 40, 30, 12, '#7c6a53') +
      plank(0.72, 0.28, 34, 34, -18, '#6b5a48') +
      plank(0.32, 0.74, 46, 26, -10, '#9aa3b1') +
      plank(0.74, 0.72, 34, 28, 24, '#8a7052') +
      plank(0.5, 0.5, 86, 12, 38, '#b59468') +
      plank(0.5, 0.52, 80, 11, -34, '#a08058')
    );
  },
  // A wall of glass, thin in the middle of its tiles. People see and shoot through it, and nobody can pass
  glass: (o) => {
    const { f } = o as Furniture,
      across = o.w > o.h || (o.w === o.h && M.wall(f, o.x - 1, o.y) && M.wall(f, o.x + o.w, o.y)),
      [x, y, w, h] = [o.x * C, o.y * C, o.w * C, o.h * C],
      n = Math.max(o.w, o.h);
    return (
      (across ? rect(x, y + 14, w, 12, '#8fc0d4') : rect(x + 14, y, 12, h, '#8fc0d4')) +
      (across ? rect(x, y + 17, w, 5, '#e4f4fa') : rect(x + 17, y, 5, h, '#e4f4fa')) +
      Array.from({ length: n + 1 }, (_, i) =>
        across ? rect(x + i * C - 2, y + 12, 4, 16, '#3c4650') : rect(x + 12, y + i * C - 2, 16, 4, '#3c4650'),
      ).join('')
    );
  },
  // A partition of plywood on a frame, moved around between exercises
  panel: (o) => {
    const [x, y, w, h] = box(o, 1);
    return (
      rect(x + 3, y + 6, w, h, '#00000048', 1) +
      rect(x, y, w, h, '#6f5638', 1) +
      rect(x + 4, y + 4, w - 8, h - 8, '#c49a62', 1) +
      path(`M${x + 6} ${y + 6}L${x + w - 6} ${y + h - 6}M${x + w - 6} ${y + 6}L${x + 6} ${y + h - 6}`, '#8f6d43', 3)
    );
  },
  // Stacks of old tyres that stop a bullet
  tyres: (o) =>
    Array.from({ length: o.w * o.h }, (_, i) => {
      const x = (o.x + (i % o.w)) * C + 20,
        y = (o.y + ((i / o.w) | 0)) * C + 20;
      return (
        circ(x + 1, y + 4, 18, '#00000040') +
        circ(x, y, 18, '#17191c') +
        circ(x, y, 13, 'none', 'stroke="#33373c" stroke-width="2.5"') +
        circ(x, y, 7, '#08090a')
      );
    }).join(''),
  // Desks back to back, with a low screen between them
  cubicle: (o) => {
    const [x, y, w, h] = box(o),
      half = h / 2;
    return (
      slab(o, '#8c8576', 3) +
      rect(x + 3, y + 3, w - 6, half - 6, '#b5ad9b', 2) +
      rect(x + 3, y + half + 3, w - 6, half - 6, '#b5ad9b', 2) +
      Array.from({ length: Math.floor(o.w / 2) + 1 }, (_, i) =>
        rect(Math.min(x + w - 5, x + i * 2 * C - (i ? 3 : 0)), y, 5, h, '#4f6d7a', 1),
      ).join('') +
      rect(x, y + half - 3, w, 6, '#4f6d7a', 1) +
      Array.from({ length: Math.floor(o.w / 2) }, (_, i) =>
        [y + half - 13, y + half + 7].map((t) => rect(x + 24 + i * 2 * C, t, 26, 6, '#23282e', 1)).join(''),
      ).join('')
    );
  },
  // Servers, taller than a person
  rack: (o) => {
    const [x, y, w, h] = box(o, 1),
      n = Math.max(o.w, o.h) * 2;
    return (
      rect(x + 3, y + 6, w, h, '#00000048', 1) +
      rect(x, y, w, h, '#14181d', 2) +
      Array.from({ length: n }, (_, i) =>
        o.w >= o.h
          ? rect(x + 3 + (i * w) / n, y + 4, w / n - 5, h - 8, '#252c35', 1) +
            circ(x + 8 + (i * w) / n, y + h - 9, 2.2, i % 3 ? '#5fe08c' : '#6fb2ff')
          : rect(x + 4, y + 3 + (i * h) / n, w - 8, h / n - 5, '#252c35', 1) +
            circ(x + w - 9, y + 9 + (i * h) / n, 2.2, i % 3 ? '#5fe08c' : '#6fb2ff'),
      ).join('')
    );
  },
  copier: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#aab1b6', 4) +
      rect(x + 5, y + 5, w - 10, h - 16, '#dfe4e6', 2) +
      rect(x + 7, y + h - 9, 14, 4, '#3b7f96', 1) +
      rect(x + w - 11, y + h - 9, 4, 4, '#5fe08c', 1)
    );
  },
  // Dark panelled wood: the judge's bench, the dock and the public seats
  judge: (o) => {
    const [x, y, w, h] = box(o, 2);
    return (
      slab(o, '#4e2f1f', 3, 2) +
      rect(x + 4, y + 4, w - 8, h - 8, '#74482f', 2) +
      path(o.w >= o.h ? `M${x + 8} ${y + h - 10}h${w - 16}` : `M${x + w - 10} ${y + 8}v${h - 16}`, '#c79a4e', 2.5) +
      circ(x + w / 2, y + h / 2 - (o.w >= o.h ? 3 : 0), 5, '#c79a4e')
    );
  },
  dock: (o) =>
    slab(o, '#4e2f1f', 2) +
    rect(...box(o, 8), '#8a5c3d', 1) +
    rect(...box(o, 5), 'none', 2, 'stroke="#c79a4e" stroke-width="1.5"'),
  pew: (o) => {
    const [x, y, w, h] = box(o, 4);
    return (
      slab(o, '#5a3a27', 3, 4) +
      (o.w >= o.h ? rect(x + 2, y + 3, w - 4, 15, '#8a5c3d', 2) : rect(x + 3, y + 2, 15, h - 4, '#8a5c3d', 2)) +
      (o.w >= o.h
        ? path(`M${x + 3} ${y + h - 6}h${w - 6}`, '#74482f', 5)
        : path(`M${x + w - 6} ${y + 3}v${h - 6}`, '#74482f', 5))
    );
  },
  // A metal detector to walk through, off for the night
  detector: (o) => {
    const [x, y, w, h] = box(o, 2);
    return (
      rect(x + 2, y + 5, w, h, '#0000002e', 3) +
      rect(x, y, 9, h, '#59636c', 3) +
      rect(x + w - 9, y, 9, h, '#59636c', 3) +
      rect(x + 9, y + h / 2 - 4, w - 18, 8, '#3b444c') +
      circ(x + 4.5, y + 7, 2.4, '#ff5a48')
    );
  },
  freezer: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#c4ccd0', 4) +
      rect(x + 5, y + 5, w - 10, h - 10, '#8fc0d4', 2) +
      path(`M${x + 9} ${y + h / 3}h${w - 18}M${x + 9} ${y + (h * 2) / 3}h${w - 18}`, '#e6f2f6', 3)
    );
  },
  crates: (o) =>
    Array.from({ length: o.w * o.h }, (_, i) => {
      const x = (o.x + (i % o.w)) * C,
        y = (o.y + ((i / o.w) | 0)) * C;
      return (
        rect(x + 4, y + 7, 33, 33, '#0000002e') +
        rect(x + 3, y + 3, 33, 33, i % 2 ? '#7a6248' : '#8a7052', 1) +
        path(`M${x + 6} ${y + 13}h27M${x + 6} ${y + 25}h27`, '#5b4733', 2)
      );
    }).join(''),
  // Shipping containers stacked high, ribbed along their length
  container: (o) => {
    const [x, y, w, h] = box(o, 1),
      along = w >= h,
      colour = ['#8a3f34', '#2f5f7c', '#47684c', '#9a7430', '#5b4a72', '#56616c'][(o.x * 7 + o.y * 3) % 6];
    return (
      rect(x + 4, y + 8, w, h, '#00000052', 2) +
      rect(x, y, w, h, colour, 2) +
      path(
        Array.from({ length: Math.floor((along ? w : h) / 13) }, (_, i) =>
          along ? `M${x + 9 + i * 13} ${y + 4}v${h - 8}` : `M${x + 4} ${y + 9 + i * 13}h${w - 8}`,
        ).join(''),
        '#00000045',
        4,
      ) +
      rect(x, y, w, h, 'none', 2, 'stroke="#14171b" stroke-width="2.5"')
    );
  },
  // Chain link between posts: see through it, but not walk through
  fence: (o) => {
    const x = o.x * C,
      y = o.y * C + 14,
      w = o.w * C;
    return (
      path(
        Array.from({ length: o.w * 4 }, (_, i) => `M${x + i * 10} ${y}l10 12M${x + i * 10 + 10} ${y}l-10 12`).join(''),
        '#aab4bc',
        1.2,
      ) +
      path(`M${x} ${y}h${w}M${x} ${y + 12}h${w}`, '#c3ccd3', 2) +
      Array.from({ length: o.w + 1 }, (_, i) => rect(x + i * C - 2, y - 4, 4, 20, '#4b545c', 1)).join('')
    );
  },
  // A lorry with its trailer, the cab at the bottom end
  lorry: (o) => {
    const [x, y, w, h] = box(o),
      cab = C * 1.5;
    return (
      rect(x + 4, y + 7, w, h, '#0000004a', 6) +
      rect(x, y, w, h - cab - 4, '#b9bec2', 3) +
      path(
        Array.from({ length: 6 }, (_, i) => `M${x + 4} ${y + 16 + i * ((h - cab - 24) / 6)}h${w - 8}`).join(''),
        '#8b9298',
        2,
      ) +
      rect(x + w / 2 - 6, y + h - cab - 5, 12, 9, '#23282d') +
      rect(x + 3, y + h - cab + 3, w - 6, cab - 3, '#8a3f34', 9) +
      rect(x + 9, y + h - 24, w - 18, 13, '#151b24', 4) +
      circ(x + 13, y + h - 5, 4, '#e9dfb8') +
      circ(x + w - 13, y + h - 5, 4, '#e9dfb8')
    );
  },
  van: (o) => {
    const [x, y, w, h] = box(o);
    return (
      slab(o, '#d3d6d8', 12) +
      rect(x + w - 44, y + 6, 24, h - 12, '#151b24', 6) +
      rect(x + 10, y + 8, w - 66, h - 16, '#bfc3c6', 3) +
      circ(x + w - 6, y + 16, 4, '#e9dfb8') +
      circ(x + w - 6, y + h - 16, 4, '#e9dfb8')
    );
  },
  forklift: (o) => {
    const [x, y, w, h] = box(o, 5);
    return (
      rect(x + 3, y + 5, w, h, '#0000003a', 6) +
      rect(x, y, w * 0.68, h, '#d9a32b', 7) +
      rect(x + w * 0.18, y + 5, w * 0.3, h - 10, '#23282d', 3) +
      path(
        w >= h
          ? `M${x + w * 0.68} ${y + 6}h${w * 0.3}M${x + w * 0.68} ${y + h - 6}h${w * 0.3}`
          : `M${x + 6} ${y + h * 0.68}v${h * 0.3}M${x + w - 6} ${y + h * 0.68}v${h * 0.3}`,
        '#8b9298',
        5,
      )
    );
  },
  // A leg of the crane, bolted to its wheels
  craneleg: (o) => {
    const [x, y, w, h] = box(o, 4);
    return (
      slab(o, '#8a4b32', 4, 4) +
      rect(x + 8, y + 8, w - 16, h - 16, '#a85c3c', 3) +
      path(`M${x + 8} ${y + 8}l${w - 16} ${h - 16}M${x + w - 8} ${y + 8}l${16 - w} ${h - 16}`, '#6d3a26', 4)
    );
  },
  car: (o) => {
    const [x, y, w, h] = box(o);
    // Parked nose up, usually in a row, so neighbours differ in colour
    if (h > w)
      return (
        slab(o, ['#2f3a4a', '#4c3337', '#5a6066', '#33443c'][((o.x / 3) | 0) % 4], 20) +
        rect(x + 6, y + h * 0.25, w - 12, h * 0.55, '#151b24', 9) +
        rect(x + 9, y + h * 0.38, w - 18, h * 0.3, '#3d4a5d', 5) +
        circ(x + 16, y + 8, 5, '#e9dfb8') +
        circ(x + w - 16, y + 8, 5, '#e9dfb8')
      );
    return (
      slab(o, '#2f3a4a', 20) +
      rect(x + w * 0.2, y + 6, w * 0.55, h - 12, '#151b24', 9) +
      rect(x + w * 0.32, y + 9, w * 0.3, h - 18, '#3d4a5d', 5) +
      circ(x + 8, y + 16, 5, '#e9dfb8') +
      circ(x + 8, y + h - 16, 5, '#e9dfb8')
    );
  },
};
// ---- Things that only tell a story
const chair = (down = false) =>
  rect(-12, -11, 24, 22, down ? '#8a7150' : '#94795a', 4) + rect(-14, -12, 6, 24, '#6d583f', 3);
const DECOR: Record<string, (w: number, h: number) => string> = {
  water: (w, h) =>
    rect(-w / 2, -h / 2, w, h, '#14283a') +
    path(
      Array.from(
        { length: Math.floor(w / 46) },
        (_, i) => `M${-w / 2 + i * 46 + 8} ${((i % 3) - 1) * 16}q9 -6 18 0t18 0`,
      ).join(''),
      '#4c7590',
      2,
    ) +
    rect(-w / 2, h / 2 - 7, w, 7, '#8b9298'),
  bollard: () => circ(2, 3, 10, '#00000040') + circ(0, 0, 10, '#23282d') + circ(0, 0, 5, '#d9a32b'),
  // Painted along the middle of a lane
  lanemark: (w) => path(`M${-w / 2} 0h${w}`, '#d9a32b', 3, 'stroke-dasharray="26 18" opacity=".65"'),
  // The beams of the crane, high overhead: only their outline is drawn
  gantry: (w, h) =>
    rect(-w / 2 + 40, -h / 2 + 30, w - 80, 20, '#a85c3c', 3, 'opacity=".45"') +
    rect(-w / 2 + 40, h / 2 - 50, w - 80, 20, '#a85c3c', 3, 'opacity=".45"') +
    rect(-12, -h / 2 + 30, 24, h - 60, '#a85c3c', 3, 'opacity=".35"'),
  // Painted lines between parking bays that are 3 tiles wide, the first in the middle of the first tile
  bays: (w, h) =>
    path(
      Array.from({ length: Math.ceil(w / C / 3) }, (_, i) => `M${-w / 2 + (i * 3 + 0.5) * C} ${-h / 2}v${h}`).join(''),
      '#c9ced1',
      3,
    ),
  rug: (w, h) =>
    rect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, '#a7898a', 3, 'opacity=".55"') +
    rect(-w / 2 + 13, -h / 2 + 13, w - 26, h - 26, 'none', 2, 'stroke="#f0e2d6" stroke-width="2" opacity=".5"'),
  tv: (w, h) => rect(4, -44, 7, 88, '#0b0d10', 2) + `<path class="tv" d="M11 -40L150 -78V78L11 40Z" fill="url(#tvg)"/>`,
  toys: () =>
    rect(-14, -4, 10, 10, '#d9574a', 1) +
    rect(-2, -13, 10, 10, '#e4b343', 1) +
    rect(3, 4, 10, 10, '#4d82c4', 1) +
    circ(-9, -13, 4, '#5aa27a'),
  cushion: () => rect(-11, -11, 22, 22, '#c98f5d', 6),
  frames: () =>
    rect(-15, -17, 11, 9, '#5a4632') +
    rect(-13, -15, 7, 5, '#d9d2c2') +
    rect(2, -17, 13, 9, '#5a4632') +
    rect(4, -15, 9, 5, '#cfc7b4'),
  framedown: () =>
    rect(-9, -7, 18, 14, '#5a4632', 1) + rect(-6, -4, 12, 8, '#d9d2c2') + path('M-5 3L1 -2L6 4', '#fff', 1),
  dinner: () =>
    [
      [-42, -16],
      [-42, 18],
      [0, -24],
      [42, -16],
      [42, 18],
      [0, 24],
    ]
      .map(([x, y]) => circ(x, y, 8, '#f3f1ea') + circ(x, y, 5, '#e2ddd0'))
      .join('') +
    circ(0, 0, 13, '#f4e9ee') +
    circ(0, 0, 10, '#e8a9bd') +
    [
      [-4, -3],
      [3, -4],
      [0, 4],
    ]
      .map(([x, y]) => rect(x - 1, y - 3, 2, 6, '#fff'))
      .join(''),
  balloons: () =>
    circ(-7, -6, 9, '#d9574a') +
    circ(8, -9, 9, '#e4b343') +
    circ(3, 6, 9, '#4d82c4') +
    circ(-9, -8, 2.5, '#ffffff90') +
    circ(6, -11, 2.5, '#ffffff90'),
  chair: () => chair(),
  chairdown: () => chair(true) + path('M-12 11l-6 8M12 11l6 8', '#6d583f', 4),
  glass: () =>
    ['M-14 4l7 -5l2 6z', 'M2 -9l8 3l-6 5z', 'M8 9l7 -2l-3 7z', 'M-6 -13l4 2l-5 4z', 'M-3 9l5 1l-4 4z']
      .map((d) => `<path d="${d}" fill="#eef7fa" stroke="#8fa9b3" stroke-width="1"/>`)
      .join(''),
  sink: () => rect(-13, -9, 26, 18, '#dfe3e5', 5) + circ(0, 0, 3, '#7d858b'),
  hob: () =>
    [
      [-7, -7],
      [7, -7],
      [-7, 7],
      [7, 7],
    ]
      .map(([x, y]) => circ(x, y, 5, '#24272c'))
      .join(''),
  mug: () => circ(0, 0, 5, '#f3f1ea') + circ(0, 0, 3, '#5b3c28'),
  mud: () =>
    [
      [-6, 13],
      [5, 5],
      [-6, -4],
      [5, -13],
    ]
      .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="5.5" fill="#6b5236" opacity=".6"/>`)
      .join(''),
  washer: () => circ(0, 0, 11, '#5b6167') + circ(0, 0, 8, '#a9c0c8'),
  basket: () => rect(-11, -9, 22, 18, '#c2a878', 5) + rect(-8, -6, 16, 12, '#eceae2', 3),
  phone: () =>
    rect(-9, -7, 13, 13, '#22252a', 2) + path('M4 0q9 4 6 12t10 9', '#22252a', 2) + rect(14, 18, 16, 6, '#22252a', 3),
  coats: () =>
    rect(-14, -14, 9, 24, '#3f5b52', 4) + rect(-4, -14, 9, 22, '#7a4a42', 4) + rect(6, -14, 8, 24, '#3c4660', 4),
  mat: () =>
    rect(-16, -6, 32, 20, '#6f5f49', 2) + rect(-13, -3, 26, 14, 'none', 1, 'stroke="#a8957a" stroke-width="1.5"'),
  shoes: () => rect(-9, -8, 7, 15, '#4a3a2d', 3) + rect(1, -6, 7, 15, '#4a3a2d', 3),
  papers: (w) =>
    [
      [-10, -5, 12],
      [4, 3, -20],
      [14, -8, 40],
      [-18, 6, -8],
    ]
      .slice(0, w > 40 ? 4 : 2)
      .map(
        ([x, y, a]) =>
          `<rect x="${x - 6}" y="${y - 8}" width="12" height="16" fill="#f7f5ee" stroke="#c9c1b0" transform="rotate(${a} ${x} ${y})"/>`,
      )
      .join(''),
  laptop: () => rect(-12, -2, 24, 13, '#2b2f35', 2) + rect(-12, -14, 24, 11, '#a8d0ff', 1),
  tools: () => path('M-26 -4h16M-4 6h20', '#d7dade', 4) + rect(-12, -7, 7, 7, '#b0483c'),
  oil: () => `<ellipse rx="13" ry="8" fill="#2b2d31" opacity=".5"/>`,
  // A cardboard figure from an exercise, flat on the floor so that nobody takes it for a person
  dummy: () =>
    rect(-9, -5, 18, 21, '#c9a878', 3) +
    circ(0, -11, 6, '#c9a878') +
    circ(0, 4, 5, 'none', 'stroke="#7a5a38" stroke-width="1.5"') +
    circ(0, 4, 1.8, '#b0483c'),
  // Tape on the floor where a wall is meant to be
  tape: (w) => path(`M${-w / 2 + 4} 0h${w - 8}`, '#e4b343', 4, 'stroke-dasharray="11 6" opacity=".8"'),
  bush: () =>
    [
      [-8, -5, 10],
      [7, -7, 9],
      [0, 6, 11],
      [-2, -2, 8],
    ]
      .map(([x, y, r], i) => circ(x, y, r, i % 2 ? '#4a7350' : '#38593f'))
      .join(''),
  puddle: (w) =>
    `<ellipse rx="${w / 2 - 6}" ry="12" fill="#5c7f99" opacity=".35"/><ellipse cx="-4" cy="-2" rx="${w / 3 - 5}" ry="6" fill="#b9d3e4" opacity=".3"/>`,
  washing: (w) =>
    path(`M${-w / 2 + 4} -8H${w / 2 - 4}`, '#d7dade', 1.5) +
    ['#8fb2b8', '#c98f5d', '#e9e6dc', '#7a4a42'].map((c, i) => rect(-w / 2 + 12 + i * 26, -8, 18, 22, c, 2)).join(''),
  poster: () => rect(-13, -17, 26, 8, '#d7dfe0', 1) + rect(-10, -15, 9, 4, '#4fa587') + rect(1, -15, 9, 3, '#9aa6aa'),
  plant: () =>
    circ(0, 0, 9, '#7a5a44') +
    [0, 60, 120, 180, 240, 300]
      .map((a) => `<ellipse cx="9" rx="9" ry="4" fill="${a % 120 ? '#4d7a55' : '#3e6547'}" transform="rotate(${a})"/>`)
      .join(''),
  monitor: () =>
    rect(-13, -12, 26, 6, '#1d2126', 2) + rect(-11, -6, 22, 3, '#9ed0ff', 1) + rect(-10, 3, 20, 8, '#d5d9db', 2),
  heartline: () => rect(-14, -11, 28, 20, '#14191d', 3) + path('M-11 0h7l3 -6l4 11l3 -5h6', '#5fe08c', 2),
  lightbox: () =>
    circ(0, 0, 32, 'url(#lampg)') +
    rect(-14, -15, 28, 16, '#eaf6ff', 1) +
    path('M-6 -12v10M0 -13v11M6 -12v10', '#5d7487', 2),
  gloves: () =>
    [
      [-7, -4],
      [5, 5],
      [8, -8],
    ]
      .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3.5" fill="#7fb4cf"/>`)
      .join(''),
  blood: () =>
    '<g fill="#7d2a26" opacity=".7"><ellipse cx="2" cy="3" rx="9" ry="6"/><circle cx="-9" cy="-4" r="3"/><circle cx="12" cy="-7" r="2.5"/><circle cx="-5" cy="-12" r="2"/></g>',
  pills: () =>
    ['#f3f1ea', '#d9574a', '#f3f1ea', '#e4b343', '#8fc0d4', '#f3f1ea', '#d9574a']
      .map((c, i) => circ(((i * 11) % 28) - 14, ((i * 17) % 24) - 12, 2.6, c, 'stroke="#00000030"'))
      .join('') + rect(-3, -4, 9, 14, '#e6ded0', 2),
  holdall: () =>
    rect(-15, -9, 30, 19, '#27323a', 6) +
    path('M-7 -9q7 -9 14 0M-15 0h30', '#4d5f6b', 2.5) +
    rect(-6, -5, 7, 9, '#f3f1ea', 1),
  exit: () => rect(-15, -17, 30, 9, '#1c7a4c', 2) + path('M-9 -12.5h15M2 -15.5l4 3l-4 3', '#e9fff2', 1.5),
  pipes: () => path('M-38 -6h76M-38 6h50v14', '#9a6b4a', 5),
  dinnerbox: () => rect(-9, -6, 18, 13, '#4d82c4', 3) + rect(-6, -3, 12, 7, '#e9e2cf', 1),
  phonedown: () =>
    rect(-10, -8, 14, 13, '#22252a', 2) +
    path('M4 -2q12 0 6 10t-10 5', '#22252a', 2) +
    rect(-12, 11, 16, 6, '#22252a', 3),
  bread: () =>
    rect(-14, -11, 28, 23, '#6d8a5b', 3) + [-7, 0, 7].map((x) => rect(x - 3, -8, 6, 17, '#cfa063', 3)).join(''),
  till: () =>
    rect(-12, -11, 24, 21, '#23272d', 3) +
    rect(-9, -8, 18, 6, '#8df0b0', 1) +
    [-6, 0, 6].map((x) => circ(x, 4, 2, '#9aa0a8')).join(''),
  sweets: (w) =>
    Array.from({ length: 6 }, (_, i) =>
      circ(-w / 2 + 14 + i * ((w - 28) / 5), 0, 5, ['#d9574a', '#e4b343', '#5aa27a'][i % 3]),
    ).join(''),
  news: () =>
    rect(-12, -10, 20, 15, '#e9e6dc') +
    rect(-8, -5, 20, 15, '#f7f5ee', 0, 'stroke="#c9c1b0"') +
    path('M-5 -1h14M-5 3h14', '#8d8d8d', 1.5),
  bottles: () =>
    circ(-6, -5, 4, '#4e7a58') + circ(4, -7, 4, '#7a5a34') + `<ellipse cx="3" cy="7" rx="9" ry="3.5" fill="#4e7a58"/>`,
  tins: () =>
    circ(-6, 5, 5, '#8d5148') +
    circ(5, 7, 5, '#a98d52') +
    circ(2, -6, 5, '#54708a') +
    circ(-6, 5, 3, '#c9c6bd') +
    circ(2, -6, 3, '#c9c6bd'),
  bike: () =>
    circ(0, -11, 7, 'none', 'stroke="#2b2f35" stroke-width="2.5"') +
    circ(0, 10, 7, 'none', 'stroke="#2b2f35" stroke-width="2.5"') +
    path('M0 -11L5 0L0 10', '#b0483c', 3),
  suitcase: () =>
    rect(-15, -12, 30, 24, '#7b4e3a', 3) +
    rect(-12, -9, 24, 18, '#d8cbb4', 2) +
    rect(-9, -6, 9, 9, '#6d86a8', 2) +
    rect(2, -4, 8, 11, '#b7726a', 2),
  lamp: () => circ(0, 0, 30, 'url(#lampg)') + circ(0, 0, 9, '#fff0c4') + circ(0, 0, 4, '#e8c777'),
  towel: () => rect(-10, -7, 20, 14, '#8fb2b8', 3),
  tapdrip: () => rect(-13, -12, 26, 17, '#f4f5f4', 6) + circ(0, -3, 3, '#8fa9b3'),
  nightlight: () => circ(0, 0, 34, 'url(#lampg)') + circ(-12, 0, 4, '#ffd98a'),
  teddy: () =>
    circ(0, 3, 7, '#9a7148') +
    circ(0, -6, 5.5, '#a87d52') +
    circ(-5, -10, 2.5, '#9a7148') +
    circ(5, -10, 2.5, '#9a7148'),
  vinyl: () =>
    circ(0, -2, 13, '#0b0c0f') +
    circ(0, -2, 9, 'none', 'stroke="#2b2e37" stroke-width="1.5"') +
    circ(0, -2, 4, '#ff4fa0') +
    path('M13 -14L5 -3', '#d6d8dc', 2),
  cables: (w) => path(`M${-w / 2 + 6} 6q${w / 4} -22 ${w / 2 - 8} -4t${w / 2 - 6} 0`, '#0d0f13', 3),
  streamers: () =>
    ['#ff4fa0', '#3fd0e0', '#ffd23f']
      .map((c, i) => path(`M${-26 + i * 9} ${-9 + i * 8}q8 -9 15 0t15 0t12 -3`, c, 2.5, 'opacity=".8"'))
      .join('') +
    Array.from({ length: 9 }, (_, i) =>
      rect(
        ((i * 23) % 64) - 32,
        ((i * 17) % 30) - 15,
        4,
        3,
        ['#ffd23f', '#3fd0e0', '#ff4fa0'][i % 3],
        0,
        'opacity=".8"',
      ),
    ).join(''),
  heels: () => `<path d="M-10 -9q6 -3 7 5l1 9h-6zM4 -4q7 -2 6 6l-2 9h-5z" fill="#c23b5a"/>`,
  handbag: () => rect(-9, -4, 18, 13, '#b98a3a', 3) + path('M-5 -4q5 -10 10 0', '#8a6428', 2),
  phonelit: () =>
    circ(0, 0, 17, '#8fc4ff', 'opacity=".18"') + rect(-4, -7, 8, 14, '#14161b', 2) + rect(-3, -5, 6, 10, '#a8d8ff', 1),
  taps: () => rect(-13, -3, 26, 6, '#d6b25a', 2) + [-8, 0, 8].map((x) => circ(x, 0, 3.5, '#6d5320')).join(''),
  cocktail: () =>
    circ(-5, 2, 5, '#e9f2f3') + circ(-5, 2, 3.5, '#ff8a4c') + circ(7, -5, 5, '#e9f2f3') + circ(7, -5, 3.5, '#7fd6a0'),
  stool: () => circ(1, 3, 10, '#0000002e') + circ(0, 0, 10, '#2a2c35') + circ(0, 0, 7, '#8a3d5c'),
  stooldown: () => rect(-3, -2, 22, 4, '#8a8f99', 2) + circ(-5, 0, 9, '#8a3d5c'),
  bulbs: (w) =>
    rect(-w / 2 + 8, -18, w - 16, 6, '#cfd8dc', 1) +
    Array.from({ length: 6 }, (_, i) => circ(-w / 2 + 14 + (i * (w - 28)) / 5, -9, 4, '#ffe9a8')).join(''),
  rope: (_w, h) =>
    path(`M0 ${-h / 2 + 10}q10 ${h / 4} 0 ${h / 2 - 10}t0 ${h / 2 - 10}`, '#8d2a3e', 4) +
    [-h / 2 + 10, 0, h / 2 - 10].map((y) => circ(0, y, 5, '#d6b25a')).join(''),
  tickets: () => rect(-12, -5, 10, 7, '#f3f1ea') + rect(0, -2, 10, 7, '#e8a9bd') + rect(-6, 4, 10, 7, '#f3f1ea'),
  keg: () =>
    circ(1, 4, 14, '#0000002e') + circ(0, 0, 14, '#9aa3a8') + circ(0, 0, 10, '#c3cacd') + circ(0, 0, 3, '#5b6167'),
  butts: () => circ(0, 0, 8, '#4b5055') + path('M-4 -2l6 2M0 4l5 -3', '#f3f1ea', 2.5),
  bucket: () => circ(0, 0, 12, '#c3cacd') + circ(0, 0, 9, '#dff1f6') + rect(-3, -13, 6, 18, '#3e6547', 3),
  drill: () =>
    rect(-13, -7, 20, 14, '#c9a24a', 3) +
    rect(-9, 5, 8, 11, '#2b2f35', 2) +
    path('M7 0h9', '#9aa3a8', 5) +
    path('M16 0h8', '#d7dade', 2.5),
  safeopen: () =>
    rect(-14, -10, 24, 22, '#3c444c', 2) + rect(-10, -6, 16, 14, '#14161b', 1) + rect(11, -12, 4, 24, '#6d7883', 1),
  cash: (w) =>
    Array.from(
      { length: w > 40 ? 8 : 4 },
      (_, i) =>
        `<rect x="-6" y="-3.5" width="12" height="7" fill="${i % 2 ? '#7fa87a' : '#93bb8c'}" stroke="#4d7a55" transform="translate(${((i * 29) % (w - 20)) - w / 2 + 10} ${((i * 13) % 24) - 12}) rotate(${i * 47})"/>`,
    ).join(''),
  faders: () =>
    rect(-17, -11, 34, 22, '#15171d', 2) +
    [-12, -6, 0, 6, 12]
      .map(
        (x, i) =>
          path(`M${x} -7v14`, '#4a4e5b', 2) + rect(x - 2, -6 + ((i * 5) % 11), 4, 3, ['#ff4fa0', '#3fd0e0'][i % 2]),
      )
      .join(''),
  embers: () =>
    circ(0, 0, 60, 'url(#lampg)') +
    circ(0, 0, 11, '#ff7a2c') +
    circ(-3, 2, 6, '#ffc65c') +
    path('M-9 5l18 -8M-8 -5l17 9', '#3a2316', 4),
  antlers: () =>
    path('M0 -8q-9 -2 -13 -11M-6 -10l-1 -8M0 -8q9 -2 13 -11M6 -10l1 -8', '#e6d8b8', 2.5) + circ(0, -9, 4, '#6d4a30'),
  snowprints: () =>
    [
      [-6, 13],
      [5, 5],
      [-6, -4],
      [5, -13],
    ]
      .map(
        ([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.5" ry="6" fill="#eef4f8" stroke="#9fb1bf" stroke-width="1"/>`,
      )
      .join(''),
  blanket: () =>
    rect(-14, -11, 28, 22, '#8a3b38', 4) +
    path('M-14 -3h28M-14 5h28M-5 -11v22M5 -11v22', '#d8c79a', 1.5, 'opacity=".7"'),
  books: () => rect(-10, -4, 14, 10, '#54708a', 1) + rect(-6, -9, 14, 10, '#a65f52', 1),
  keys: (w) => rect(-w / 2 + 10, 4, w - 20, 9, '#00000030'),
  plates: (w) =>
    [-0.36, -0.12, 0.12, 0.36]
      .flatMap((i) => [-9, 9].map((y) => circ(i * w, y, 6.5, '#f3f1ea') + circ(i * w, y, 4, '#dcd5c5')))
      .join(''),
  balls: () =>
    [
      ['#d9574a', -30, 9],
      ['#e4b343', 10, -12],
      ['#f3f1ea', 38, 6],
      ['#4d82c4', -8, 14],
      ['#14161b', 24, 16],
      ['#d9574a', -44, -12],
    ]
      .map(([c, x, y]) => circ(+x, +y, 4.5, String(c)))
      .join(''),
  cue: () => path('M-30 0h60', '#c79c68', 3) + path('M-30 0h16', '#3a2316', 4),
  rifles: () =>
    path('M-50 -4h40M12 -4h26', '#1b1d20', 4) +
    path('M-50 -4h13M12 -4h9', '#7a5434', 6) +
    path('M-50 8h100', '#5b4733', 1.5),
  shells: () =>
    Array.from({ length: 7 }, (_, i) =>
      rect(((i * 19) % 56) - 28, ((i * 11) % 20) - 10, 4, 8, i % 3 ? '#b0483c' : '#c9a24a', 1),
    ).join(''),
  skis: () => path('M-10 -16v32M-4 -16v32', '#b0483c', 4) + path('M6 -16v32M12 -16v32', '#4d82c4', 4),
  cards: () =>
    Array.from(
      { length: 8 },
      (_, i) =>
        `<rect x="-4" y="-6" width="8" height="12" rx="1" fill="${i % 3 ? '#f7f5ee' : '#a65f52'}" stroke="#c9c1b0" transform="translate(${(i % 4) * 16 - 24} ${i > 3 ? 9 : -9}) rotate(${i * 31})"/>`,
    ).join(''),
  clothes: () =>
    `<path d="M-13 -6q9 -9 16 0t9 8q-8 8 -17 5t-8 -13z" fill="#5c6680"/>` + rect(1, 4, 11, 7, '#a65f52', 3),
};

const TONE: Record<Surface, string> = {
  w: '#ddd6c8',
  t: '#d9dad5',
  g: '#c6c5bf',
  c: '#d8d2ca',
  d: '#8a85a4',
  p: '#a5849a',
  r: '#7d8387',
  n: '#dfe8f0',
  x: '#6f7a80',
};
/** The colour of open ground, which runs on past the edge of the map. */
export const ground = () => TONE[D.ground || 'x'];
const surface = (p: Tile): Surface => (E.zone(p) === 'Outside' ? D.ground || 'x' : D.surfaces[E.zone(p)!] || 'w');
const onPath = (x: number, y: number) => D.paths.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);
/** The floor below, seen dimly through an opening, with a rail round the edge. */
const below = () =>
  M.VOID.map(([x, y, w, h], i) => {
    let g = '';
    for (let b = y; b < y + h; b++)
      for (let a = x; a < x + w; a++) g += rect(a * C, b * C, C + 0.5, C + 0.5, TONE[surface({ f: 0, x: a, y: b })]);
    for (const o of M.FURNITURE)
      if (!o.f && o.x < x + w && o.x + o.w > x && o.y < y + h && o.y + o.h > y) g += FURN[o.kind](o);
    const edge = [x * C, y * C, w * C, h * C] as const;
    return `<clipPath id="void${i}">${rect(...edge, '#000')}</clipPath><g clip-path="url(#void${i})">${g}${rect(...edge, '#0b0c12', 0, 'opacity=".38"')}</g>${rect(...edge, 'none', 2, 'stroke="#15171c" stroke-width="9"')}${rect(...edge, 'none', 2, 'stroke="#b9a06a" stroke-width="3.5"')}`;
  }).join('');
export function floor(f: number) {
  let g = '',
    lines = '',
    wall = '',
    roof = '',
    eaves = '',
    shade = '';
  for (let y = 0; y < M.H; y++)
    for (let x = 0; x < M.W; x++) {
      const c = M.cell(f, x, y),
        X = x * C,
        Y = y * C;
      if (c === ' ') {
        // The roof of a wider floor below
        if (f && !M.BASEMENT && M.inside(0, x, y)) {
          roof += `M${X} ${Y}h${C}v${C}h-${C}z`;
          if (!M.inside(0, x, y + 1)) eaves += `M${X} ${Y + C - 5}h${C}v5h-${C}z`;
        }
        continue;
      }
      if (c === '#') {
        wall += `M${X} ${Y}h${C}v${C}h-${C}z`;
        if (y + 1 < M.H && !'# '.includes(M.cell(f, x, y + 1)) && M.cell(f, x, y + 1) !== ',')
          shade += `M${X} ${Y + C}h${C}v9h-${C}z`;
        continue;
      }
      if (c === 'o') {
        if (!M.hole(x, y)) g += rect(X, Y, C, C, '#0a0b0d');
        continue;
      }
      const k = 'DA'.includes(c) ? 'step' : surface({ f, x, y });
      g += rect(
        X,
        Y,
        C + 0.5,
        C + 0.5,
        k === 'step'
          ? '#c9c1b0'
          : k === 'x' && onPath(x, y)
            ? '#99a0a3'
            : k === 'n' && onPath(x, y) && E.zone({ f, x, y }) === 'Outside'
              ? '#c3d0dc'
              : TONE[k],
      );
      lines += `M${X} ${Y}h${C}M${X} ${Y}v${C}`;
      if (k === 'd' && (x * 5 + y * 3) % 7 < 2)
        g += rect(X + 4, Y + 4, C - 8, C - 8, ['#d070b4', '#5fbfd4', '#9a86f0'][(x + y) % 3], 3, 'opacity=".45"');
      if (k === 'w')
        lines += `M${X} ${Y + 13}h${C}M${X} ${Y + 26}h${C}M${X + ((y * 17 + x * 23) % 34)} ${Y + ((x + y) % 3) * 13}v13`;
    }
  g =
    `<path d="${roof}" fill="${D.ground === 'n' ? '#9fb0c0' : '#23282d'}"/><path d="${roof}" fill="url(#roof)"${D.ground === 'n' ? ' opacity=".25"' : ''}/><path d="${eaves}" fill="#0c0e11"/>` +
    g;
  if (f && M.VOID.length) g += below();
  g += `<path d="${lines}" stroke="#00000017" fill="none"/>`;
  for (const [k, kind, x, y, w, h, a = 0] of D.decor) if (k === f && kind === 'rug') g += decor(kind, x, y, w, h, a);
  // Knocked through a wall by hand: broken edges, and what fell out of them
  for (const d of M.DOORS)
    if (d.f === f && D.holes?.includes(d.name)) {
      const v = M.sides(d)[0].x === d.x,
        jag =
          'M-20 -22L-9 -20L-13 -11L-6 -3L-12 5L-8 13L-14 22L-20 22zM20 -22L10 -21L14 -12L7 -5L13 3L8 12L12 22L20 22z';
      g += `<g transform="translate(${d.x * C + 20},${d.y * C + 20})${v ? '' : ' rotate(90)'}"><path d="${jag}" fill="${D.light.wall}"/>${[
        [-2, -14, 5],
        [3, 9, 6],
        [-4, 25, 4],
        [6, -26, 5],
        [1, 1, 3],
      ]
        .map(([a, b, r], i) => rect(a, b, r * 1.5, r, i % 2 ? '#8d8a83' : '#a7a298', 1))
        .join('')}</g>`;
    }
  for (const s of M.STAIRS) {
    const rows = f ? s.high : s.low,
      x = s.x[0] * C,
      w = s.x.length * C,
      y0 = Math.min(...rows) * C,
      h = rows.length * C;
    g += rect(x, y0, w, h, '#c4b79f');
    for (let i = 0; i < 6; i++)
      g += rect(x, y0 + (i * h) / 6, w, 3, '#00000030') + rect(x, y0 + (i * h) / 6 + 3, w, 2, '#ffffff40');
    const up = s.up < 0 !== !!f,
      cx = x + w / 2,
      a = up ? y0 + 12 : y0 + h - 12,
      b = up ? y0 + h - 12 : y0 + 12,
      k = up ? 10 : -10;
    g += path(`M${cx} ${b}V${a}M${cx - 9} ${a + k}L${cx} ${a}L${cx + 9} ${a + k}`, '#3b3a37', 4);
    if (f)
      g +=
        rect(x, Math.min(...s.low) * C, w, h, '#0a0b0d') +
        path(s.low.map((y) => `M${x + 4} ${y * C + 20}h${w - 8}`).join(''), '#2c2f34', 2);
  }
  g += `<path d="${shade}" fill="#00000030"/>`;
  for (const o of M.FURNITURE) if (o.f === f) g += FURN[o.kind](o);
  for (const [k, kind, x, y, w, h, a = 0] of D.decor) if (k === f && kind !== 'rug') g += decor(kind, x, y, w, h, a, f);
  let paint = '';
  for (const [k, x, y, w, h, colour] of D.painted || [])
    if (k === f)
      for (let b = y; b < y + h; b++)
        for (let a = x; a < x + w; a++)
          if (M.cell(f, a, b) === '#') paint += rect(a * C, b * C, C + 0.5, C + 0.5, colour);
  return { floor: g, wall: `<path d="${wall}" fill="${D.light.wall}"/>` + paint + panes(f) };
}
/** The mark of someone who looks in from outside: an eye and their name. x and y in tiles. */
export const watcher = (w: { name: string; area?: [number, number, number, number] }, x: number, y: number) =>
  (w.area
    ? rect(
        w.area[0] * C + 2,
        w.area[1] * C + 2,
        w.area[2] * C - 4,
        w.area[3] * C - 4,
        'none',
        6,
        'stroke="#dfe5ea" stroke-width="2" stroke-dasharray="4 10" opacity=".45"',
      )
    : '') +
  `<g transform="translate(${x * C},${y * C})">${path('M-13 0q13 -14 26 0q-13 14 -26 0z', '#dfe5ea', 2.5)}${circ(0, 0, 4.5, '#dfe5ea')}<text x="20" y="5" font-size="15" font-weight="700" fill="#dfe5ea" stroke="#0c0d0f" stroke-width="5" paint-order="stroke">${w.name}</text></g>`;
/** Glass in the outside walls, for the maps where someone looks in. */
const panes = (f: number) =>
  M.WINDOWS.filter(([k]) => k === f)
    .map(([, x, y]) => {
      const across = M.wall(f, x - 1, y) && M.wall(f, x + 1, y),
        [w, h] = across ? [C, 12] : [12, C];
      return (
        rect(x * C + (C - w) / 2, y * C + (C - h) / 2, w, h, '#8fc0d4', 0, 'opacity=".75"') +
        rect(x * C + (C - w) / 2 + 3, y * C + (C - h) / 2 + 3, w - 6, h - 6, '#d5ecf5', 1, 'opacity=".6"')
      );
    })
    .join('');
// data-z: the room it belongs to. It shows once the team has seen into that room.
const decor = (k: string, x: number, y: number, w: number, h: number, a: number, f?: number) =>
  `<g ${f === undefined ? '' : `data-z="${M.room({ f, x, y })}"`} transform="translate(${(x + w / 2) * C},${(y + h / 2) * C})${a ? ` rotate(${a})` : ''}">${DECOR[k](w * C, h * C)}</g>`;
/** Where each room's name stands: where the map's story puts it, or the middle of the room. */
export const labels = (): [room: string, x: number, y: number][] =>
  [...new Set(M.ROOMS.map(([, name]) => name))].map((name) => {
    const [, , x, y, w, h] = M.ROOMS.find((r) => r[1] === name)!;
    return [name, ...(D.labels[name] || [x + w / 2, y + h / 2 + 0.15])];
  });

// ---- People
const text = (y: number, t: string, s = 14) =>
  `<text y="${y}" text-anchor="middle" font-size="${s}" font-weight="700" fill="#fff" stroke="#0c0d0f" stroke-width="4" paint-order="stroke">${t}</text>`;
const COL: Record<Unit, string> = { lead: '#f5f5f2', blue: '#1f63e0', green: '#0c7f5c' };
const GUN: Record<WeaponId, [x: number, length: number, thickness: number]> = {
  rifle: [6, 26, 5],
  smg: [6, 18, 6],
  shotgun: [6, 25, 7],
  pistol: [9, 11, 5],
  beanbag: [6, 25, 7],
  pepperball: [6, 21, 6],
  breachgun: [6, 17, 8],
  quietsmg: [6, 18, 6],
};
const gun = (w: WeaponId) => {
  const [x, l, t] = GUN[w];
  // Guns that never wound are marked, so that nobody mistakes them: orange for beanbags, a red ball hopper for pepper
  return (
    rect(x, 7, l, t, '#08090a', 1) +
    (w === 'beanbag' ? rect(x + 11, 7, 8, t, '#f08c2e', 1) : w === 'pepperball' ? circ(x + 9, 10, 5, '#d9473a') : '') +
    // The suppressor
    (w === 'quietsmg' ? rect(x + l, 6, 11, 8, '#3a4048', 3) : '')
  );
};
/** A five-pointed star, r across: your own officer. */
const STAR = (r: number, fill: string) =>
  `<path fill="${fill}" d="${Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      q = i % 2 ? r * 0.45 : r;
    return (i ? 'L' : 'M') + (Math.cos(a) * q).toFixed(1) + ' ' + (Math.sin(a) * q).toFixed(1);
  }).join('')}z"/>`;
export const starBadge = () =>
  `<svg viewBox="-12 -12 24 24" width="20" height="20" aria-label="You">${STAR(11, '#0c0d0f')}</svg>`;
export function officer(
  o: Pick<OfficerFrame, 'hp' | 'max' | 'stun'>,
  el: Unit,
  mark: string,
  weapon: WeaponId,
  ring: string | false,
  uniform = '#24272c',
  /** A shield, held up in front or down at the side. */
  shield: 'up' | 'down' | '' = '',
) {
  if (o.hp <= 0)
    return (
      `<g opacity=".8"><ellipse rx="21" ry="11" fill="${uniform}"/>${circ(-6, 0, 12, COL[el], 'stroke="#0c0d0f" stroke-width="2"')}${path('M-10 -4l8 8M-2 -4l-8 8', el === 'lead' ? '#101215' : '#fff', 2.5)}</g>` +
      text(28, 'down')
    );
  return (
    (ring
      ? `<circle r="25" fill="none" stroke="#0c0d0f" stroke-width="7" opacity=".6"/><circle r="25" fill="none" stroke="${ring}" stroke-width="3.5"/>`
      : '') +
    `<g class="turn">${gun(weapon)}<ellipse cx="-2" rx="11" ry="20" fill="${uniform}"/>${rect(-13, -9, 8, 18, '#15171a', 3)}${shield === 'up' ? rect(19, -19, 7, 38, '#dfe5ea', 3, 'stroke="#0c0d0f" stroke-width="2"') + rect(20.5, -8, 4, 16, '#5d6a76', 1) : shield ? rect(-15, -25, 30, 6, '#aab2ba', 3, 'stroke="#0c0d0f" stroke-width="2"') : ''}</g>` +
    circ(0, 0, 14, COL[el], 'stroke="#0c0d0f" stroke-width="2"') +
    (el === 'lead'
      ? STAR(11, '#101215')
      : `<text y="5" text-anchor="middle" font-size="15" font-weight="800" letter-spacing="-.5" fill="#fff">${mark}</text>`) +
    (o.hp < o.max
      ? circ(15, -15, 7.5, '#ff5b45', 'stroke="#0c0d0f" stroke-width="2"') + path('M11.5 -15h7M15 -18.5v7', '#fff', 2.5)
      : '') +
    (o.stun ? text(-24, 'stunned') : '')
  );
}
const WORD: Record<Look, string> = {
  armed: 'armed',
  aim: 'aiming',
  threat: 'threatening hostage',
  up: 'hands up',
  fake: 'hands up?',
  stunned: 'stunned',
  cuffed: 'arrested',
  down: 'down',
  checked: 'secured',
  scared: 'hostage',
  wounded: 'wounded',
  comply: 'hostage',
  panic: 'running',
  leaving: 'on the way out',
  secured: 'safe',
};
const skin = '#d9a27c';
/** Suspects are diamonds and hostages are circles, so that nobody has to tell red from purple. */
const HEAD = (c: string) =>
  `<rect x="-10.5" y="-10.5" width="21" height="21" rx="3.5" fill="${c}" stroke="#0c0d0f" stroke-width="2" transform="rotate(45)"/>`;
/** Beside a gun that is pointed at someone. */
const ALARM = `<g transform="translate(19,-19)"><path d="M0 -11L11 8H-11z" fill="#ff5b45" stroke="#0c0d0f" stroke-width="2.5" stroke-linejoin="round"/>${path('M0 -4.5v6', '#fff', 2.8)}${circ(0, 5, 1.6, '#fff')}</g>`;
export function person(l: Look, old: boolean, weapon: WeaponId, name = '') {
  const civ = ['scared', 'comply', 'panic', 'secured', 'wounded', 'leaving'].includes(l),
    gone = ['cuffed', 'checked'].includes(l),
    c = civ ? '#c79be8' : gone || l === 'down' ? '#8b8f96' : '#ff5b45';
  const arms = (
    {
      armed: gun(weapon),
      aim: path('M4 -10L17 0M4 10L17 0', skin, 5) + rect(14, -3, 16, 6, '#08090a', 1),
      threat: path('M4 -10L17 0M4 10L17 0', skin, 5) + rect(14, -3, 16, 6, '#08090a', 1),
      up: path('M2 -14L15 -19M2 14L15 19', skin, 6),
      fake: path('M2 -14L15 -19M0 14L-12 11', skin, 6),
      stunned: path('M0 -14L12 -8M0 14L12 8', skin, 6),
      cuffed: path('M-2 -14L-15 0L-2 14', skin, 5),
      scared: path('M2 -12L11 -4M2 12L11 4', skin, 5),
      wounded:
        path('M0 -12L9 -9M0 12L-9 9', skin, 5) +
        `<ellipse cx="-13" cy="5" rx="10" ry="7" fill="#7d2a26" opacity=".75"/>`,
      comply: path('M0 -12L-7 -6M0 12L-7 6', skin, 5),
      secured: '',
      panic: path('M2 -14L14 -14M-2 14L-14 14', skin, 5),
      leaving: '',
      checked: '',
      down: '',
    } satisfies Record<Look, string>
  )[l];
  return (
    `<g ${old ? 'opacity=".5"' : ''}><g class="turn">${arms}<ellipse rx="10" ry="19" fill="#24272c"/></g>${civ ? circ(0, 0, 12, c, 'stroke="#0c0d0f" stroke-width="2"') : HEAD(c)}${l === 'secured' || l === 'cuffed' || l === 'checked' ? path('M-5 0l4 4l7 -8', '#0c0d0f', 3) : ''}${l === 'aim' || l === 'threat' ? ALARM : ''}</g>` +
    text(32, old ? 'last seen' : WORD[l], 13) +
    (name ? text(48, name[0].toUpperCase() + name.slice(1), 13) : '')
  );
}
// state: 0 shut, 1 open, 2 charge set, 3 wedged, 4 with a sensor. swung: it opened during this turn
export function door(d: DoorInfo, st: DoorLook, sel: string | false | null, swung = false) {
  const v = M.sides(d)[0].x === d.x,
    x = d.x * C,
    y = d.y * C,
    out = d.kind === 'outside',
    steel = d.kind === 'steel';
  let g = '';
  const marks =
    st === 2
      ? rect(12, 11, 16, 18, '#ff5b45', 2)
      : st === 3
        ? `<path d="M6 28h12l-12 9zM34 28h-12l12 9z" fill="#ffb52e"/>`
        : st === 4
          ? circ(13, 20, 4, '#0c0d0f') +
            circ(13, 20, 2.2, '#7fe3ff') +
            `<path d="M7 9q6-5 12 0M7 31q6 5 12 0" fill="none" stroke="#7fe3ff" stroke-width="2.5" stroke-linecap="round"/>`
          : '';
  if (d.kind !== 'arch') {
    g =
      st === 1
        ? rect(0, -4, steel ? 9 : 6, 38, steel ? '#8fa6bb' : '#f2efe8', 1, swung ? 'class="swung"' : '')
        : steel
          ? rect(0, 9, C, 22, '#1b2129', 2) +
            rect(1.5, 10.5, C - 3, 19, '#8fa6bb', 2) +
            path('M4 15.5h32M4 24.5h32', '#5f7588', 2) +
            [6, 34].map((x) => circ(x, 20, 1.8, '#33424f')).join('') +
            circ(20, 20, 6, '#33424f') +
            circ(20, 20, 3.2, '#c9d6e2') +
            marks
          : rect(0, 14, C, 12, out ? '#e9d9a8' : '#f2efe8', 1) + circ(33, 20, 2.5, '#6d583f') + marks;
  }
  return (
    `<g transform="translate(${x + 20},${y + 20})${v ? '' : ' rotate(90)'} translate(-20,-20)">${g}</g>` +
    (sel ? target(d, sel) : '')
  );
}
/** Where the music can be cut: a note over the decks, struck through once it is off. */
export const note = (p: Tile, sign: 'music' | 'muted' | 'steel' | 'released') =>
  `<g transform="translate(${p.x * C + 20},${p.y * C - 14})" opacity="${sign === 'music' || sign === 'steel' ? 1 : 0.6}"><circle r="15" fill="#0c0d0f" opacity=".85"/><g transform="translate(-10,-10) scale(.83)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[sign]}"/></g></g>`;
/** Something the team has found: a bomb, or evidence. */
export const thing = (p: Tile, kind: 'bomb' | 'evidence', done: boolean) =>
  `<g transform="translate(${p.x * C + 20},${p.y * C + 20})" opacity="${done ? 0.6 : 1}"><circle r="15" fill="${kind === 'bomb' && !done ? '#ff5b45' : '#f3f3f0'}" stroke="#0c0d0f" stroke-width="2.5"/><g transform="translate(-10,-10) scale(.83)" fill="none" stroke="#0c0d0f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${done ? ICON.done : ICON[kind]}"/></g></g>`;
/** A thrown camera where it came to rest, and how far it can see at most. */
export const camera = (p: Tile) =>
  `<g transform="translate(${p.x * C + 20},${p.y * C + 20})">${circ(0, 0, 10, '#1c2127', 'stroke="#8fd8ff" stroke-width="2.5"')}${circ(0, 0, 4, '#8fd8ff')}${circ(0, 0, 16, 'none', 'stroke="#8fd8ff" stroke-width="1.5" stroke-dasharray="3 5" opacity=".7"')}</g>`;
/** A corner mirror held out from one tile over the next. */
export const mirror = (from: { x: number; y: number }, eye: Pose) => {
  const x = eye.x * C + 20,
    y = eye.y * C + 20,
    pole = `M${from.x * C + 20} ${from.y * C + 20}L${x} ${y}`;
  return `<g stroke-linecap="round"><path d="${pole}" stroke="#0c0d0f" stroke-width="7"/><path d="${pole}" stroke="#aab2ba" stroke-width="3"/><g transform="translate(${x},${y}) rotate(${(Math.atan2(eye.fy, eye.fx) * 180) / Math.PI})">${rect(-4, -12, 9, 24, '#0c0d0f', 4)}${rect(-1, -9, 4, 18, '#cfeaf5', 2)}</g></g>`;
};
/** The colour of light sticks: none of the teams', and not a warning either. */
export const STICK = '#c6ff3d';
/** A light stick on the floor. planned: not dropped yet. */
export const stick = (p: Tile, planned = false) =>
  `<g transform="translate(${p.x * C + 20},${p.y * C + 20}) rotate(${((p.x * 53 + p.y * 97) % 120) - 60})" stroke-linecap="round" opacity="${planned ? 0.45 : 1}"><path d="M-9 0H9" stroke="#0c0d0f" stroke-width="9"/><path d="M-9 0H9" stroke="${STICK}" stroke-width="5.5" ${planned ? 'stroke-dasharray="1 8.5"' : ''}/>${planned ? '' : '<path d="M-7 0H7" stroke="#fbffe6" stroke-width="2"/>'}</g>`;
// The spot an order is for, in the colour of whoever gets it, with a dark edge so it shows on pale floors
export const target = (p: Tile, colour: string) =>
  (
    [
      ['#0c0d0f', 7.5, 0.6],
      [colour, 4, 1],
    ] as const
  )
    .map(
      ([c, w, o]) =>
        `<rect x="${p.x * C - 3}" y="${p.y * C - 3}" width="${C + 6}" height="${C + 6}" rx="8" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`,
    )
    .join('');
/** Who a planned walk belongs to, where it ends. */
export const tag = (x: number, y: number, el: Unit, mark: string) =>
  `<g transform="translate(${x},${y})">${circ(0, 0, 10, COL[el], 'stroke="#0c0d0f" stroke-width="2"')}${el === 'lead' ? STAR(8, '#101215') : `<text y="4" text-anchor="middle" font-size="11" font-weight="800" letter-spacing="-.4" fill="#fff">${mark}</text>`}</g>`;
/** Tear gas: a haze that turns slowly, inside what walls leave open, with an edge that shows who is in it. points in tiles. */
export function cloud(g: Tile & { left: number }, points: [number, number][], id: number, lasts: number) {
  const x = g.x * C + 20,
    y = g.y * C + 20,
    age = lasts - g.left,
    thick = Math.min(1, 0.25 + age / 12, g.left / 18);
  const puffs = Array.from({ length: 9 }, (_, i) => {
    const a = i * 2.4 + age * 0.012 * (i % 2 ? 1 : -1),
      far = (i ? 0.7 + (i % 4) * 0.7 : 0) * C * Math.min(1, 0.3 + age / 12);
    return `<circle cx="${(x + Math.cos(a) * far).toFixed(1)}" cy="${(y + Math.sin(a) * far).toFixed(1)}" r="${(1.5 + (i % 3) * 0.3) * C}" fill="url(#fume)"/>`;
  }).join('');
  const edge = `M${points.map(([a, b]) => `${(a * C).toFixed(1)} ${(b * C).toFixed(1)}`).join('L')}z`;
  return `<clipPath id="gas${id}"><path d="${edge}"/></clipPath><g opacity="${thick.toFixed(2)}"><g clip-path="url(#gas${id})">${puffs}</g><path d="${edge}" fill="none" stroke="#d8e08a" stroke-width="2" stroke-dasharray="3 6" stroke-linecap="round" opacity=".8"/></g>`;
}
/** Smoke: thick and pale, since nobody sees through it. Drawn as tear gas is, inside what walls leave open. */
export function smoke(g: Tile & { left: number }, points: [number, number][], id: number, lasts: number) {
  const x = g.x * C + 20,
    y = g.y * C + 20,
    age = lasts - g.left,
    thick = Math.min(1, 0.4 + age / 10, g.left / 18);
  const puffs = Array.from({ length: 14 }, (_, i) => {
    const a = i * 2.4 + age * 0.008 * (i % 2 ? 1 : -1),
      far = (i ? 0.6 + (i % 5) * 0.6 : 0) * C * Math.min(1, 0.4 + age / 10);
    return `<circle cx="${(x + Math.cos(a) * far).toFixed(1)}" cy="${(y + Math.sin(a) * far).toFixed(1)}" r="${(1.6 + (i % 3) * 0.3) * C}" fill="url(#smoke)"/>`;
  }).join('');
  const edge = `M${points.map(([a, b]) => `${(a * C).toFixed(1)} ${(b * C).toFixed(1)}`).join('L')}z`;
  return `<clipPath id="smoke${id}"><path d="${edge}"/></clipPath><g opacity="${thick.toFixed(2)}"><g clip-path="url(#smoke${id})"><path d="${edge}" fill="#aab4bd" opacity=".45"/>${puffs}</g><path d="${edge}" fill="none" stroke="#e3e9ee" stroke-width="2" stroke-dasharray="3 6" stroke-linecap="round" opacity=".8"/></g>`;
}
export const ring = (h: Tile, o = 1) =>
  `<g transform="translate(${h.x * C + 20},${h.y * C + 20})" fill="none" stroke="#fff" stroke-width="3" opacity="${o}"><circle r="6"/><circle r="15" opacity=".7"/><circle r="24" opacity=".4"/></g>`;
export const DEFS = `<defs><pattern id="roof" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0 19.5h40M20 0v20" stroke="#15191d" stroke-width="1.5"/></pattern><radialGradient id="lampg"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient><radialGradient id="fume"><stop offset="0" stop-color="#b9c46a" stop-opacity=".5"/><stop offset="1" stop-color="#b9c46a" stop-opacity="0"/></radialGradient><radialGradient id="smoke"><stop offset="0" stop-color="#dfe5ea" stop-opacity=".75"/><stop offset="1" stop-color="#b8c2ca" stop-opacity="0"/></radialGradient><linearGradient id="tvg"><stop offset="0" stop-color="#8fc4ff" stop-opacity=".6"/><stop offset="1" stop-color="#8fc4ff" stop-opacity="0"/></linearGradient></defs>`;

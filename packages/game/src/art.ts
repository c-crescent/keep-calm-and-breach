/* Everything drawn on the map, as SVG text. No state and no rules: each function takes plain values. */
import type { DoorInfo, DoorLook, Furniture, Look, OfficerFrame, Tile, WeaponId, Element as Unit } from '@kcb/rules';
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
  car: (o) => {
    const [x, y, w, h] = box(o);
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
  clothes: () =>
    `<path d="M-13 -6q9 -9 16 0t9 8q-8 8 -17 5t-8 -13z" fill="#5c6680"/>` + rect(1, 4, 11, 7, '#a65f52', 3),
};

const TONE: Record<Surface, string> = {
  w: '#ddd6c8',
  t: '#d9dad5',
  g: '#c6c5bf',
  c: '#d8d2ca',
  r: '#7d8387',
  x: '#6f7a80',
};
/** The colour of open ground, which runs on past the edge of the map. */
export const ground = () => TONE.x;
const surface = (p: Tile): Surface => (E.zone(p) === 'Outside' ? 'x' : D.surfaces[E.zone(p)!] || 'w');
const onPath = (x: number, y: number) => D.paths.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);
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
        if (f && M.inside(0, x, y)) {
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
        g += rect(X, Y, C, C, '#0a0b0d');
        continue;
      }
      const k = 'DA'.includes(c) ? 'd' : surface({ f, x, y });
      g += rect(X, Y, C + 0.5, C + 0.5, k === 'd' ? '#c9c1b0' : k === 'x' && onPath(x, y) ? '#99a0a3' : TONE[k]);
      lines += `M${X} ${Y}h${C}M${X} ${Y}v${C}`;
      if (k === 'w')
        lines += `M${X} ${Y + 13}h${C}M${X} ${Y + 26}h${C}M${X + ((y * 17 + x * 23) % 34)} ${Y + ((x + y) % 3) * 13}v13`;
    }
  g = `<path d="${roof}" fill="#23282d"/><path d="${roof}" fill="url(#roof)"/><path d="${eaves}" fill="#0c0e11"/>` + g;
  g += `<path d="${lines}" stroke="#00000017" fill="none"/>`;
  for (const [k, kind, x, y, w, h, a = 0] of D.decor) if (k === f && kind === 'rug') g += decor(kind, x, y, w, h, a);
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
  return { floor: g, wall: `<path d="${wall}" fill="${D.light.wall}"/>` + panes(f) };
}
/** The mark of someone who looks in from outside: an eye and their name. x and y in tiles. */
export const watcher = (w: { name: string }, x: number, y: number) =>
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
};
const gun = (w: WeaponId) => {
  const [x, l, t] = GUN[w];
  return rect(x, 7, l, t, '#08090a', 1);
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
export function officer(o: OfficerFrame, el: Unit, mark: string, weapon: WeaponId, ring: string | false) {
  if (o.hp <= 0)
    return (
      `<g opacity=".8"><ellipse rx="21" ry="11" fill="#24272c"/>${circ(-6, 0, 12, COL[el], 'stroke="#0c0d0f" stroke-width="2"')}${path('M-10 -4l8 8M-2 -4l-8 8', el === 'lead' ? '#101215' : '#fff', 2.5)}</g>` +
      text(28, 'down')
    );
  return (
    (ring
      ? `<circle r="25" fill="none" stroke="#0c0d0f" stroke-width="7" opacity=".6"/><circle r="25" fill="none" stroke="${ring}" stroke-width="3.5"/>`
      : '') +
    `<g class="turn">${gun(weapon)}<ellipse cx="-2" rx="11" ry="20" fill="#24272c"/>${rect(-13, -9, 8, 18, '#15171a', 3)}</g>` +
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
  secured: 'safe',
};
const skin = '#d9a27c';
/** Suspects are diamonds and hostages are circles, so that nobody has to tell red from purple. */
const HEAD = (c: string) =>
  `<rect x="-10.5" y="-10.5" width="21" height="21" rx="3.5" fill="${c}" stroke="#0c0d0f" stroke-width="2" transform="rotate(45)"/>`;
/** Beside a gun that is pointed at someone. */
const ALARM = `<g transform="translate(19,-19)"><path d="M0 -11L11 8H-11z" fill="#ff5b45" stroke="#0c0d0f" stroke-width="2.5" stroke-linejoin="round"/>${path('M0 -4.5v6', '#fff', 2.8)}${circ(0, 5, 1.6, '#fff')}</g>`;
export function person(l: Look, old: boolean, weapon: WeaponId) {
  const civ = ['scared', 'comply', 'panic', 'secured', 'wounded'].includes(l),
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
      checked: '',
      down: '',
    } satisfies Record<Look, string>
  )[l];
  return (
    `<g ${old ? 'opacity=".5"' : ''}><g class="turn">${arms}<ellipse rx="10" ry="19" fill="#24272c"/></g>${civ ? circ(0, 0, 12, c, 'stroke="#0c0d0f" stroke-width="2"') : HEAD(c)}${l === 'secured' || l === 'cuffed' || l === 'checked' ? path('M-5 0l4 4l7 -8', '#0c0d0f', 3) : ''}${l === 'aim' || l === 'threat' ? ALARM : ''}</g>` +
    text(32, old ? 'last seen' : WORD[l], 13)
  );
}
// state: 0 shut, 1 open, 2 charge set, 3 wedged. swung: it opened during this turn
export function door(d: DoorInfo, st: DoorLook, sel: string | false | null, swung = false) {
  const v = M.sides(d)[0].x === d.x,
    x = d.x * C,
    y = d.y * C,
    out = d.kind === 'outside';
  let g = '';
  if (d.kind !== 'arch') {
    g =
      st === 1
        ? rect(0, -4, 6, 38, '#f2efe8', 1, swung ? 'class="swung"' : '')
        : rect(0, 14, C, 12, out ? '#e9d9a8' : '#f2efe8', 1) +
          circ(33, 20, 2.5, '#6d583f') +
          (st === 2
            ? rect(12, 11, 16, 18, '#ff5b45', 2)
            : st === 3
              ? `<path d="M6 28h12l-12 9zM34 28h-12l12 9z" fill="#ffb52e"/>`
              : '');
  }
  return (
    `<g transform="translate(${x + 20},${y + 20})${v ? '' : ' rotate(90)'} translate(-20,-20)">${g}</g>` +
    (sel ? target(d, sel) : '')
  );
}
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
export const ring = (h: Tile, o = 1) =>
  `<g transform="translate(${h.x * C + 20},${h.y * C + 20})" fill="none" stroke="#fff" stroke-width="3" opacity="${o}"><circle r="6"/><circle r="15" opacity=".7"/><circle r="24" opacity=".4"/></g>`;
export const DEFS = `<defs><pattern id="roof" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0 19.5h40M20 0v20" stroke="#15191d" stroke-width="1.5"/></pattern><radialGradient id="lampg"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient><linearGradient id="tvg"><stop offset="0" stop-color="#8fc4ff" stop-opacity=".6"/><stop offset="1" stop-color="#8fc4ff" stop-opacity="0"/></linearGradient></defs>`;

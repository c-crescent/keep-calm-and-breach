/* The page that shows a map's layout: what an officer sees from any spot, and the blind corners past each door. */
import type { DoorInfo, Furniture, Spot, Tile } from '@kcb/rules';
import { labels } from './art.ts';
import { maps, openMap } from './maps/index.ts';
import { M } from './rules.ts';
import { D, type Surface } from './story.ts';

openMap(new URLSearchParams(location.search).get('map') || '');
document.title = D.title + ', layout';
document.querySelector('h1')!.textContent = D.title;
const $ = <I extends string>(id: I) =>
  document.getElementById(id) as unknown as I extends 'door' | 'which' ? HTMLSelectElement : SVGSVGElement;
const C = 24,
  UPPER = M.BASEMENT ? 'Basement' : 'Upstairs';
document.querySelectorAll('h2')[1].textContent = UPPER;
const DIRS = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
];
const st = {
  open: new Set(M.DOORS.filter((d) => d.kind === 'arch').map((d) => d.id)),
  eye: { f: 0, x: 0, y: 0 } as Tile,
  dir: 0,
  all: false,
  door: 0,
  flip: false,
  stage: 0,
  people: true,
  names: true,
};
const isOpen = (d: Pick<DoorInfo, 'id'>) => st.open.has(d.id),
  same = (a: Tile, b: Tile) => a.f === b.f && a.x === b.x && a.y === b.y;
const eye = () => ({ ...st.eye, fx: DIRS[st.dir][0], fy: DIRS[st.dir][1] });
const sees = (p: Tile) => {
  const e = eye();
  return same(e, p) || ((st.all || M.inCone(e, p)) && !!M.sight(e, p, isOpen));
};
const ends = () => {
  const s = M.sides(M.DOORS[st.door]);
  const n = M.DOORS[st.door].name,
    first = (p: Tile) =>
      M.room(p) === 'Outside' ||
      (n.startsWith(M.room(p)!) && M.room(p) !== 'Cupboard' && !s.some((q) => M.room(q) === 'Outside')) ||
      s.some((q) => q !== p && M.room(q) === 'Cupboard');
  if (first(s[0]) === st.flip) s.reverse();
  return s;
}; // [before, after], entering from the room named first
function stage(n: number) {
  const d = M.DOORS[st.door],
    [a, b] = ends();
  st.stage = n;
  st.open.add(d.id);
  const p = [a, { f: d.f, x: d.x, y: d.y }, b][st.stage];
  st.eye = p;
  st.all = false;
  st.dir = DIRS.findIndex(([x, y]) => x === Math.sign(b.x - a.x) && y === Math.sign(b.y - a.y));
  draw();
}
type Box = Pick<Furniture, 'x' | 'y' | 'w' | 'h'>;
const rect = (x: number, y: number, w: number, h: number, c: string, x2 = '') =>
  `<rect x="${x * C}" y="${y * C}" width="${w * C}" height="${h * C}" fill="${c}" ${x2}/>`;
const inset = (o: Box, c: string, r = 4) =>
  `<rect x="${o.x * C + 2}" y="${o.y * C + 2}" width="${o.w * C - 4}" height="${o.h * C - 4}" rx="${r}" fill="${c}"/>`;
const line = (d: string, c: string, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const ART: Record<string, (o: Box) => string> = {
  sofa: (o) =>
    inset(o, '#7c5aa6', 6) +
    `<rect x="${o.x * C + 5}" y="${o.y * C + 9}" width="${o.w * C - 10}" height="${o.h * C - 13}" rx="3" fill="#a485c9"/>`,
  table: (o) => inset(o, '#b98a55', 5),
  bath: (o) =>
    inset(o, '#e9f2f3', 8) +
    `<rect x="${o.x * C + 6}" y="${o.y * C + 6}" width="${o.w * C - 12}" height="${o.h * C - 12}" rx="6" fill="#9fc6cd"/>`,
  bed: (o) => {
    const up = o.h >= o.w,
      x = o.x * C,
      y = o.y * C;
    return (
      inset(o, '#a485c9', 5) +
      (up
        ? `<rect x="${x + 5}" y="${y + 5}" width="${o.w * C - 10}" height="13" rx="4" fill="#fff"/>`
        : `<rect x="${x + 5}" y="${y + 5}" width="13" height="${o.h * C - 10}" rx="4" fill="#fff"/>`)
    );
  },
  cabinet: (o) =>
    inset(o, '#5b6d73', 2) +
    line(
      o.w > o.h
        ? `M${(o.x + o.w / 2) * C} ${o.y * C + 3}v${o.h * C - 6}`
        : `M${o.x * C + 3} ${(o.y + o.h / 2) * C}h${o.w * C - 6}`,
      '#33454b',
    ),
  wardrobe: (o) => ART.cabinet(o),
  shelf: (o) => inset(o, '#1d3238', 1) + ART.cabinet({ x: o.x + 0.12, y: o.y + 0.12, w: o.w - 0.24, h: o.h - 0.24 }),
  turnstile: (o) => inset(o, '#7d8a93', 6) + line(`M${o.x * C + 4} ${o.y * C + 12}h${o.w * C - 8}`, '#d3dbe0', 4),
  counter: (o) =>
    inset(o, '#6d8087', 2) +
    `<rect x="${o.x * C + 6}" y="${o.y * C + 6}" width="${o.w * C - 12}" height="${o.h * C - 12}" fill="#8fa3a9"/>`,
  boxes: (o) =>
    Array.from(
      { length: o.w },
      (_, i) =>
        inset({ x: o.x + i, y: o.y, w: 1, h: 1 }, '#7b6a4c', 1) +
        line(`M${(o.x + i + 0.5) * C} ${o.y * C + 3}v${C - 6}`, '#c9b58b', 3),
    ).join(''),
  car: (o) => {
    const up = o.h > o.w,
      x = o.x * C,
      y = o.y * C;
    // Along the car: how far from the nose, and how long. Across it: how far in from each side
    const part = (from: number, long: number, side: number, r: number, c: string) =>
      up
        ? `<rect x="${x + side}" y="${y + from * C}" width="${o.w * C - side * 2}" height="${long * C}" rx="${r}" fill="${c}"/>`
        : `<rect x="${x + from * C}" y="${y + side}" width="${long * C}" height="${o.h * C - side * 2}" rx="${r}" fill="${c}"/>`;
    return inset(o, '#3f5a86', 12) + part(0.95, 1.9, 6, 6, '#1b2b40') + part(1.35, 1.1, 8, 3, '#5878a8');
  },
};
/** Furniture without a drawing of its own: the darker, the better the cover. */
const plain = (o: Furniture) => (o.tall ? ART.shelf : o.hard ? ART.cabinet : ART.table);
const FLOORC: Record<Surface | 's', [string, string]> = {
  w: ['#e8d9bd', '#e3d2b2'],
  c: ['#e8d9bd', '#e3d2b2'],
  g: ['#b9bfbd', '#b2b8b6'],
  t: ['#cfdedb', '#c3d4d1'],
  r: ['#7f9296', '#788b8f'],
  d: ['#4b4560', '#453f59'],
  p: ['#8d6a7d', '#876477'],
  n: ['#c9d8de', '#c1d1d8'],
  x: ['#4e565c', '#4a5258'],
  s: ['#cdb48a', '#cdb48a'],
};
const surface = (p: Tile) => {
  const room = M.room(p)!;
  return room === 'Outside' ? D.ground || 'x' : room === 'Stairs' ? 's' : D.surfaces[room] || 'w';
};
function base(f: number) {
  // everything that never changes
  let g = '';
  for (let y = 0; y < M.H; y++)
    for (let x = 0; x < M.W; x++) {
      const c = M.cell(f, x, y);
      if (c === ' ') continue;
      if (c === '#') {
        g += rect(x, y, 1.02, 1.02, '#1d4b53');
        continue;
      }
      if (c === 'o') {
        g += rect(x, y, 1, 1, '#071a1e');
        continue;
      }
      if ('DA'.includes(c)) {
        g += rect(x, y, 1, 1, '#d9cba9');
        continue;
      }
      g += rect(x, y, 1.02, 1.02, FLOORC[surface({ f, x, y })][(x + y) % 2]);
    }
  for (const s of M.STAIRS) {
    const rows = f ? s.high : s.low,
      x = s.x[0],
      w = s.x.length;
    for (const y of rows)
      for (let i = 0; i < 3; i++) g += line(`M${x * C} ${y * C + 4 + i * 8}h${w * C}`, '#8d7347', 1.5);
    const top = Math.min(...rows) * C,
      cx = (x + w / 2) * C,
      up = s.up < 0 !== !!f,
      a = up ? top + 6 : top + 42,
      b = up ? top + 42 : top + 6,
      k = up ? 7 : -7;
    g += line(`M${cx} ${b}V${a}M${cx - 6} ${a + k}L${cx} ${a}L${cx + 6} ${a + k}`, '#5a4320', 3);
    if (f) for (const y of s.low) g += line(`M${x * C} ${y * C + C / 2}h${w * C}`, '#24474d', 1.5);
  }
  for (const o of M.FURNITURE) if (o.f === f) g += (ART[o.kind] || plain(o))(o);
  return g;
}
const BASE = [base(0), base(1)];
const mid = (p: Tile) => [p.x * C + C / 2, p.y * C + C / 2];
function draw() {
  const d0 = M.DOORS[st.door],
    [from] = ends(),
    blind = new Set(M.blind(d0, from).map((p) => p.f + ',' + p.x + ',' + p.y));
  let lit = 0,
    hid = 0,
    other = 0;
  for (const f of [0, 1]) {
    let g = BASE[f],
      fog = '',
      red = '';
    M.each((p) => {
      if (p.f !== f) return;
      const v = sees(p),
        b = blind.has(p.f + ',' + p.x + ',' + p.y);
      if (v) {
        lit++;
        if (f !== st.eye.f) other++;
      } else fog += `M${p.x * C} ${p.y * C}h${C}v${C}h-${C}z`;
      if (b && !v) hid++;
      if (b && !v) red += `M${p.x * C + 2} ${p.y * C + 2}h${C - 4}v${C - 4}h-${C - 4}z`;
    });
    for (const o of M.FURNITURE)
      if (o.f === f)
        for (let y = o.y; y < o.y + o.h; y++)
          for (let x = o.x; x < o.x + o.w; x++) if (!sees({ f, x, y })) fog += `M${x * C} ${y * C}h${C}v${C}h-${C}z`;
    g += `<path d="${fog}" fill="#0a2227" opacity=".5"/><path d="${red}" fill="#ff5a3c" opacity=".8"/>`;
    for (const d of M.DOORS) {
      if (d.f !== f || d.kind === 'arch') continue;
      const v = M.sides(d)[0].x === d.x,
        x = d.x * C,
        y = d.y * C,
        c = d.kind === 'outside' ? '#ffd23f' : d.kind === 'steel' ? '#7fb4e6' : '#a8652b';
      g += isOpen(d)
        ? v
          ? `<rect x="${x - 1}" y="${y - 6}" width="4" height="${C}" fill="${c}"/>`
          : `<rect x="${x + C / 2 - 6}" y="${y - 1}" width="${C}" height="4" fill="${c}"/>`
        : v
          ? `<rect x="${x}" y="${y + 8}" width="${C}" height="8" fill="${c}"/>`
          : `<rect x="${x + 8}" y="${y}" width="8" height="${C}" fill="${c}"/>`;
      if (d === d0)
        g += `<rect x="${x - 2}" y="${y - 2}" width="${C + 4}" height="${C + 4}" fill="none" stroke="#fff" stroke-width="2"/>`;
    }
    if (st.people) {
      const dot = ([k, x, y]: Spot, c: string, s = '#0a2227', w = 1.5) =>
        k === f
          ? `<circle cx="${x * C + C / 2}" cy="${y * C + C / 2}" r="6.5" fill="${c}" stroke="${s}" stroke-width="${w}"/>`
          : '';
      for (const p of M.SPAWNS.suspects) g += dot(p, '#d93a1c');
      for (const p of M.SPAWNS.leader) g += dot(p, '#d93a1c', '#ffd23f', 3);
      for (const p of M.SPAWNS.civilians) g += dot(p, '#fff');
      for (const s of M.SPAWNS.squad) for (const p of s.at) g += dot(p, '#4d8dff');
    }
    if (st.eye.f === f) {
      const [x, y] = mid(st.eye),
        a = (Math.atan2(DIRS[st.dir][1], DIRS[st.dir][0]) * 180) / Math.PI;
      g += `<g transform="translate(${x},${y})"><circle r="13" fill="none" stroke="#ffd23f" stroke-width="2.5"/><g transform="rotate(${a})"><rect x="4" y="2" width="13" height="3" fill="#122a2e"/><ellipse rx="6" ry="10" fill="#e89f00"/><circle r="6" fill="#0d2327"/></g></g>`;
    }
    if (st.names) {
      for (const [name, x, y] of labels())
        if (M.ROOMS.some((r) => r[0] === f && r[1] === name))
          g += `<text x="${x * C}" y="${y * C}" text-anchor="middle" font-size="16" fill="#fff" stroke="#0a2227" stroke-width="4" paint-order="stroke">${name}</text>`;
    }
    const el = $('f' + f);
    el.setAttribute('viewBox', `0 0 ${M.W * C} ${M.H * C}`);
    el.innerHTML = g;
  }
  const here = M.room(st.eye) || M.doorAt(st.eye.f, st.eye.x, st.eye.y)?.name;
  $('msg').textContent =
    `${here}. This officer sees ${lit} tiles${other ? `, ${other} of them ${!!st.eye.f !== M.BASEMENT ? 'downstairs' : 'upstairs'} along the stairs` : ''}. ${hid ? `${hid} blind tile${hid > 1 ? 's' : ''} within 3 m past the chosen door.` : 'No blind spots left just past the chosen door.'}`;
  $('door').value = String(st.door);
  document
    .querySelectorAll<HTMLElement>('[data-s]')
    .forEach((b) =>
      b.classList.toggle('on', b.dataset.s === 'flip' ? st.flip : same(st.eye, [from, d0, ends()[1]][+b.dataset.s!])),
    );
  document.querySelectorAll<HTMLElement>('[data-t]').forEach((b) => {
    const on = st[b.dataset.t as 'people' | 'names'];
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  document.querySelector('[data-do=all]')!.classList.toggle('on', st.all);
}
$('which').innerHTML = maps.map(({ data, story }) => `<option value="${data.id}">${story.title}</option>`).join('');
$('which').value = M.id;
$('which').addEventListener('change', () => (location.search = '?map=' + $('which').value));
$('door').innerHTML = [0, 1]
  .map(
    (f) =>
      `<optgroup label="${f ? UPPER : 'Ground floor'}">${M.DOORS.filter((d) => d.f === f)
        .map((d) => `<option value="${d.id}">${d.name}</option>`)
        .join('')}</optgroup>`,
  )
  .join('');
$('door').addEventListener('change', () => {
  st.door = +$('door').value;
  st.flip = false;
  stage(0);
});
for (const f of [0, 1])
  $('f' + f).addEventListener('click', (ev) => {
    const b = $('f' + f).getBoundingClientRect(),
      x = Math.floor(((ev.clientX - b.left) / b.width) * M.W),
      y = Math.floor(((ev.clientY - b.top) / b.height) * M.H),
      d = M.doorAt(f, x, y);
    if (d && d.kind !== 'arch') {
      st.open.has(d.id) ? st.open.delete(d.id) : st.open.add(d.id);
      st.door = d.id;
      return draw();
    }
    if (M.solid(f, x, y)) return;
    st.eye = { f, x, y };
    draw();
  });
const DO: Record<string, () => void> = {
  left: () => {
    st.dir = (st.dir + 7) % 8;
    st.all = false;
  },
  right: () => {
    st.dir = (st.dir + 1) % 8;
    st.all = false;
  },
  all: () => {
    st.all = !st.all;
  },
  open: () => M.DOORS.forEach((d) => st.open.add(d.id)),
  shut: () => M.DOORS.forEach((d) => d.kind !== 'arch' && st.open.delete(d.id)),
};
document.addEventListener('click', (ev) => {
  const b = (ev.target as Element).closest('button');
  if (!b) return;
  const { s, t } = b.dataset;
  if (s === 'flip') {
    st.flip = !st.flip;
    stage(0);
  } else if (s) stage(+s);
  else if (t) {
    st[t as 'people' | 'names'] = !st[t as 'people' | 'names'];
    draw();
  } else {
    DO[b.dataset.do!]();
    draw();
  }
});
document.addEventListener('keydown', (ev) => {
  if ((ev.target as Element).tagName === 'SELECT' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const k = { q: 'left', e: 'right', a: 'all' }[ev.key.toLowerCase()];
  if (k) {
    DO[k]();
    draw();
  }
});
stage(0);

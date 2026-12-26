/* The light on the map: each map's own lamps, the police cars outside, the officers' torches and the flash of a shot.
   It is a picture that the floor is multiplied by, so it can tint and darken the floor but never hide what is on it.
   People, doors, names and the dark over what the team can't see are drawn above it, untouched. */
import type { Frame, Tile } from '@kcb/rules';
import { C, STICK } from './art.ts';
import { $, effects, motion } from './dom.ts';
import { M } from './rules.ts';
import { glow, pool, sweepAt, type Blocks, type Point } from './shade.ts';
import { D, type Lamp } from './story.ts';
import { ui } from './state.ts';

/** Pixels for a tile in the drawings that are made once, and how far those go past the edge of the map. */
const R = 20,
  EDGE = 7,
  /** The light is soft, so half the pixels of the screen are plenty. */
  FINE = 0.5,
  /** How much a lamp at full strength adds to the light that is already there. */
  LAMP = 0.62,
  TORCH = '#fff3d6';
type Pen = CanvasRenderingContext2D;
interface Made {
  picture: HTMLCanvasElement;
  /** Its top left corner, in tiles. */
  x: number;
  y: number;
}
/** A lamp that changes, drawn alone so that only its strength has to be changed. */
interface Live extends Made {
  lamp?: Lamp;
  seed: number;
}
let still: Made[] = [],
  live: Live[][] = [[], []],
  cars: Live[] = [],
  /** Light sticks, by the tile they lie on. */
  sticks: Record<string, Live & { url: string }> = {};
/** Lamps that are out, by the name of their group. */
const out = new Set<string>();

const canvas = (w: number, h: number): [HTMLCanvasElement, Pen] => {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return [c, c.getContext('2d')!];
};
/** A colour with this strength, fading out in a circle. */
function fade(g: Pen, x: number, y: number, r: number, colour: string, strength: number) {
  const f = g.createRadialGradient(x, y, 0, x, y, r),
    at = (k: number) =>
      colour +
      Math.round(Math.max(0, Math.min(1, strength * k)) * 255)
        .toString(16)
        .padStart(2, '0');
  f.addColorStop(0, at(1));
  f.addColorStop(0.35, at(0.62));
  f.addColorStop(0.7, at(0.2));
  f.addColorStop(1, at(0));
  return f;
}
/** Lays down an outline given in tiles. fresh: forgets the ones before it. */
export function outline(g: Pen, points: Point[], k: number, fresh = true, ox = 0, oy = 0) {
  if (fresh) g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo((x - ox) * k, (y - oy) * k) : g.moveTo((x - ox) * k, (y - oy) * k)));
  g.closePath();
}
/** Fills one. */
export function shape(g: Pen, points: Point[], k: number, ox = 0, oy = 0) {
  outline(g, points, k, true, ox, oy);
  g.fill();
}
/** Glass lets lamplight through. Doors count as shut, unless a frame of the turn says that the team knows better. */
const blocksOn =
  (f: number, doors?: Frame['doors']): Blocks =>
  (x, y) => {
    if (!M.inside(f, x, y)) return false;
    const c = M.cell(f, x, y);
    if (c === 'D') return !doors || doors[M.doorAt(f, x, y)!.id] !== 1;
    return (c === '#' && !M.WINDOWS.some(([k, a, b]) => k === f && a === x && b === y)) || c === 'T';
  };
/** Draws one lamp. Three copies a little apart give its shadows a soft edge. */
function shine(g: Pen, k: number, ox: number, oy: number, l: Lamp, blocks: Blocks) {
  const [, x, y, reach, colour] = l;
  g.globalCompositeOperation = 'lighter';
  for (const [a, b] of [
    [0, 0],
    [0.16, 0.1],
    [-0.1, 0.16],
  ]) {
    g.fillStyle = fade(g, (x - ox) * k, (y - oy) * k, reach * k, colour, LAMP / 3);
    shape(g, pool(x + a, y + b, reach, blocks), k, ox, oy);
  }
}
const alone = (lamp: Lamp, blocks: Blocks): Live => {
  const [, x, y, reach] = lamp,
    [picture, g] = canvas(reach * 2 * R, reach * 2 * R),
    made = { picture, x: x - reach, y: y - reach };
  shine(g, R, made.x, made.y, lamp, blocks);
  return { ...made, lamp, seed: x * 3 + y };
};
/** A torch: how far its beam and the light around the officer reach, and how wide the beam is. Tiles and radians. */
const FAR = 11,
  NEAR = 2.4,
  WIDE = 1.3,
  WIDTH = 5.6;
let beam: HTMLCanvasElement | undefined;
/** One torch pointing right, with no walls about. Every torch is this picture, turned and cut to shape. */
function torchlight() {
  const [picture, g] = canvas((NEAR + FAR) * R, WIDTH * 2 * R),
    x = NEAR * R,
    y = WIDTH * R;
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = fade(g, x, y, NEAR * R, TORCH, 0.32);
  g.fillRect(0, 0, picture.width, picture.height);
  // Bright in the middle and soft at the edge
  for (let i = 0; i < 14; i++) {
    const width = WIDE - i * 0.055,
      far = (7.5 + i * 0.27) * R;
    g.fillStyle = fade(g, x, y, far, TORCH, 0.048);
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, far, -width / 2, width / 2);
    g.fill();
  }
  return picture;
}
const room = (f: number, x: number, y: number) => M.room({ f, x, y }) || '';
/** Draws the light of the map that is open now. Done once for each mission. */
export function makeLight() {
  out.clear();
  sticks = {};
  bursts.length = 0;
  const { ambient } = D.light;
  // A power cut puts out whatever stands inside the building. Street lamps and the police cars stay on
  const lamps = M.CHANGED?.dark
    ? D.light.lamps.filter(([f, x, y]) => !M.inside(f, Math.floor(x), Math.floor(y)))
    : D.light.lamps;
  still = [0, 1].map((f) => {
    const [picture, g] = canvas((M.W + EDGE * 2) * R, (M.H + EDGE * 2) * R);
    g.fillStyle = ambient[0];
    g.fillRect(0, 0, picture.width, picture.height);
    g.fillStyle = ambient[f + 1];
    for (let y = 0; y < M.H; y++)
      for (let x = 0; x < M.W; x++)
        if (M.inside(f, x, y) && !'xrn'.includes(D.surfaces[room(f, x, y)] || 'w'))
          g.fillRect((x + EDGE) * R, (y + EDGE) * R, R, R);
    for (const l of lamps) if (l[0] === f && !l[5] && !l[6]) shine(g, R, -EDGE, -EDGE, l, blocksOn(f));
    return { picture, x: -EDGE, y: -EDGE };
  });
  live = [0, 1].map((f) => lamps.filter((l) => l[0] === f && (l[5] || l[6])).map((l) => alone(l, blocksOn(f))));
  cars = D.beacons.map(([x, y], i) => alone([0, x, y, 11, i ? '#3f7dff' : '#ff4a42'], blocksOn(0)));
}
/** Lights the floor around these light sticks, and no others. */
export function layLights(at: Tile[]) {
  const old = sticks;
  sticks = {};
  for (const { f, x, y } of at) {
    const k = [f, x, y].join();
    if (old[k]) sticks[k] = old[k];
    else {
      const l = alone([f, x + 0.5, y + 0.5, 3, STICK], blocksOn(f));
      sticks[k] = { ...l, url: l.picture.toDataURL() };
    }
  }
}
/** The same light as a drawing, for the part of a floor that nobody sees: the dark there lies over the light. */
export const afterglow = (floor: number) =>
  Object.values(sticks)
    .filter((l) => l.lamp![0] === floor)
    .map((l) => {
      const [x, y, w, h] = [l.x, l.y, l.picture.width / R, l.picture.height / R].map((n) => n * C);
      return `<image href="${l.url}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
    })
    .join('');
/** Puts out, or lights again, every lamp of a group. */
export function switchLamps(group: string, on: boolean) {
  if (on === !out.has(group)) return;
  on ? out.delete(group) : out.add(group);
  paintLight(performance.now(), true);
}

// ---- Light that lasts a moment: a shot, a flashbang, a charge
interface Burst {
  f: number;
  x: number;
  y: number;
  reach: number;
  colour: string;
  strength: number;
  born: number;
  life: number;
  outline: Point[];
}
const bursts: Burst[] = [];
/** The outline of what can be reached from the middle of this tile, stopping at the walls. */
export const around = (p: Tile, reach: number) =>
  pool(p.x + 0.5, p.y + 0.5, reach, blocksOn(p.f, frame?.doors), undefined, 0);
/** Lights up what the light of this moment can reach. */
export function burst(p: Tile, reach: number, colour: string, strength: number, life: number) {
  const outline = pool(p.x + 0.5, p.y + 0.5, reach, blocksOn(p.f, frame?.doors));
  bursts.push({ ...p, reach, colour, strength, life, born: performance.now(), outline });
}
export const darken = () => void (bursts.length = 0);

// ---- Painting
interface Eye {
  x: number;
  y: number;
  a: number;
}
let frame: Frame | null = null,
  torches: Eye[] = [],
  view = { k: 1, x: 0, y: 0 },
  painted = 0;
/** What the officers' torches light: where each stands and looks, in tiles and degrees. */
export function aimTorches(F: Frame, eyes: Eye[]) {
  frame = F;
  torches = eyes;
}
export function lookAt(v: typeof view, w: number, h: number) {
  view = v;
  const c = $('light');
  if (c.width !== Math.ceil(w * FINE) || c.height !== Math.ceil(h * FINE)) {
    c.width = Math.ceil(w * FINE);
    c.height = Math.ceil(h * FINE);
  }
  paintLight(performance.now(), true);
}
/** Rain and light share a beat, so that the screen is redrawn once for both. A slow computer gets a slower beat. */
let pace = 33,
  drag = 16;
export const beat = (now: number) => Math.floor(now / pace);
/** Told how long each picture of a turn took, this finds out how fast the computer is. */
export function timing(ms: number) {
  if (ms > 250) return; // the page was away
  drag += (ms - drag) * 0.04;
  if (drag > 38 && pace < 100) {
    pace = 100;
    drag = 16;
  }
}
/** Paints the light of this moment. Lamps alone don't need more than a dozen pictures a second. */
export function paintLight(now: number, must = false) {
  if (!still.length || (!must && now - painted < 80)) return;
  painted = now;
  const c = $('light'),
    g = c.getContext('2d', { alpha: false })!,
    k = C * view.k * FINE,
    f = ui.floor,
    lamp = (l: Live, strength: number, dx = 0, dy = 0) => {
      g.globalAlpha = strength;
      g.drawImage(l.picture, (l.x + dx) * k, (l.y + dy) * k, (l.picture.width / R) * k, (l.picture.height / R) * k);
    };
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = D.light.ambient[0];
  g.fillRect(0, 0, c.width, c.height);
  g.setTransform(1, 0, 0, 1, view.x * FINE, view.y * FINE);
  lamp({ ...still[f], seed: 0 }, 1);
  g.globalCompositeOperation = 'lighter';
  for (const l of live[f]) {
    const [, , , , , kind, group] = l.lamp!;
    if (group && out.has(group)) continue;
    const [dx, dy] = kind === 'sweep' && effects.on && !motion.less ? sweepAt(now, l.seed) : [0, 0];
    lamp(l, effects.on ? glow(kind, now, l.seed) : 0.8, dx, dy);
  }
  for (const l of Object.values(sticks)) if (l.lamp![0] === f) lamp(l, 1);
  // Red and blue take turns, 40 times a minute
  if (!f)
    cars.forEach((l, i) =>
      lamp(l, effects.on ? 0.12 + 0.88 * Math.max(0, Math.sin(now / 240 + i * Math.PI)) ** 2 : 0.4),
    );
  g.globalAlpha = 1;
  const blocks = blocksOn(f, frame?.doors);
  beam ??= torchlight();
  for (const { x, y, a } of torches) {
    const angle = (a * Math.PI) / 180,
      px = x + 0.5,
      py = y + 0.5;
    g.save();
    outline(g, pool(px, py, FAR, blocks, { angle, width: WIDE }), k);
    outline(g, pool(px, py, NEAR, blocks), k, false);
    g.clip();
    g.translate(px * k, py * k);
    g.rotate(angle);
    g.drawImage(beam, -NEAR * k, -WIDTH * k, (NEAR + FAR) * k, WIDTH * 2 * k);
    g.restore();
  }
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i],
      left = 1 - (now - b.born) / b.life;
    if (left <= 0) {
      bursts.splice(i, 1);
      continue;
    }
    if (b.f !== f) continue;
    g.fillStyle = fade(g, (b.x + 0.5) * k, (b.y + 0.5) * k, b.reach * k, b.colour, b.strength * left);
    shape(g, b.outline, k);
  }
}
function idle(now: number) {
  requestAnimationFrame(idle);
  // While a turn plays, playback paints in step with the people
  if ($('game').hidden || document.hidden || ui.playing || !effects.on) return;
  if (live[ui.floor]?.length || !ui.floor) paintLight(now);
}
requestAnimationFrame(idle);
/** Colours of the walls and of what the team can't see, for the map that is open. */
export const nightDefs = () =>
  `<pattern id="hat" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="${D.light.dark}"/><rect width="1.5" height="9" fill="#ffffff" opacity=".035"/></pattern>`;

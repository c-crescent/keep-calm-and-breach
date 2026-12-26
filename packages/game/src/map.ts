import { callsign, GEAR, shielding, type Frame, type PersonFrame, type Pose, type Tile } from '@kcb/rules';
import * as Art from './art.ts';
import { LOOKS, profile } from './squad.ts';
import { E, M } from './rules.ts';
import { D } from './story.ts';
import { C } from './art.ts';
import { $, esc, hand } from './dom.ts';
import { pushOf, settle } from './impact.ts';
import {
  afterglow,
  aimTorches,
  around,
  beat,
  layLights,
  lookAt,
  makeLight,
  nightDefs,
  paintLight,
  switchLamps,
} from './light.ts';
import { cueOnMap } from './lesson.ts';
import { placeMenu } from './menu.ts';
import { foundThings, music, plan, steel, sticks, ui, type Scope } from './state.ts';

// ---- The map. Layers are built once; people glide between the engine's tenths of a second.
// One colour answers "who am I ordering?": the selector, the cards, the rings, the target and the top of the bar. Officers' own badges never change.
export const SEL: Record<Scope, string> = { you: '#f5f5f2', team: '#ffe03a', blue: '#6ba1ff', green: '#35c79a' };
/** The drawing of each floor, made when a map is opened. */
let base: ReturnType<typeof Art.floor>[] = [];
export let view = { k: 1, x: 0, y: 0 };
$('map').innerHTML = Art.DEFS + '<g id="scene"><g id="L-floor"></g></g>';
// The light lies between the two drawings: the floor below takes it on, and everything above stays clear
$('over').innerHTML =
  '<defs id="night"></defs><clipPath id="unseen"><use href="#L-fog"/></clipPath><g id="scene2"><path id="L-fog" fill="url(#hat)" opacity=".8"/><g id="L-glow" clip-path="url(#unseen)"></g><g id="L-wall"></g><g id="L-door"></g><g id="L-names"></g><g id="L-paths"></g><g id="L-people"></g><g id="L-fx"></g></g>';
export const L = Object.fromEntries(
  ['floor', 'fog', 'glow', 'wall', 'door', 'names', 'paths', 'people', 'fx'].map((k) => [k, $('L-' + k)]),
);
export let drawn = -1;
/** Someone drawn on the map. key says what they look like, so they are only redrawn when that changes. */
interface Unit {
  g: SVGGElement;
  key?: string;
  turn: Element[];
  live: boolean;
}
export const units: Record<string, Unit> = {};
export const screen = (x: number, y: number) => ({ x: view.x + x * C * view.k, y: view.y + y * C * view.k });
/** Smaller than this, a map is hard to read. It is then shown at ROOMY instead, and the player drags it. */
const TIGHT = 0.65,
  ROOMY = 0.8;
let stage = { w: 0, h: 0 };
/** The part of the stage that no control covers. The stage keeps the rest as padding, on a phone only. */
let frame = { x: 0, y: 0, w: 0, h: 0 };
/** The spot of the map that the player is looking at, in tiles. */
let centre = { x: 0, y: 0 };
/** How far the player has zoomed in or out with two fingers. Nothing until they do. */
let zoom: number | null = null;
const CLOSEST = 1.8;
/** Whether some of the map is off the screen. */
export let wide = false;
export function fit() {
  const b = $('stage').getBoundingClientRect();
  if (!b.width) return;
  const css = getComputedStyle($('stage')),
    [top, right, bottom, left] = [css.paddingTop, css.paddingRight, css.paddingBottom, css.paddingLeft].map(parseFloat);
  stage = { w: b.width, h: b.height };
  frame = { x: left, y: top, w: b.width - left - right, h: b.height - top - bottom };
  const whole = Math.min(frame.w / (M.W * C), frame.h / (M.H * C));
  if (zoom) zoom = Math.max(whole, Math.min(CLOSEST, zoom));
  view.k = zoom ?? (whole < TIGHT ? ROOMY : whole);
  wide = zoom ? zoom > whole : whole < TIGHT;
  $('stage').classList.toggle('wide', wide);
  $('rain').width = b.width;
  $('rain').height = b.height;
  $('impact').width = b.width;
  $('impact').height = b.height;
  scroll(centre.x, centre.y);
}
/** Puts this spot in the middle of what can be seen, as near as the edges of the map allow. */
function scroll(x: number, y: number) {
  const t = C * view.k,
    along = (size: number, tiles: number, at: number) =>
      size >= tiles * t ? (size - tiles * t) / 2 : Math.max(size - tiles * t, Math.min(0, size / 2 - at * t));
  view.x = frame.x + along(frame.w, M.W, x);
  view.y = frame.y + along(frame.h, M.H, y);
  // Kept from the corrected position, so that a drag past the edge has no slack to take up on the way back
  centre = { x: (frame.x + frame.w / 2 - view.x) / t, y: (frame.y + frame.h / 2 - view.y) / t };
  for (const id of ['scene', 'scene2'])
    $(id).setAttribute('transform', `translate(${view.x},${view.y}) scale(${view.k})`);
  lookAt(view, stage.w, stage.h);
  if (ui.menu) placeMenu();
}
/** Moves the map by this many pixels. */
export const drag = (dx: number, dy: number) => scroll(centre.x - dx / (C * view.k), centre.y - dy / (C * view.k));
/** Zooms by this much around a spot of the stage, in pixels, which stays where it is. */
export function pinch(by: number, x: number, y: number) {
  const whole = Math.min(frame.w / (M.W * C), frame.h / (M.H * C)),
    k = Math.max(whole, Math.min(Math.max(whole, CLOSEST), view.k * by)),
    tx = (x - view.x) / view.k,
    ty = (y - view.y) / view.k;
  zoom = view.k = k;
  wide = k > whole;
  $('stage').classList.toggle('wide', wide);
  scroll((tx + (frame.x + frame.w / 2 - x) / k) / C, (ty + (frame.y + frame.h / 2 - y) / k) / C);
}
/** Whether this tile can be seen on the stage, clear of the controls, and not just its edge. */
export function onStage(p: { x: number; y: number }) {
  const q = screen(p.x + 0.5, p.y + 0.5);
  return q.x > frame.x && q.y > frame.y && q.x < frame.x + frame.w && q.y < frame.y + frame.h;
}
/** Moves the map just far enough to show this tile with some room around it. middle: puts it in the middle. */
export function reveal(p: { x: number; y: number }, middle = false) {
  if (!wide) return;
  const t = C * view.k,
    near = (at: number, size: number, c: number) => {
      const half = size / 2 / t,
        // Four tiles are most of a phone's screen
        reach = Math.max(0, half - (hand.touch ? Math.min(4, half / 2) : 4));
      return Math.max(at - reach, Math.min(at + reach, c));
    };
  scroll(
    middle ? p.x + 0.5 : near(p.x + 0.5, frame.w, centre.x),
    middle ? p.y + 0.5 : near(p.y + 0.5, frame.h, centre.y),
  );
}
/** Draws the map that is open now. */
export function resetMap() {
  drawn = -1;
  zoom = null;
  settle();
  makeLight();
  $('night').innerHTML = nightDefs();
  base = [Art.floor(0), Art.floor(1)];
  tilesOf = M.FURNITURE.flatMap((o) =>
    Array.from({ length: o.w * o.h }, (_, i) => ({ f: o.f, x: o.x + (i % o.w), y: o.y + ((i / o.w) | 0) })),
  ).concat(E.TILES);
  $('map').setAttribute('aria-label', 'Floor plan: ' + D.title);
  for (const id in units) {
    units[id].g.remove();
    delete units[id];
  }
}
export function drawFloor() {
  if (drawn === ui.floor) return;
  drawn = ui.floor;
  L.floor.innerHTML = Art.rect(-2000, -2000, 5000, 5000, ui.floor ? '#0b0c0e' : Art.ground()) + base[ui.floor].floor;
  L.wall.innerHTML = base[ui.floor].wall + watchers();
  L.door.innerHTML = '';
  for (const k in pieces) delete pieces[k];
  L.names.innerHTML = Art.labels()
    .filter(
      ([z]) => E.ZT[z][0].f === ui.floor || E.ZT[z].some((p) => p.f === ui.floor && M.cell(p.f, p.x, p.y) !== '/'),
    )
    .map(
      ([z, x, y]) =>
        `<text data-z="${z}" x="${x * C}" y="${y * C}" text-anchor="middle" font-size="16" font-weight="600">${z}</text>`,
    )
    .join('');
  for (const id in units) {
    units[id].g.remove();
    delete units[id];
  }
}
/** Those who look in from outside, marked at the edge of the map nearest to them. */
const watchers = () =>
  M.WATCHERS.filter((w) => w.floors.includes(ui.floor))
    .map((w) => Art.watcher(w, Math.max(2, Math.min(M.W - 2, w.x + 0.5)), Math.max(0.6, Math.min(M.H - 0.6, w.y))))
    .join('');
/** Parts of the door layer, each in a group of its own. */
const pieces: Record<string, { g: SVGGElement; html: string }> = {};
function piece(id: string, html: string) {
  const p = (pieces[id] ??= {
    g: L.door.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'g')),
    html: '',
  });
  if (p.html !== html) p.g.innerHTML = p.html = html;
}
export const mid = (p: Tile) => [p.x * C + 20, p.y * C + 20];
/** What the glow layer holds now. */
let glowing = '';
/** Every tile that can be lit or dark. */
let tilesOf: Tile[] = [];
export function unit(id: string, key: string, html: string, x: number, y: number, a: number, op = 1) {
  let u = units[id];
  if (!u) {
    u = units[id] = { g: document.createElementNS('http://www.w3.org/2000/svg', 'g'), turn: [], live: true };
    L.people.append(u.g);
  }
  if (u.key !== key) {
    u.key = key;
    u.g.innerHTML = html;
    u.turn = [...u.g.querySelectorAll('.turn')];
  }
  const [px, py] = pushOf(id);
  u.g.setAttribute('transform', `translate(${(x + px) * C + 20},${(y + py) * C + 20})`);
  u.g.setAttribute('opacity', String(op));
  u.turn.forEach((t) => t.setAttribute('transform', `rotate(${a})`));
  u.live = true;
}
export const angle = (p: Pose) => (Math.atan2(p.fy, p.fx) * 180) / Math.PI;
export const blend = (a: number, b: number, t: number) => {
  let d = ((b - a + 540) % 360) - 180;
  return a + d * t;
};
/** On this floor, or in plain view through the opening in it. */
const shown = (p: Tile) => p.f === ui.floor || below(p);
const below = (p: Tile) => !p.f && !!ui.floor && M.hole(Math.round(p.x), Math.round(p.y));
let lit = 0;
export function people(F: Frame, G: Frame, t: number) {
  // F now, G a tenth of a second later, t how far between
  for (const id in units) units[id].live = false;
  const mix = (p: Pose, q: Pose | undefined) =>
    q && q.f === p.f
      ? [p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, blend(angle(p), angle(q), t)]
      : [p.x, p.y, angle(p)];
  const place = (list: PersonFrame[], next: PersonFrame[]) =>
    list.forEach((s) => {
      const p = s.vis ? s : s.last;
      if (!p || !shown(p)) return;
      const old = !s.vis && !['down', 'cuffed', 'checked', 'secured'].includes(p.look),
        name = s.name || ui.view.known[s.id]?.name || '',
        l = s.vis ? s.look : p.look,
        [x, y, a] = s.vis
          ? mix(
              s,
              next.find((q) => q.id === s.id),
            )
          : [p.x, p.y, 90];
      unit(
        s.id,
        l + old + name,
        Art.person(l, old, s.weapon || ui.view.known[s.id]?.weapon || 'pistol', name),
        x,
        y,
        a,
        below(p) ? 0.6 : 1,
      );
    });
  place(F.civs, G.civs);
  place(F.suspects, G.suspects);
  const eyes: { x: number; y: number; a: number }[] = [];
  F.officers.forEach((o, i) => {
    if (!shown(o)) return;
    const s = ui.view.officers[i],
      [x, y, a] = mix(o, G.officers[i]),
      shield = !s.shield ? '' : shielding(o, s.shield) ? 'up' : 'down',
      ring =
        !ui.playing &&
        (ui.scope === 'you'
          ? o.id === ui.view.player
          : o.id !== ui.view.player && (ui.scope === 'team' || s.el === ui.scope)) &&
        SEL[ui.scope];
    if (o.hp > 0 && !below(o)) eyes.push({ x, y, a });
    unit(
      o.id,
      [o.hp, !!o.stun, ring, s.el, o.id === ui.view.player, shield].join(),
      Art.officer(
        o,
        o.id === ui.view.player ? 'lead' : s.el,
        callsign(s),
        s.weapon,
        o.hp > 0 && ring,
        LOOKS.uniform.of[profile(o.id).look.uniform],
        shield,
      ),
      x,
      y,
      a,
      below(o) ? 0.6 : !ui.playing && ui.scrub ? 0.85 : 1,
    );
  });
  for (const id in units)
    if (!units[id].live) {
      units[id].g.remove();
      delete units[id];
    }
  aimTorches(F, eyes);
  const now = performance.now();
  // During a turn this runs for every picture, and the light keeps to its beat
  if (!ui.playing || beat(now) !== lit) paintLight(now, true);
  lit = beat(now);
}
export function draw() {
  const F = ui.playing ? ui.playing.frames[ui.playing.i] : ui.pv.frames[Math.min(ui.scrub, ui.pv.frames.length - 1)],
    G = ui.playing ? ui.playing.frames[Math.min(ui.playing.i + 1, ui.playing.frames.length - 1)] : F;
  drawFloor();
  let fog = '';
  for (const p of tilesOf)
    if (p.f === ui.floor && !F.vis[E.I(p)])
      fog += `M${p.x * C - 0.3} ${p.y * C - 0.3}h${C + 0.6}v${C + 0.6}h-${C + 0.6}z`;
  if (!ui.floor) fog += outsideFog();
  L.fog.setAttribute('d', fog);
  // Each door is redrawn only when it changes, so that one swinging open is not cut short
  for (const d of E.DOORS)
    if (d.f === ui.floor) {
      const was = ui.playing?.frames[0].doors[d.id],
        swung = ui.playing && F.doors[d.id] === 1 && was !== 1;
      piece(
        'door' + d.id,
        Art.door(d, F.doors[d.id], ui.menu?.kind === 'door' && ui.menu.d === d.id && SEL[ui.scope], !!swung),
      );
    }
  piece(
    'target',
    ui.menu && ui.menu.kind !== 'door' && ui.menu.to.f === ui.floor ? Art.target(ui.menu.to, SEL[ui.scope]) : '',
  );
  if (M.MUSIC) switchLamps('music', music() === 'on');
  piece('cue', M.DRILL ? cueOnMap() : '');
  piece('note', M.MUSIC && M.MUSIC.f === ui.floor ? Art.note(M.MUSIC, music() === 'on' ? 'music' : 'muted') : '');
  piece(
    'release',
    M.RELEASE && M.RELEASE.f === ui.floor ? Art.note(M.RELEASE, steel() === 'locked' ? 'steel' : 'released') : '',
  );
  const found = foundThings();
  for (const g of ui.view.goals || [])
    if (g.kind === 'bomb' || g.kind === 'evidence') {
      const q = found.find((f) => f.id === g.id);
      piece(
        'thing' + g.id,
        q && q.at.f === ui.floor && !(q.done && g.kind === 'evidence') ? Art.thing(q.at, g.kind, q.done) : '',
      );
    }
  const { down, planned } = sticks(),
    here = (q: Tile) => q.f === ui.floor;
  piece(
    'sticks',
    down
      .filter(here)
      .map((q) => Art.stick(q))
      .join('') +
      planned
        .filter(here)
        .map((q) => Art.stick(q, true))
        .join(''),
  );
  piece(
    'cameras',
    (F.cams || [])
      .filter(here)
      .map((q) => Art.camera(q))
      .join(''),
  );
  piece(
    'mirrors',
    F.officers
      .filter((o) => o.peek && here(o.peek))
      .map((o) => Art.mirror(o, o.peek!))
      .join(''),
  );
  layLights(down);
  // Light sticks mark where the team has been, so they glow through the dark too
  const glow = afterglow(ui.floor);
  if (glow !== glowing) L.glow.innerHTML = glowing = glow;
  L.names.querySelectorAll('text').forEach((t) => {
    const z = t.dataset.z!,
      lit = E.ZT[z].filter((p) => F.vis[E.I(p)]).length > E.ZT[z].length * 0.4;
    t.setAttribute('fill', lit ? '#f3f3f0' : '#8d939c');
    t.setAttribute('stroke', '#0c0d0f');
    t.setAttribute('stroke-width', lit ? '5' : '3');
    t.setAttribute('paint-order', 'stroke');
    t.setAttribute('opacity', ui.menu ? '0.3' : '1');
  });
  L.floor.querySelectorAll<SVGElement>('[data-z]').forEach((g) => {
    const z = g.dataset.z!;
    g.style.opacity = ui.seenRooms.includes(z) || E.ZT[z].some((p) => F.vis[E.I(p)]) ? '1' : '0';
  });
  L.paths.innerHTML = ui.playing ? '' : paths();
  people(F, G, 0);
  fx(F);
  clock();
}
// Outdoors, tiles beyond the ring of garden stay dark too
export const outsideFog = () => {
  const W = M.W * C,
    H = M.H * C;
  return `M-2000 -2000h5000v2000h-5000zM-2000 ${H}h5000v2000h-5000zM-2000 0h2000v${H}h-2000zM${W} 0h2000v${H}h-2000z`;
};
export function paths() {
  let g = '';
  const cv = { lead: '#fff', blue: '#4c8dff', green: '#1fae83' };
  for (const o of ui.view.officers) {
    if (o.hp <= 0) continue;
    const i = o.n - 1,
      mine = o.id === ui.view.player,
      on = mine ? ui.scope === 'you' : ui.scope === 'team' || ui.scope === o.el,
      c = cv[mine ? 'lead' : o.el];
    let run: string[] = [],
      d = '';
    const cut = () => {
      if (run.length > 1) d += 'M' + run.join('L');
      run = [];
    };
    for (const f of ui.pv.frames) {
      const p = f.officers[i];
      if (p.f === ui.floor) {
        const q = mid(p).map(Math.round).join(' ');
        if (run.at(-1) !== q) run.push(q);
      } else cut();
    }
    cut();
    if (d)
      g += `<g fill="none" stroke-linejoin="round" stroke-linecap="round" opacity="${on ? 1 : 0.55}"><path d="${d}" stroke="#0c0d0f" stroke-width="9" opacity=".55"/><path d="${d}" stroke="${c}" stroke-width="5"/></g>`;
    const end = ui.pv.frames.at(-1)!.officers[i];
    if (d && end.f === ui.floor && !ui.scrub) {
      const [x, y] = mid(end);
      g += `<g opacity="${on ? 1 : 0.7}">${Art.tag(x, y, mine ? 'lead' : o.el, callsign(o))}</g>`;
    }
    const last = ui.pv.state.officers[i];
    let at: Tile = last.mv || last;
    let rest = '';
    for (const s of ui.pv.state.officers[i].plan)
      if (s.k === 'move') {
        let q: Tile = at;
        for (const p of E.path(ui.world, at, s.to) || []) {
          if (q.f === ui.floor && p.f === ui.floor) rest += `M${mid(q).join(' ')}L${mid(p).join(' ')}`;
          q = p;
        }
        at = s.to;
      }
    if (rest)
      g += `<path d="${rest}" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round" opacity="${on ? 0.9 : 0.4}"/>`;
    for (const s of mine ? plan() : ui.aimed[o.id] || []) {
      if (s.k === 'gas' && s.to.f === ui.floor) {
        const [x, y] = mid(s.to);
        g += `<circle cx="${x}" cy="${y}" r="${GEAR.gas.radius * C}" fill="#dcd9b4" fill-opacity=".14" stroke="#dcd9b4" stroke-opacity=".6" stroke-width="2" stroke-dasharray="3 8"/><circle cx="${x}" cy="${y}" r="7" fill="#dcd9b4" stroke="#0c0d0f" stroke-width="2"/>`;
      }
      if (s.k === 'throwcam' && s.to.f === ui.floor) {
        const [x, y] = mid(s.to);
        g += `<circle cx="${x}" cy="${y}" r="${GEAR.throwcam.reach * C}" fill="#8fd8ff" fill-opacity=".07" stroke="#8fd8ff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="3 8"/><circle cx="${x}" cy="${y}" r="7" fill="#8fd8ff" stroke="#0c0d0f" stroke-width="2"/>`;
      }
      if (s.k === 'smoke' && s.to.f === ui.floor) {
        const [x, y] = mid(s.to);
        g += `<circle cx="${x}" cy="${y}" r="${GEAR.smoke.radius * C}" fill="#c3ccd4" fill-opacity=".14" stroke="#c3ccd4" stroke-opacity=".7" stroke-width="2" stroke-dasharray="3 8"/><circle cx="${x}" cy="${y}" r="7" fill="#c3ccd4" stroke="#0c0d0f" stroke-width="2"/>`;
      }
      if (s.k === 'flash' && s.to.f === ui.floor) {
        const [x, y] = mid(s.to);
        g += `<circle cx="${x}" cy="${y}" r="${3.6 * C}" fill="#fff" opacity=".1"/><circle cx="${x}" cy="${y}" r="7" fill="#fff" stroke="#0c0d0f" stroke-width="2"/>`;
      }
      if (mine && (s.k === 'face' || s.k === 'mirror') && s.to.f === ui.floor) {
        const [x, y] = mid(s.to);
        g += `<path d="M${x - 11} ${y}q11 -12 22 0q-11 12 -22 0z" fill="#fff" stroke="#0c0d0f" stroke-width="2"/><circle cx="${x}" cy="${y}" r="4" fill="#0c0d0f"/>`;
      }
    }
  }
  return g;
}
export const CAP: Record<string, string> = {
  mark: 'Go, go, go!',
  clear: 'Clear!',
  shout: 'Police!',
  knock: 'Knock, knock',
  stop: 'Contact!',
  music: 'Silence',
  release: 'Unlocked',
  meet: 'Contact!',
  blast: 'Trap!',
  cuff: 'In custody',
  safe: 'Safe',
  up: 'Hands up',
  found: 'Found',
  bomb: 'Bomb!',
  aim: 'Aiming!',
  threat: 'Hostage!',
  dither: 'Hesitates',
  panic: 'Panics',
  force: 'Forcing the door',
  stray: 'Stray shot',
  watch: 'Seen from outside',
  sensor: 'Door opened',
  gas: 'Tear gas',
  smoke: 'Smoke',
  cough: 'Coughing',
  camdown: 'Camera down',
  cambroken: 'Camera lost',
  block: 'Shield holds',
  vest: 'Armour stops it',
  bean: 'Knocked over',
  aid: 'Patched up',
  pepper: 'Sprayed',
  taser: 'Tased',
  ajar: 'Was shut before',
};
export function fx(F: Frame) {
  let g = '';
  (F.gas || []).forEach((q, i) => {
    if (q.f === ui.floor) g += Art.cloud(q, around(q, GEAR.gas.radius), i, GEAR.gas.lasts);
  });
  (F.smoke || []).forEach((q, i) => {
    if (q.f === ui.floor) g += Art.smoke(q, around(q, GEAR.smoke.radius), i, GEAR.smoke.lasts);
  });
  for (const h of [...F.heard, ...(ui.playing || ui.scrub ? [] : ui.view.heard)])
    if (h.f === ui.floor)
      g +=
        Art.ring(h) +
        (h.told
          ? `<text x="${h.x * C + 20}" y="${h.y * C - 12}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff" stroke="#0c0d0f" stroke-width="4" paint-order="stroke">reported</text>`
          : '');
  if (ui.playing)
    for (const b of ui.bubbles) {
      const age = ui.playing.i - b.at,
        [x, y] = mid(b);
      if (b.f !== ui.floor && !(b.type === 'shot' && b.tf === ui.floor)) continue;
      if (b.type === 'shot') {
        if (age < 2) {
          const a = Math.atan2(b.ty! - b.y, b.tx! - b.x);
          g += `<line x1="${x + Math.cos(a) * 26}" y1="${y + Math.sin(a) * 26}" x2="${b.tx! * C + 20}" y2="${b.ty! * C + 20}" stroke="${b.off ? '#fff' : '#ff8a6b'}" stroke-width="${b.hit ? 4 : 2}" ${b.off ? '' : 'stroke-dasharray="14 7"'} opacity="${1 - age * 0.5}"/><circle cx="${x + Math.cos(a) * 32}" cy="${y + Math.sin(a) * 32}" r="${age ? 9 : 17}" fill="#ffe9a8"/>`;
        }
        continue;
      }
      if (b.type === 'steps' && age < 7)
        g += `<circle cx="${x}" cy="${y}" r="${6 + age * 3}" fill="none" stroke="#fff" stroke-width="2" opacity="${0.8 - age * 0.11}"/>`;
      if (b.cap && age < 13)
        g += `<text x="${Math.max(80, Math.min(M.W * C - 80, x))}" y="${Math.max(48, y - 28 - b.lift * 19)}" text-anchor="middle" font-size="17" font-weight="800" fill="${b.type === 'threat' || b.type === 'aim' ? '#ff8d7c' : '#fff'}" stroke="#0c0d0f" stroke-width="5" paint-order="stroke">${esc(b.cap)}</text>`;
    }
  for (const f of F.fly)
    if (f.f === ui.floor || f.of === ui.floor) {
      const t = f.t / 10;
      g += `<circle cx="${(f.ox + (f.x - f.ox) * t) * C + 20}" cy="${(f.oy + (f.y - f.oy) * t) * C + 20 - Math.sin(t * 3.14) * 16}" r="6" fill="${f.gas ? '#dcd9b4' : f.cam ? '#8fd8ff' : f.smoke ? '#9aa6b0' : '#d6d8dc'}" stroke="#0c0d0f" stroke-width="2"/>`;
    }
  L.fx.innerHTML = g;
}
export function clock() {
  const t = ui.playing ? ui.playing.i : ui.scrub;
  $('clock').textContent = (t / 10).toFixed(1) + ' s';
  $('scrub').value = String(t);
  const i = document.querySelector<HTMLElement>('#track i');
  if (i) i.style.left = (100 * t) / ui.view.rules.turnTicks + '%';
}
new ResizeObserver(() => {
  if (!$('game').hidden) fit();
}).observe($('stage'));

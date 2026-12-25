import * as Sound from './sound.ts';
import { E, M } from './rules.ts';
import { C } from './art.ts';
import { missionSelect } from './select.ts';
import { ask } from './connection.ts';
import { $, button, effects, hand, phone, store } from './dom.ts';
import { KEYS, RESERVED, resetKeys, type KeyName } from './keys.ts';
import { paintLight } from './light.ts';
import { draw, drag, reveal, view, wide } from './map.ts';
import {
  choose,
  doorMenu,
  menuFor,
  nextDoor,
  officerMenu,
  openMenu,
  personAt,
  PICKS,
  target,
  thingMenu,
} from './menu.ts';
import { desk } from './missions.ts';
import {
  add,
  change,
  dropStick,
  flashesLeft,
  flick,
  flip,
  low,
  markWaiting,
  myEnd,
  nextScope,
  setScope,
  undo,
  whole,
} from './orders.ts';
import { drawPanel, panels, say } from './panels.ts';
import { complete, finish, go, replay } from './playback.ts';
import { refresh } from './refresh.ts';
import { toggleStatus } from './status.ts';
import { floors, SCOPES, locked, plan, scopesUp, things, ui, type Group, type Scope, type Toggle } from './state.ts';

// ---- Dragging a map that is bigger than the screen. A press that moves is a drag, and never also a click.
let held: { id: number; x: number; y: number } | null = null,
  dragged = false;
/** Touch has its own gestures, in touch.ts. A finger that dragged, pinched or held has not tapped. */
export const moved = () => (dragged = true);
$('map').addEventListener('pointerdown', (ev) => {
  if (!ev.isPrimary) return;
  dragged = false;
  if (hand.touch) return;
  if (wide && ev.button < 2) held = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
  if (ev.button === 1) ev.preventDefault();
});
$('map').addEventListener('pointermove', (ev) => {
  if (!held || ev.pointerId !== held.id) return;
  const dx = ev.clientX - held.x,
    dy = ev.clientY - held.y;
  if (!dragged && Math.hypot(dx, dy) < 6) return;
  if (!dragged) {
    dragged = ui.looked = true;
    $('map').setPointerCapture(ev.pointerId);
    $('stage').classList.add('drag');
  }
  held.x = ev.clientX;
  held.y = ev.clientY;
  drag(dx, dy);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
  $('map').addEventListener(type, () => {
    held = null;
    $('stage').classList.remove('drag');
  });
$('map').addEventListener('click', (ev) => {
  Sound.start();
  if (dragged) return;
  if (locked()) return;
  pickAt(ev.clientX, ev.clientY);
});
/** Does what a press on this spot of the screen asks for. held: the finger stayed down, so there is always a menu. */
export function pickAt(cx: number, cy: number, held = false) {
  const b = $('stage').getBoundingClientRect(),
    [px, py] = [(cx - b.left - view.x) / view.k / C, (cy - b.top - view.y) / view.k / C],
    x = Math.floor(px),
    y = Math.floor(py),
    to = { f: ui.floor, x, y };
  if (M.cell(ui.floor, x, y) === ' ') {
    ui.menu = null;
    return refresh();
  }
  if (held) ui.tool = null;
  if (ui.tool === 'face') return add({ k: 'face', to });
  const d = M.doorAt(ui.floor, x, y) || (hand.touch && M.wall(ui.floor, x, y) && doorBeside(px, py));
  if ((ui.tool === 'flash' || ui.tool === 'gas') && !M.solid(ui.floor, x, y)) return add({ k: ui.tool, to });
  if (d) return doorMenu(d.id);
  const p = personAt(to) || (ui.floor && M.hole(x, y) && personAt({ f: 0, x, y }));
  if (p) return openMenu(menuFor(p));
  const found = things().find((g) => E.same(g.at!, to));
  if (found) return openMenu(thingMenu(found));
  const decks = M.MUSIC && E.near(M.MUSIC, to) && M.solid(ui.floor, x, y);
  if (decks) return openMenu({ kind: 'music', to: M.MUSIC! });
  if (M.RELEASE && E.near(M.RELEASE, to) && M.solid(ui.floor, x, y))
    return openMenu({ kind: 'release', to: M.RELEASE });
  if (M.solid(ui.floor, x, y)) {
    ui.menu = null;
    refresh();
    return say(
      M.wall(ui.floor, x, y)
        ? 'That is a wall.'
        : M.cell(ui.floor, x, y) === 'o'
          ? M.hole(x, y)
            ? 'That is a drop to the floor below.'
            : 'That is the stairwell.'
          : 'Furniture is in the way.',
    );
  }
  const o = ui.view.officers.find((o) => o.hp > 0 && E.same(o, to));
  if (o && !ui.menu) return officerMenu(o);
  if (held || ui.scope !== 'you') return openMenu({ kind: 'tile', to });
  if (ui.menu) {
    ui.menu = null;
    return refresh();
  }
  if (!E.same(myEnd(), to)) add({ k: 'move', to, quiet: low() });
}
/** The door that a fingertip on the wall beside it was meant for. */
const doorBeside = (px: number, py: number) =>
  M.DOORS.filter((d) => d.f === ui.floor)
    .map((d) => ({ d, away: Math.hypot(d.x + 0.5 - px, d.y + 0.5 - py) }))
    .filter((q) => q.away < 1.1)
    .sort((a, b) => a.away - b.away)[0]?.d;
$('map').addEventListener('contextmenu', (ev) => {
  ev.preventDefault();
  // Some phones send this for a long press
  if (hand.touch) return;
  if (ui.menu || ui.tool) {
    ui.menu = ui.tool = null;
    return refresh();
  }
  // Every order for this spot, where a click would walk there
  if (!dragged && !locked()) pickAt(ev.clientX, ev.clientY, true);
});
export const DO: Record<KeyName, () => void> = {
  door: nextDoor,
  suspect: () => {
    const t = target();
    t ? openMenu(t) : say('Nobody to pick yet.');
  },
  face: () => {
    ui.tool = ui.tool === 'face' ? null : 'face';
    ui.scope = 'you';
    ui.menu = null;
    refresh();
  },
  flash: () => {
    if (flashesLeft() < 1) return say('You have no flashbangs left.');
    ui.tool = ui.tool === 'flash' ? null : 'flash';
    ui.scope = 'you';
    ui.menu = null;
    refresh();
  },
  wait: () => add({ k: 'wait', n: 10 }),
  stick: dropStick,
  mark: () =>
    markWaiting() && !plan().some((s) => s.k === 'mark') ? add({ k: 'mark' }) : say('Nobody is waiting for your mark.'),
  quiet: () => flick('quiet'),
  onmark: () => (ui.scope === 'you' ? flick('mark', ['blue', 'green']) : flick('mark')),
  stop: () => flick('stop'),
  follow: () => whole({ k: 'follow' }, 'The team falls in on you.'),
  hold: () => whole({ k: 'hold' }, 'The team holds here.'),
  undo,
  replay,
  mode: () => flip(ui.scope),
  next: () => setScope(nextScope()),
  floor: () => {
    ui.floor = 1 - ui.floor;
    ui.hot[ui.floor] = 0;
    ui.menu = null;
    ui.playing ? (panels(), draw()) : refresh();
  },
  save: async () => {
    if (ui.playing) return;
    say(
      (await ask({ type: 'save', slot: 'slot', desk: desk() })).ok
        ? 'Saved. Load it from the mission select.'
        : 'This browser will not let the game save.',
    );
  },
  sound: () => {
    Sound.start();
    Sound.toggle();
    panels();
  },
  log: () => {
    ui.panel = ui.panel === 'log' ? null : 'log';
    drawPanel();
  },
  status: toggleStatus,
  keys: () => {
    ui.panel = ui.panel === 'keys' ? null : 'keys';
    ui.asking = null;
    drawPanel();
  },
};
/** What works while a turn plays too. */
const ANYTIME: string[] = ['floor', 'sound', 'log', 'keys', 'replay', 'status'];
document.addEventListener('click', (ev) => {
  const b = button(ev);
  if (!b || b.disabled || $('game').hidden) return;
  Sound.start();
  const d = b.dataset;
  if (ev.detail) b.blur();
  if (d.effects) {
    effects.set(!effects.on);
    paintLight(performance.now(), true);
    return drawPanel();
  }
  if (d.complete) return void complete();
  if (d.leave) return leave();
  if (d.cancel) {
    ui.tool = null;
    return refresh();
  }
  if (d.full) {
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen().catch(() => {});
    return;
  }
  if (d.panel) {
    ui.panel = ui.panel ? null : 'keys';
    ui.asking = null;
    return panels();
  }
  if (d.scope) return setScope(d.scope as Scope);
  if (d.item) return choose(d.item === 'x' ? 'x' : +d.item);
  if (d.mode) return flip(d.mode as Scope);
  if (d.tog) {
    const [w, a] = d.tog.split(':');
    return flick(a as Toggle, [w as Group]);
  }
  if (d.floor) {
    if (+d.floor !== ui.floor) DO.floor();
    return;
  }
  if (d.key) {
    if (d.key === 'reset') {
      resetKeys();
      panels();
    } else {
      ui.asking = d.key as KeyName;
      drawPanel();
    }
    return;
  }
  if (d.do && (!locked() || ANYTIME.includes(d.do))) {
    // On a phone the panel would cover the answer
    if (d.do === 'save' && ui.panel) {
      ui.panel = null;
      panels();
    }
    DO[d.do as KeyName]();
  }
});
// Turning a phone, or making a window of a tablet smaller, changes which layout there is
phone.addEventListener('change', () => {
  if (!$('game').hidden) refresh();
});
for (const [id, a] of [
  ['saveB', 'save'],
  ['soundB', 'sound'],
  ['logB', 'log'],
  ['keysB', 'keys'],
  ['replay', 'replay'],
] as const)
  $(id).addEventListener('click', () => DO[a]());
$('go').addEventListener('click', go);
function leave() {
  if (ui.playing) finish();
  missionSelect();
}
$('menuB').addEventListener('click', leave);
$('scrub').addEventListener('input', () => {
  ui.scrub = +$('scrub').value;
  ui.menu = null;
  $('menu').hidden = true;
  draw();
});
$('scrub').addEventListener('pointerup', () => $('scrub').blur());
document.addEventListener('input', (ev) => {
  const el = ev.target as HTMLInputElement;
  if (el.id === 'musicVol') {
    Sound.start();
    Sound.musicVolume(+el.value / 100);
  }
  if (el.id === 'vol') {
    Sound.start();
    Sound.volume(+el.value / 100);
    $('soundB').firstChild!.textContent = Sound.on ? 'Sound on' : 'Sound off';
  }
});
const ARROWS: Record<string, [x: number, y: number]> = {
  arrowup: [0, -1],
  arrowdown: [0, 1],
  arrowleft: [-1, 0],
  arrowright: [1, 0],
};
const keyFor = (q: string) => (Object.keys(KEYS) as KeyName[]).find((a) => KEYS[a] === q);
document.addEventListener('keydown', (ev) => {
  const q = ev.key.toLowerCase(),
    at = ev.target as HTMLElement,
    n = +q;
  if ($('game').hidden || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  Sound.start();
  if (ui.asking) {
    ev.preventDefault();
    if (q === 'escape') ui.asking = null;
    else if (!RESERVED.test(q)) {
      const other = keyFor(q);
      if (other) KEYS[other] = KEYS[ui.asking];
      KEYS[ui.asking] = q;
      store.set('keys', KEYS);
      ui.asking = null;
    }
    return panels();
  }
  if (at.tagName === 'INPUT' && q.startsWith('arrow')) return;
  if (q === 'enter' && ui.view.clear && at.tagName !== 'BUTTON' && !locked()) {
    ev.preventDefault();
    if (!ev.repeat) complete();
    return;
  }
  if (q === ' ') {
    if (at.tagName === 'BUTTON' && at.id !== 'go') return;
    ev.preventDefault();
    if (!ev.repeat) go();
    return;
  }
  if (q === 'escape') {
    if (ui.panel) {
      ui.panel = null;
      return drawPanel();
    }
    ui.tool = ui.menu = null;
    return refresh();
  }
  if (ui.menu && PICKS.includes(q)) return choose(PICKS.indexOf(q));
  if (/^[1-9]$/.test(q)) {
    const c = SCOPES[n - 1];
    if (floors()[n - 5]) {
      if (ui.floor !== n - 5) DO.floor();
      return;
    }
    if (!c || locked()) return;
    return scopesUp().includes(c[0])
      ? setScope(c[0])
      : say(c[1] + (c[0] === 'team' ? ' has nobody left standing.' : ' is down.'));
  }
  const arrow = ARROWS[q],
    act = keyFor(q);
  if (arrow && !locked()) {
    ev.preventDefault();
    const e = myEnd(),
      to = M.steps(e)
        .map((s) => s[0])
        .find((t) => t.x === e.x + arrow[0] && t.y === e.y + arrow[1]);
    if (!to) return;
    ui.scope = 'you';
    return change(() => {
      const l = plan().at(-1);
      if (l && l.k === 'move' && l.key) {
        l.to = to;
        l.quiet = low();
      } else plan().push({ k: 'move', to, quiet: low(), key: 1 });
      ui.floor = to.f;
      reveal(to);
    });
  }
  if (!act || (act === 'next' && at !== document.body)) return;
  if (locked() && !ANYTIME.includes(act)) return;
  ev.preventDefault();
  DO[act]();
});

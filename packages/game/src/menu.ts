import * as Sound from './sound.ts';
import { E, M } from './rules.ts';
import {
  believed,
  COMMANDS,
  type CommandKind,
  type Command,
  type DoorWork,
  type GoalState,
  type ItemId,
  type Officer,
  type Tile,
} from '@kcb/rules';
import { C } from './art.ts';
import { $, esc, hand, phone } from './dom.ts';
import { layFan, type Box, type Point } from './fan.ts';
import { DO } from './input.ts';
import { lessonItems } from './lesson.ts';
import { onStage, reveal, screen, view } from './map.ts';
import { add, change, command, doorStep, dropStick, flashesLeft, flip, low, myEnd, the } from './orders.ts';
import { say } from './panels.ts';
import { cap } from './radio.ts';
import { refresh } from './refresh.ts';
import { els, everyone, known, locked, me, men, plan, team, things, ui, type Menu } from './state.ts';

export const otherEnd = (p: Tile): Tile | undefined =>
  M.STAIRS.filter((s) => s.x.includes(p.x) && (p.f ? s.high : s.low).includes(p.y)).map((s) => ({
    f: 1 - p.f,
    x: p.x,
    y: p.f ? s.low[0] : s.high.at(-1)!,
  }))[0];
/** Whether nobody of the team but your own officer stands here. */
const unoccupied = (t: Tile) => !ui.view.officers.some((o) => o.hp > 0 && o.id !== ui.view.player && E.same(o, t));
/** The keys that pick from a menu, in order. */
export const PICKS = '1234567890-';
/** One line of a menu: its name, what it does, and why it can't be done (or nothing). */
export type Item = [label: string, act: () => void, no?: string | null];
export const items = (): Item[] => (M.DRILL ? lessonItems(everything()) : everything());
function everything(): Item[] {
  const menu = ui.menu!,
    { kind, to } = menu,
    you = ui.scope === 'you',
    T = you ? [me()] : team(),
    // New items only take up a line for those who brought them, also once they are used up
    has = (id: ItemId) => T.some((o) => M.LENDS.includes(id) || ui.view.setup.gear[o.n - 1]?.items.includes(id)),
    can = (k: CommandKind | DoorWork, label: string, f: () => void, dd?: number): Item => [
      label,
      f,
      E.cannot(ui.world, T, k, dd),
    ],
    c = (k: CommandKind, x: Omit<Command, 'k'> = {}, label?: string) =>
      can(k, label || COMMANDS[k], () => command({ k, ...x }), x.d),
    // The same orders for your own officer, who gets to them in the order of your plan
    own = (k: CommandKind, x: Omit<Command, 'k'>, label = COMMANDS[k]): Item => {
      const [l, f, no] = can(k, label, () => add({ k: 'order', c: { k, ...x, quiet: low() } }), x.d);
      return [l, f, no || ((k === 'bang' || k === 'bangin') && flashesLeft() < 1 ? 'No flashbangs left' : null)];
    },
    // How this group forces a door: one line of the menu, whatever they brought. The shotgun is no use on a wedge
    force = (d: number) => {
      const gun = T.some((o) => o.weapon === 'breachgun') && !believed(ui.view.doors[d]).wedged;
      return gun ? 'breach' : has('ram') ? 'ram' : 'kick';
    },
    mine = (k: DoorWork, label: string, d: number) => can(k, label, () => doorStep(k, d), d);
  if (kind === 'officer') {
    const agg = T.every((o) => ui.orders.officers[o.id].mode === 'aggressive'),
      // Whoever has a first aid kit can see to this officer, from any group
      patient = ui.view.officers.find((o) => o.id === menu.id && o.hp > 0 && o.hp < o.max),
      medics: Item[] = patient
        ? (['you', 'blue', 'green'] as const)
            .filter((q) => (q === 'you' ? [me()] : men(q)).some((o) => o.firstaid))
            .map((q) => [
              q === 'you' ? 'First aid by you' : `First aid by ${cap(q)}`,
              () => {
                ui.scope = q;
                if (q === 'you') add({ k: 'aid', id: patient.id });
                else command({ k: 'aid', id: patient.id });
              },
            ])
        : [],
      room = you ? E.zone(myEnd()) : null,
      m: Item = [agg ? 'Switch to justified' : 'Switch to aggressive', () => flip(ui.scope)];
    return you
      ? [
          [
            'Look at a spot',
            () => {
              ui.menu = null;
              DO.face();
            },
          ],
          can('flash', 'Throw a flashbang', () => {
            ui.menu = null;
            DO.flash();
          }),
          ['Wait 1 second', () => DO.wait()],
          ['Drop a light stick', dropStick],
          m,
          ...(has('gas')
            ? [
                can('gas', 'Throw tear gas', () => {
                  ui.menu = null;
                  ui.tool = 'gas';
                  refresh();
                }),
              ]
            : []),
          ...(has('throwcam')
            ? [
                can('throwcam', 'Throw a camera', () => {
                  ui.menu = null;
                  ui.tool = 'throwcam';
                  refresh();
                }),
              ]
            : []),
          ...(has('smoke')
            ? [
                can('smoke', 'Throw smoke', () => {
                  ui.menu = null;
                  ui.tool = 'smoke';
                  refresh();
                }),
              ]
            : []),
          ...medics,
          ...(room && room !== 'Outside' ? [own('sweep', { zone: room }, 'Clear ' + the(room))] : []),
        ]
      : [c('follow'), c('hold'), ['Drop a light stick', dropStick], m, ...medics];
  }
  if (kind === 'suspect') {
    const { id } = menu,
      l = known(id)?.look ?? '',
      body = ['down', 'checked'].includes(l),
      soft = (['pepper', 'taser'] as const).filter((q) => has(q) && ['armed', 'aim', 'threat'].includes(l)),
      k = body ? ('check' as const) : ('arrest' as const),
      w = body ? 'Check and secure' : ['up', 'fake', 'stunned'].includes(l) ? 'Arrest' : 'Challenge and arrest';
    return you
      ? [
          [w, () => add({ k, id })],
          ['Look at', () => add({ k: 'face', to })],
          ...(body ? [] : [can('flash', 'Flashbang here', () => add({ k: 'flash', to }))]),
          ...soft.map((q) =>
            can(q, COMMANDS[q], () => change(() => plan().push({ k: q, id, quiet: low() }, { k: 'arrest', id }))),
          ),
          ...(body || !has('gas') ? [] : [can('gas', COMMANDS.gas, () => add({ k: 'gas', to }))]),
          ...(body || !has('smoke') ? [] : [can('smoke', COMMANDS.smoke, () => add({ k: 'smoke', to }))]),
        ]
      : [
          c(k, { id }, w),
          c('look', { to }),
          ...(body ? [] : [c('flash', { to })]),
          ...soft.map((q) => c(q, { id })),
          ...(body || !has('gas') ? [] : [c('gas', { to })]),
          ...(body || !has('smoke') ? [] : [c('smoke', { to })]),
        ];
  }
  if (kind === 'hostage') {
    const { id } = menu,
      help = known(id)?.look === 'wounded' ? 'Treat the wound' : 'Secure hostage';
    return you
      ? [
          [help, () => add({ k: 'secure', id })],
          ['Look at', () => add({ k: 'face', to })],
        ]
      : [c('secure', { id }, help), c('look', { to })];
  }
  if (kind === 'bomb' || kind === 'evidence') {
    const { id } = menu,
      k = kind === 'bomb' ? 'defuse' : 'bag';
    return you
      ? [can(k, COMMANDS[k], () => add({ k, id, quiet: low() })), ['Look at', () => add({ k: 'face', to })]]
      : [c(k, { id }), c('look', { to })];
  }
  if (kind === 'music' || kind === 'release') {
    const k = kind === 'music' ? 'cut' : 'release';
    return you
      ? [
          can(k, COMMANDS[k], () => {
            const spot = E.decks(ui.world, myEnd(), to).find(
              (t) => !ui.view.officers.some((o) => o.hp > 0 && o.id !== ui.view.player && E.same(o, t)),
            );
            change(() => {
              if (!E.near(myEnd(), to)) plan().push({ k: 'move', to: spot || to, quiet: low() });
              plan().push({ k });
            });
          }),
          ['Look at', () => add({ k: 'face', to })],
        ]
      : [c(k), c('look', { to })];
  }
  if (kind === 'tile') {
    const z = E.zone(to),
      up = otherEnd(to),
      l: Item[] = you
        ? [
            ['Walk here', () => add({ k: 'move', to, quiet: low() })],
            ['Look at', () => add({ k: 'face', to })],
            can('flash', 'Flashbang here', () => add({ k: 'flash', to })),
            ...(has('gas') ? [can('gas', COMMANDS.gas, () => add({ k: 'gas', to }))] : []),
            ...(has('throwcam') ? [can('throwcam', COMMANDS.throwcam, () => add({ k: 'throwcam', to }))] : []),
            ...(has('smoke') ? [can('smoke', COMMANDS.smoke, () => add({ k: 'smoke', to }))] : []),
            ...(has('wallmic') && E.byWall(to)
              ? [
                  can('mic', COMMANDS.mic, () =>
                    change(() => {
                      if (!E.same(myEnd(), to)) plan().push({ k: 'move', to, quiet: low() });
                      plan().push({ k: 'mic' });
                    }),
                  ),
                ]
              : []),
          ]
        : [c('move', { to })];
    if (has('mirror')) {
      // Only where there is a corner to look round: what your officer or the pair can see already needs no mirror
      const from = you ? myEnd() : T.find((o) => o.mirror),
        spot = from && !E.clearLine(ui.world, from, to) && E.corner(ui.world, from, to, unoccupied);
      if (spot)
        l.push(
          you
            ? can('mirror', COMMANDS.mirror, () =>
                change(() => {
                  if (!E.same(myEnd(), spot.at)) plan().push({ k: 'move', to: spot.at, quiet: low() });
                  plan().push({ k: 'mirror', eye: spot.eye, to });
                }),
              )
            : c('mirror', { to }),
        );
    }
    const give = you ? own : c;
    if (z && z !== 'Outside') l.push(give('sweep', { zone: z }, 'Clear ' + the(z)));
    if (up)
      l.push(
        give(
          'sweep',
          { zone: E.zone(up)! },
          (!!up.f !== M.BASEMENT ? 'Go up, clear ' : 'Go down, clear ') + the(E.zone(up)!),
        ),
      );
    if (you)
      l.push([
        'Light stick here',
        () =>
          change(() => {
            if (!E.same(myEnd(), to)) plan().push({ k: 'move', to, quiet: low() });
            plan().push({ k: 'stick' });
          }),
      ]);
    else {
      l.push(
        c('look', { to }),
        c('flash', { to }),
        ...(has('gas') ? [c('gas', { to })] : []),
        ...(has('smoke') ? [c('smoke', { to })] : []),
      );
      if (has('throwcam')) l.push(c('throwcam', { to }));
      if (has('wallmic') && E.byWall(to)) l.push(c('mic', { to }));
      l.push(c('stick', { to }, 'Light stick here'));
    }
    return l;
  }
  const { d } = menu as Extract<Menu, { kind: 'door' }>,
    door = ui.view.doors[d],
    arch = door.arch,
    open = door.seen,
    rigged = door.knowTrap && door.trapped;
  if (you) {
    const disarm = rigged && !plan().some((s) => s.k === 'disarm' && s.d === d),
      charged = door.charge || plan().some((s) => s.k === 'charge' && s.d === d),
      i = E.sideOf(ui.world, myEnd(), d),
      thru: Item = ['Walk through', () => add({ k: 'move', to: E.SIDES[d][1 - i], quiet: low() })];
    return open
      ? [
          thru,
          ...(arch
            ? []
            : [
                mine('listen', 'Listen', d),
                mine('knock', 'Knock to draw them out', d),
                mine('wedge', 'Close and wedge', d),
              ]),
          own('clear', { d }),
          own('bangin', { d }),
        ]
      : [
          mine('camera', 'Camera under the door', d),
          mine('listen', 'Listen', d),
          mine('knock', 'Knock to draw them out', d),
          // A trap they know of takes the place of opening, until your plan deals with it
          disarm ? mine('disarm', 'Disarm', d) : mine('open', 'Open quietly', d),
          mine(force(d), { breach: 'Shoot the lock', ram: 'Ram', kick: 'Kick' }[force(d)], d),
          charged ? mine('blow', 'Detonate', d) : can('blow', 'Set charge', () => doorStep('charge', d), d),
          mine('wedge', 'Wedge shut', d),
          ...(has('sensor') ? [mine('sensor', 'Put a sensor on it', d)] : []),
          // At most eleven lines, one for each key: with a charge on the door, going in means blowing it
          ...(charged ? [own('blow', { d })] : disarm ? [] : [own('open', { d })]),
          own('bang', { d }),
          own(force(d), { d }),
        ];
  }
  const x = { d };
  return open
    ? [
        c('stack', x),
        c('clear', x),
        c('bangin', x),
        ...(arch ? [] : [c('listen', x), c('wedge', x, 'Close and wedge')]),
        ...(has('gas') ? [c('gasin', x, 'Tear gas and hold')] : []),
      ]
    : (
        [
          'stack',
          rigged ? 'disarm' : 'open',
          'bang',
          force(d),
          'blow',
          'camera',
          'listen',
          'draw',
          'wedge',
          ...(has('sensor') ? (['sensor'] as const) : []),
          ...(has('gas') ? (['gasin'] as const) : []),
        ] as const
      ).map((k) => c(k, x));
}
const thingName = (m: Menu) => ui.view.goals?.find((g) => 'id' in m && g.id === m.id)?.name;
export const thingMenu = (g: GoalState): Menu => ({ kind: g.kind as 'bomb' | 'evidence', id: g.id, to: g.at! });
export function openMenu(m: Menu) {
  if (locked()) return;
  ui.menu = m;
  ui.tool = null;
  ui.scrub = 0;
  ui.floor = m.to.f;
  // What a finger is on stays under it
  if (!hand.touch || !onStage(m.to)) reveal(m.to);
  Sound.play('tick', { dry: true });
  refresh();
}
export function drawMenu() {
  const el = $('menu');
  el.hidden = !ui.menu;
  el.classList.toggle('fan', hand.touch);
  const menu = ui.menu;
  if (!menu) return;
  type Line = { l: string; no?: string | null; i: number | 'x' };
  const l = items().map((q, i): Line => ({ l: q[0], no: q[2], i })),
    cur = ui.scope !== 'you' && ui.orders.cmd[els()[0]],
    n = l.length,
    half = Math.ceil((n + 1) / 2),
    wasFocus = el.contains(document.activeElement),
    arc = (i: number) => Math.round(30 * (Math.abs(i - (half - 1) / 2) / Math.max(1, (half - 1) / 2)) ** 1.6);
  const isCur = (q: Line) =>
      cur && menu.kind === 'door' && cur.d === menu.d && [cur.k, cur.also].some((k) => k && COMMANDS[k] === q.l),
    b = (q: Line, i: number) =>
      `<button role="menuitem" class="item ${q.i === 'x' ? 'esc' : ''} ${isCur(q) ? 'cur' : ''}" data-item="${q.i}" ${q.no ? 'disabled' : ''} style="SIDE:${arc(i)}px;animation-delay:${i * 18}ms"><kbd>${q.i === 'x' ? 'Esc' : PICKS[q.i]}</kbd><span>${esc(q.l)}</span>${q.no ? `<small>${esc(q.no)}</small>` : ''}</button>`,
    all: Line[] = [...l, { l: 'Cancel', i: 'x' }];
  const name = {
    door: menu.kind === 'door' && E.DOORS[menu.d].name,
    tile: E.zone(menu.to),
    music: 'The decks',
    release: 'Door controls',
    suspect: known('id' in menu ? menu.id : '')?.name || 'Suspect',
    hostage: known('id' in menu ? menu.id : '')?.name || 'Hostage',
    bomb: thingName(menu),
    evidence: thingName(menu),
    officer: ui.scope === 'you' ? 'You' : cap(ui.scope),
  }[menu.kind];
  el.innerHTML = `<div class="cap">${esc(cap(ui.scope))}: ${esc(cap(name || 'Doorway'))}</div><div class="l">${all.slice(0, half).map(b).join('').replaceAll('SIDE', 'margin-right')}</div><div class="r">${all.slice(half).map(b).join('').replaceAll('SIDE', 'margin-left')}</div>`;
  placeMenu();
  if (wasFocus) el.querySelector('button')!.focus();
}
/** Puts the open menu beside what it is about. */
export function placeMenu() {
  const el = $('menu'),
    menu = ui.menu;
  if (!menu || !el.children[1]) return;
  if (el.classList.contains('fan')) return placeFan(el, menu);
  const s = $('stage').getBoundingClientRect(),
    p = screen(menu.to.x + 0.5, menu.to.y + 0.5),
    k = view.k * C,
    w = el.offsetWidth,
    h = el.offsetHeight,
    lw = (el.children[1] as HTMLElement).offsetWidth;
  let top = p.y - k * 0.75 - h;
  if (top < 34) top = p.y + k * 0.75 + 30;
  if (top + h > s.height - 4) top = Math.max(34, s.height - h - 4);
  let left = p.x - lw;
  if (top < p.y && top + h > p.y) left = p.x + k + w < s.width ? p.x + k : p.x - k - w; // no room above or below: open beside it
  el.style.left = Math.max(4, Math.min(s.width - w - 4, left)) + 'px';
  el.style.top = top + 'px';
}
/** Where the orders of the open fan are. */
export let fan: { boxes: Box[]; buttons: HTMLElement[] } = { boxes: [], buttons: [] };
/** Fans the open menu out around what it is about, over the whole screen. */
function placeFan(el: HTMLElement, menu: Menu) {
  const s = $('stage').getBoundingClientRect(),
    p = screen(menu.to.x + 0.5, menu.to.y + 0.5),
    at: Point = { x: s.left + p.x, y: s.top + p.y },
    buttons = [...el.querySelectorAll<HTMLElement>('.item:not(.esc)')],
    inset = phone.matches ? parseFloat(getComputedStyle($('game')).paddingLeft) : 0,
    { hub, boxes } = layFan(
      at,
      buttons.map((b) => ({ w: b.offsetWidth, h: b.offsetHeight })),
      { w: innerWidth, h: innerHeight },
      inset,
    );
  buttons.forEach((b, i) => {
    b.style.left = boxes[i].x + 'px';
    b.style.top = boxes[i].y + 'px';
  });
  const cap = el.querySelector<HTMLElement>('.cap')!;
  cap.style.left =
    Math.max(inset + 6 + cap.offsetWidth / 2, Math.min(innerWidth - inset - 6 - cap.offsetWidth / 2, hub.x)) + 'px';
  cap.style.top = Math.min(...boxes.map((b) => b.y)) - 25 + 'px';
  el.style.left = el.style.top = '';
  el.style.setProperty('--x', hub.x + 'px');
  el.style.setProperty('--y', hub.y + 'px');
  fan = { boxes, buttons };
}
// ---- Input
export function target() {
  const a = me(),
    l = everyone()
      .filter(
        (id) =>
          !['cuffed', 'checked', 'secured', 'leaving'].includes(known(id)!.look) &&
          !(id[0] === 'c' && known(id)!.look === 'down'),
      )
      .sort((x, y) => (x[0] < y[0] ? 6 : x[0] > y[0] ? -6 : 0) + E.dist(known(x)!, a) - E.dist(known(y)!, a));
  if (l[0]) return menuFor(l[0]);
  const g = things().sort((x, y) => E.dist(x.at!, a) - E.dist(y.at!, a))[0];
  return g && thingMenu(g);
}
export const menuFor = (id: string): Menu => {
  const p = known(id)!;
  return { kind: id[0] === 'c' ? 'hostage' : 'suspect', id, to: { f: p.f, x: p.x, y: p.y } };
};
export const personAt = (to: Tile) =>
  everyone().find(
    (id) => E.same(known(id)!, to) && !['cuffed', 'checked', 'secured', 'leaving'].includes(known(id)!.look),
  );
export function doorMenu(d: number) {
  const D0 = E.DOORS[d],
    to = { f: D0.f, x: D0.x, y: D0.y };
  if (ui.view.doors[d].seen) {
    const p = personAt(to);
    if (p) return openMenu(menuFor(p));
    const o = ui.view.officers.find((o) => o.hp > 0 && E.same(o, to));
    if (o) return officerMenu(o);
  }
  openMenu({ kind: 'door', d, to });
}
export function officerMenu(o: Officer) {
  ui.scope = o.el === 'lead' || o.id === ui.view.player ? 'you' : o.el;
  openMenu({ kind: 'officer', id: o.id, to: { f: o.f, x: o.x, y: o.y } });
}
// The nearest door first; pressing the key again moves on to the next one
export function nextDoor() {
  const from = ui.scope === 'you' ? myEnd() : team()[0] || me(),
    l = E.DOORS.filter((d) => d.f === from.f)
      .map((d) => [E.far(ui.world, from, d), d.id])
      .sort((a, b) => a[0] - b[0])
      .map((x) => x[1]),
    i = ui.menu && ui.menu.kind === 'door' ? l.indexOf(ui.menu.d) : -1;
  const d = l[(i + 1) % l.length];
  openMenu({ kind: 'door', d, to: { f: E.DOORS[d].f, x: E.DOORS[d].x, y: E.DOORS[d].y } });
}
export function choose(i: number | 'x') {
  if (i === 'x') {
    ui.menu = null;
    return refresh();
  }
  const q = ui.menu && items()[i];
  if (!q) return;
  if (q[2]) return say(q[2] + '.');
  q[1]();
}

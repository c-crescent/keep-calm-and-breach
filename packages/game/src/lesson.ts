/* The introduction: a card over the map that asks for one thing at a time and waits until the player has done it. It looks
   only at how things stand, so taking an order back or choosing a detour never leaves it behind. The exercise itself is a
   map in the rules: maps/lesson.ts there. */
import { COMMANDS, lesson, usualGear, type Command, type Step, type Tile } from '@kcb/rules';
import * as Art from './art.ts';
import * as Sound from './sound.ts';
import { ICON, icon } from './conditions.ts';
import { $, button, esc, hand, store } from './dom.ts';
import type { Item } from './menu.ts';
import { start } from './missions.ts';
import { myEnd } from './orders.ts';
import { setup } from './roster.ts';
import { E, M } from './rules.ts';
import { showScreen } from './screens.ts';
import { D } from './story.ts';
import { known, me, men, plan, ui, type Scope } from './state.ts';
import { nextUp, refreshStanding, titleOf } from './unlocks.ts';

/** Where the player walks first, and the door that everything after it is about. */
const SPOT: Tile = { f: 0, x: 8, y: 22 },
  door = () => E.DOORS.find((d) => d.name === 'Reception to changing room')!,
  ROOM = 'Changing room',
  WHO = 's1';

interface Part {
  name: string;
  /** What it is for. */
  why: string;
  /** Who gets the order. */
  scope: Scope;
  /** What to pick on the map, and what that is called. */
  at: () => Tile;
  what: string;
  /** The lines of the menu that do it, the one to point at first. None: picking the spot is the order. */
  orders: string[];
  /** The order has been given, or is still being carried out. */
  given: () => boolean;
  done: () => boolean;
}
const onDoor = (s: Step | undefined, k: string) => !!s && s.k === k && 'd' in s && s.d === door().id,
  pairs = () => [...men('blue'), ...men('green')],
  told = (k: Command['k']) => Object.values(ui.orders.cmd).some((c) => c.k === k);
const PARTS: Part[] = [
  {
    name: 'Move',
    why: 'Time stands still while you plan. Go plays five seconds, and shut doors on your way are opened. Blue and Green follow you.',
    scope: 'you',
    at: () => SPOT,
    what: 'spot inside',
    orders: [],
    given: () => E.dist(myEnd(), SPOT) < 1.5,
    done: () => E.dist(me(), SPOT) < 1.5 && E.zone(me()) === 'Reception',
  },
  {
    name: 'Look under the door',
    why: 'Never open a door blind. A camera under it shows who is inside, and whether it is locked or trapped.',
    scope: 'you',
    at: door,
    what: 'door',
    orders: ['Camera under the door', COMMANDS.camera],
    given: () => plan().some((s) => onDoor(s, 'camera')) || told('camera'),
    done: () => !!known(WHO),
  },
  {
    name: 'Line up',
    why: 'One armed man. Before you go near him, put your team beside the door, out of his line of fire.',
    scope: 'team',
    at: door,
    what: 'door',
    orders: [COMMANDS.stack],
    given: () =>
      (['blue', 'green'] as const).every(
        (q) =>
          ui.orders.cmd[q]?.k === 'stack' || (!ui.orders.cmd[q] && men(q).every((o) => o.plan.at(-1)?.k === 'face')),
      ),
    done: () => pairs().every((o) => !o.mv && o.plan[0]?.k === 'face' && E.dist(o, door()) < 5),
  },
  {
    name: 'Challenge',
    why: 'Your officers shout a challenge as soon as they see someone armed. On Justified, they only shoot at someone who is about to shoot.',
    scope: 'you',
    at: door,
    what: 'door',
    orders: ['Open quietly'],
    given: () => plan().some((s) => onDoor(s, 'open')),
    done: () => known(WHO)?.look === 'up',
  },
  {
    name: 'Arrest',
    why: 'His hands are up. In a real mission, someone who is left alone may pick the gun up again, so do not wait.',
    scope: 'you',
    at: () => known(WHO) || door(),
    what: 'man with his hands up',
    orders: ['Arrest'],
    given: () => plan().some((s) => s.k === 'arrest') || told('arrest'),
    done: () => ui.view.over === 'won',
  },
];
/** Which part it is now. */
let part = 0;
const now = () => PARTS[Math.min(part, PARTS.length - 1)];
/** What the player has to do next, and where. */
function cue(): { text: string; at: 'map' | 'menu' | 'go' | Scope } {
  const p = now(),
    pick = hand.touch ? 'Tap' : 'Click';
  if (p.given())
    return { text: ui.view.turn > 1 && !ui.hist.length ? `${pick} Go to carry on.` : `${pick} Go.`, at: 'go' };
  if (ui.scope !== p.scope)
    return { text: `${pick} ${p.scope === 'team' ? 'Team, for Blue and Green' : 'You, for yourself'}.`, at: p.scope };
  if (ui.menu && p.orders.length && onTopic()) return { text: `Choose “${p.orders[0]}”.`, at: 'menu' };
  return { text: `${pick} the marked ${p.what}.`, at: 'map' };
}
/** The open menu is about what this part is about. */
const onTopic = () => !!ui.menu && E.same(ui.menu.to, now().at());

// ---- What may be ordered
const LATER = 'Not in this step';
/** Orders that can do no harm at any time. */
const ALWAYS = [
  'Walk here',
  'Look at',
  'Look at a spot',
  'Wait 1 second',
  COMMANDS.follow,
  COMMANDS.hold,
  COMMANDS.look,
];
/** The whole menu, as in a mission, with only what this part is about to choose from. */
export const lessonItems = (l: Item[]): Item[] =>
  l.map(([label, act, no]) => [
    label,
    act,
    no || (ALWAYS.includes(label) || (onTopic() && now().orders.includes(label)) ? null : LATER),
  ]);
/** Why the orders as they stand would run ahead of the lesson, or nothing. */
export function notYet(): string | null {
  const last = part === PARTS.length - 1,
    d = door().id,
    fine = (s: Step) =>
      ['face', 'wait', 'stick', 'mark'].includes(s.k) ||
      (s.k === 'move' && (['Reception', 'Outside'].includes(E.zone(s.to)!) || (last && E.zone(s.to) === ROOM))) ||
      (s.k === 'camera' && s.d === d && part >= 1) ||
      (s.k === 'open' && s.d === d && part >= 3) ||
      (s.k === 'arrest' && last),
    allowed = (c: Command) =>
      ['follow', 'hold', 'look', 'stick'].includes(c.k) ||
      (c.k === 'camera' && c.d === d && part >= 1) ||
      (c.k === 'stack' && c.d === d && part >= 2) ||
      (c.k === 'arrest' && last);
  if (Object.values(ui.orders.officers).some((o) => o.mode === 'aggressive'))
    return 'Everyone stays on Justified in this exercise.';
  return plan().every(fine) && Object.values(ui.orders.cmd).every(allowed)
    ? null
    : 'That comes later. The card says what to do now.';
}

// ---- The card
let drawn = '';
export function drawLesson() {
  const el = $('coach');
  $('game').classList.toggle('lesson', M.DRILL);
  el.hidden = !M.DRILL;
  if (!M.DRILL) return;
  if (!ui.playing) {
    if (ui.view.turn === 1) part = 0;
    while (part < PARTS.length && PARTS[part].done()) part++;
  }
  const p = now(),
    over = part === PARTS.length,
    c = ui.playing || over ? null : cue(),
    html = `<div class="head"><b>${part + +!over} of ${PARTS.length}: ${p.name}</b><button data-leave="1">Skip</button></div>
    <p>${p.why}</p><p class="cue">${c ? c.text : over ? 'Done.' : 'Watch how it goes.'}</p>`;
  if (html !== drawn) el.innerHTML = drawn = html;
  for (const b of document.querySelectorAll('#game button.cued')) b.classList.remove('cued');
  if (!c || c.at === 'map') return;
  const what =
    c.at === 'go'
      ? '#go'
      : c.at === 'menu'
        ? '#menu .item:not(.esc, :disabled)'
        : `:is(#scopes, #crew) button[data-scope="${c.at}"]`;
  for (const b of document.querySelectorAll<HTMLElement>(what))
    if (c.at !== 'menu' || b.querySelector('span')!.textContent === p.orders[0]) b.classList.add('cued');
}
/** Marks on the map what the card asks for. */
export function cueOnMap(): string {
  const to = !ui.playing && part < PARTS.length && cue().at === 'map' && now().at();
  return to && to.f === ui.floor ? `<g class="cue">${Art.target(to, '#ffb52e')}</g>` : '';
}

// ---- Before and after it
/** Whether the player has finished the introduction, or skipped it. */
export const lessonSeen = () => !!store.get('intro');
$('coach').addEventListener('click', (ev) => {
  if (button(ev)) store.set('intro', true);
});
/** Its line on the mission select. first: this is where to begin. */
export const lessonRow = (first: boolean) =>
  `<button class="job intro ${first ? 'next' : ''}" data-lesson="1"><span class="no">${icon(ICON.camera, 22)}</span><span class="what"><b>Introduction</b><small>${first ? 'New here? Learn the basics in a few turns.' : 'The basics, in a few turns.'}</small></span></button>`;
export const startLesson = () =>
  start({ type: 'new', map: lesson.id, setup: { start: 0, gear: usualGear(), crew: setup.crew } });
/** What comes instead of the debrief. debrief.ts listens to its buttons. */
export async function endLesson() {
  store.set('intro', true);
  await refreshStanding();
  Sound.scene(true, false);
  Sound.setMusic('theme');
  $('end').innerHTML =
    D.picture(false) +
    `<div class="in"><h1>Exercise over</h1><div class="sheet"><p class="say">Sergeant Moss is under arrest, and nobody fired a shot. You will do these five things in every mission.</p>
    <ul class="learnt">${PARTS.map((p) => `<li>${icon(ICON.done, 20)}<b>${p.name}</b></li>`).join('')}</ul>
    <p>Real suspects may refuse, run, hide or only pretend to give up. Hostages are in there with them, and every arrest is worth more than a shot.</p></div>
    <div class="btns"><button class="alt" data-e="all">All missions</button><button class="alt" data-e="same">Play it again</button><button class="big" data-e="brief">Next: ${esc(titleOf(nextUp())!)}</button></div></div>`;
  showScreen('end');
}

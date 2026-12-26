import * as Sound from './sound.ts';
import * as Art from './art.ts';
import { drawLesson } from './lesson.ts';
import { E, M } from './rules.ts';
import { COMMANDS, WEAPON, callsign, type ItemId, type Officer, type Pair, type Step } from '@kcb/rules';
import { $, effects, esc, hand, motion, phone } from './dom.ts';
import { hints } from './hints.ts';
import { KEYS, label, type KeyName } from './keys.ts';
import { drawLog, logOpen } from './log.ts';
import { SEL, clock, wide } from './map.ts';
import { drawMenu, target } from './menu.ts';
import { flashesLeft, idle, isOn, markGiven, markWaiting, myEnd, the, undoable, who4 } from './orders.ts';
import { cap, li, secs, soFar } from './radio.ts';
import { threat } from './refresh.ts';
import { rulebook } from './rulebook.ts';
import { profile } from './squad.ts';
import { drawStatus } from './status.ts';
import { floors, SCOPES, locked, me, men, plan, scopesUp, ui, type Group, type Panel } from './state.ts';

// ---- Panels
export const ACT: Record<string, string> = {
  walk: 'Walk',
  quiet: 'Crouch',
  queue: 'Waits',
  queue2: 'Waits',
  pass: 'Squeeze by',
  code: 'Holds',
  camera: 'Camera',
  listen: 'Listen',
  open: 'Open',
  pick: 'Pick lock',
  disarm: 'Disarm',
  kick: 'Kick',
  ram: 'Ram',
  breach: 'Shoot lock',
  sensor: 'Sensor',
  stick: 'Light stick',
  gas: 'Tear gas',
  throwcam: 'Throwing',
  smoke: 'Smoke',
  aid: 'First aid',
  mic: 'Listen',
  mirror: 'Mirror',
  pepper: 'Spray',
  taser: 'Taser',
  charge: 'Set charge',
  blow: 'Blow',
  flash: 'Flashbang',
  face: 'Look',
  wait: 'Wait',
  arrest: 'Arrest',
  secure: 'Secure',
  bag: 'Bag it',
  defuse: 'Make safe',
  check: 'Check',
  treat: 'Treat',
  wedge: 'Wedge',
  cut: 'Cut music',
  release: 'Release doors',
  nosight: 'No clear throw',
  knock: 'Knock',
  stunned: 'Stunned',
  stopped: 'Stopped',
  engage: 'Engages',
  cover: 'Cover',
  down: 'Down',
};
export const KIND = (a: string) =>
  ['walk', 'quiet', 'pass'].includes(a)
    ? 'm'
    : ['nosight', 'stunned', 'down', 'stopped'].includes(a)
      ? 'b'
      : ['queue', 'queue2', 'code', 'wait', 'cover'].includes(a)
        ? ''
        : 'a';
/** One of each, and how the plural ends. Things that never run out have no number. */
const LEFT: Record<ItemId, [one: string, more?: string]> = {
  flash: ['flashbang', 's'],
  charge: ['charge', 's'],
  wedge: ['wedge', 's'],
  camera: ['camera'],
  ram: ['ram'],
  shield: ['shield'],
  gas: ['tear gas', ''],
  smoke: ['smoke grenade', 's'],
  mask: ['gas mask'],
  pepper: ['pepper spray', ''],
  taser: ['taser shot', 's'],
  sensor: ['sensor', 's'],
  firstaid: ['first aid kit', 's'],
  wallmic: ['wall microphone'],
  bombkit: ['bomb kit'],
  mirror: ['corner mirror'],
  throwcam: ['throwable camera', 's'],
};
/** What these officers carry between them at this moment. */
export const kitText = (l: Officer[]) =>
  [
    ...new Set(
      l.map(
        (o) => WEAPON[o.weapon].name + (o.ammo ? ` (${o.ammo === 'pierce' ? 'armour-piercing' : 'hollow-point'})` : ''),
      ),
    ),
  ]
    .join(' and ')
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase()) +
  (Object.keys(LEFT) as ItemId[])
    .map((k) => {
      const n = l.reduce((a, o) => a + o[k], 0),
        [one, more] = LEFT[k];
      return !n ? '' : ', ' + (more === undefined ? one : n + ' ' + one + (n > 1 ? more : ''));
    })
    .join('');
const STEP: Partial<Record<Step['k'], string>> = {
  mark: 'Give the mark',
  stick: 'Light stick',
  wait: 'Wait',
  face: 'Look',
  ahead: 'Look ahead',
  flash: 'Flashbang',
  arrest: 'Arrest',
  check: 'Check',
  secure: 'Secure',
  bag: 'Bag the evidence',
  defuse: 'Make the bomb safe',
  camera: 'Camera under door',
  listen: 'Listen',
  open: 'Open quietly',
  disarm: 'Disarm',
  kick: 'Kick door',
  ram: 'Ram door',
  breach: 'Shoot the lock',
  sensor: 'Set sensor',
  gas: 'Tear gas',
  smoke: 'Smoke',
  aid: 'First aid',
  mic: 'Wall microphone',
  mirror: 'Corner mirror',
  throwcam: 'Throw camera',
  pepper: 'Pepper spray',
  taser: 'Taser',
  charge: 'Set charge',
  blow: 'Detonate',
  knock: 'Knock',
  wedge: 'Wedge',
  cut: 'Cut the music',
  release: 'Release the doors',
};
const clearing = (zone?: string) => (zone ? 'Clear ' + the(zone) : 'Clear the room');
export const stepText = (s: Step) =>
  s.k === 'move'
    ? s.quiet
      ? 'Crouch'
      : 'Walk'
    : s.k === 'sweep'
      ? clearing(ui.view.sweeps[s.g]?.zone)
      : s.k === 'order'
        ? s.c.zone
          ? clearing(s.c.zone)
          : COMMANDS[s.c.k]
        : STEP[s.k] || s.k;
/** Your plan in words. While you clear a room, the steps that lead up to it go without saying. */
const planText = (l: Step[]) => {
  const i = l.findIndex((s) => s.k === 'sweep');
  return l
    .filter((s, n) => n >= i || ('auto' in s && s.auto))
    .map(stepText)
    .join(', ');
};
export const k = (a: KeyName) => `<kbd>${label(KEYS[a])}</kbd>`;
export function hint() {
  if (ui.tool === 'face') return 'Pick a spot to look at.';
  if (ui.tool === 'flash') return 'Pick where the flashbang lands. It needs a clear line.';
  if (ui.tool === 'throwcam') return 'Pick where the camera lands. It needs a clear line.';
  if (ui.tool === 'gas') return 'Pick where the tear gas lands. It needs a clear line.';
  if (ui.tool === 'smoke') return 'Pick where the smoke grenade lands. It can’t go through walls.';
  if (M.DRILL) return ''; // the lesson's own card says what to do
  if (ui.menu) return hand.touch ? 'Slide to an order and let go, or tap one.' : 'Pick an order, or press its number.';
  const act = ui.pv.frames.at(-1)!.officers.find((o) => o.id === ui.view.player)!.act;
  const keep = ui.pv.log.find((e) => e.type === 'cant' && e.who === ui.view.player);
  if (keep && !/^(Too far|No clear)/.test(keep.text!)) return keep.text + '.';
  if (keep || act === 'nosight')
    return (
      (keep && /far/.test(keep.text!) ? 'Too far to throw. ' : 'No clear line to throw. ') +
      (hand.touch ? 'Undo takes it back.' : label(KEYS.undo) + ' to undo.')
    );
  if (markWaiting() && !markGiven()) return 'Your team waits for your mark, or for you to open their door.';
  const cmd = Object.values(ui.orders.cmd).find((c) => c.k === 'blow');
  if (cmd && E.SIDES[cmd.d!].some((p) => E.same(p, myEnd())))
    return 'Careful: you are standing in front of the charge.';
  if (ui.view.clear)
    return `All suspects are secured. Keep looking, or ${hand.touch ? 'tap Finish the mission' : 'press Enter to finish'}.`;
  if (threat()) return 'A hostage is at gunpoint.';
  if (hand.touch && ui.view.turn === 1 && !plan().length && !Object.keys(ui.orders.cmd).length)
    return ui.scope === 'you'
      ? 'Tap a spot to walk. Hold a finger on anything for its orders.'
      : 'Hold a finger on a door, spot or person for orders.';
  if (ui.scope !== 'you')
    return (
      'Pick a door, a spot or a person to give ' + (ui.scope === 'team' ? 'the team' : cap(ui.scope)) + ' an order.'
    );
  const none = idle();
  if (none.length && none.length < 3) return 'No orders yet: ' + none.map(cap).join(', ') + '.';
  return plan().length
    ? 'Drag the preview to check your timing, then Go.'
    : ui.view.turn === 1
      ? wide
        ? 'Drag the map to look around. Pick a spot to walk to it.'
        : 'Pick a spot to walk to, or choose Team and pick a door.'
      : 'Plan your move, or press Go.';
}
export function panels() {
  const src = ui.playing ? ui.playing.frames : ui.pv.frames,
    F = ui.playing ? ui.playing.frames[ui.playing.i] : src[0],
    N = ui.view.rules.turnTicks,
    busy = locked(),
    g = $('game');
  g.classList.toggle('live', !!ui.playing && !ui.playing.hush);
  g.classList.toggle('hush', !!ui.playing && ui.playing.hush);
  const small = phone.matches,
    now = secs({ turn: ui.playing ? ui.playing.turn : ui.view.turn, t: ui.playing ? ui.playing.i : 0 });
  const mode = (l: Officer[], w: Group) => {
      const agg = l.length && l.every((o) => ui.orders.officers[o.id].mode === 'aggressive');
      return `<button class="roe ${agg ? 'agg' : ''}" data-mode="${w}" ${busy || !l.length ? 'disabled' : ''}>${agg ? 'Aggressive' : 'Justified'}${k('mode').replace('<kbd', w === ui.scope || (ui.scope === 'team' && w === 'blue') ? '<kbd' : '<kbd class="rest"')}</button>`;
    },
    hurt = (l: Officer[]) =>
      l
        .filter((o) => o.hp > 0 && o.hp < o.max)
        .map(
          (o) =>
            `${o.id === ui.view.player ? 'You are' : `${profile(o.id).name} (${callsign(o)}) is`} wounded, ${o.hp} of ${o.max} left`,
        )
        .join('. ');
  const card = (w: Group, name: string, l: Officer[], task: string) => {
    const up = l.filter((o) => o.hp > 0),
      h = hurt(l);
    return l.length
      ? `<div class="crew ${w} ${ui.scope === w || (ui.scope === 'team' && w !== 'you') ? 'on' : ''}"><div class="row">${l.map((o) => `<i class="num ${o.hp > 0 ? (o.hp < o.max ? 'hit' : '') : 'out'}" title="${esc(profile(o.id).name)}" style="font-style:normal">${o.id === ui.view.player ? Art.starBadge() : callsign(o)}</i>`).join('')}<button class="name" data-scope="${w}" ${busy || !up.length ? 'disabled' : ''}>${name}</button>${mode(up, w)}</div><div class="task" title="${esc(task)}">${up.length ? esc(task) : 'Down'}</div>${
          up.length
            ? `<div class="togs">${(w === 'you'
                ? [
                    ['quiet', 'Crouch', ui.orders.tog.you.quiet],
                    ['stop', 'Stop on contact', ui.orders.tog.you.stop],
                  ]
                : [
                    ['quiet', 'Crouch', ui.orders.tog[w].quiet],
                    ['stop', 'Stop on contact', ui.orders.tog[w].stop],
                    ['mark', 'On my mark', ui.orders.tog[w].mark],
                  ]
              )
                .map(
                  ([a, t, on]) =>
                    `<button class="tg ${on ? 'yes' : ''}" data-tog="${w}:${a}" aria-pressed="${!!on}" ${busy ? 'disabled' : ''}>${t}</button>`,
                )
                .join('')}</div><small>${esc(kitText(up))}</small>`
            : ''
        }${h ? `<small class="hurt">${h}</small>` : ''}</div>`
      : '';
  };
  const task = (el: Pair) => {
      const c = ui.orders.cmd[el];
      return c
        ? COMMANDS[c.k] +
            (c.k !== 'stick' && c.stick ? ', light stick' : '') +
            (c.zone ? ': ' + c.zone.toLowerCase() : c.d !== undefined ? ': ' + E.DOORS[c.d].name.toLowerCase() : '')
        : men(el).some((o) => o.plan[0] && o.plan[0].k === 'hold' && o.plan[0].code === 'M')
          ? 'Ready, waiting for your mark'
          : (men(el).some((o) => o.halt) ? 'Stopped. Next: ' : '') + ui.view.task[el];
    },
    mine = planText(plan()) || 'No orders yet',
    count = (f: number) => F.officers.filter((o) => o.f === f && o.hp > 0).length;
  // The cards of a phone only have room for who it is, so what the selected group does stands beside the time
  $('status').textContent = ui.playing
    ? now
    : small
      ? `${now}  ${(ui.scope === 'you' ? (['you'] as const) : who4())
          .filter((q) => q === 'you' || men(q).length)
          .map((q) => `${cap(q)}: ${q === 'you' ? mine : task(q)}`)
          .join('. ')}`
      : now + '. Time is stopped';
  $('crew').innerHTML =
    card('you', 'You', [me()], mine) +
    (small
      ? `<div class="crew both ${ui.scope === 'team' ? 'on' : ''}"><div class="row"><button class="name" data-scope="team" ${busy || !scopesUp().includes('team') ? 'disabled' : ''}>Team</button></div></div>`
      : '') +
    (['blue', 'green'] as const)
      .map((el) =>
        card(
          el,
          cap(el),
          ui.view.officers.filter((o) => o.el === el),
          task(el),
        ),
      )
      .join('') +
    `<div class="floors">${floors()
      .map(
        (name, f) =>
          `<button data-floor="${f}" class="${ui.floor === f ? 'on' : ''} ${ui.hot[f] && ui.floor !== f ? 'hot' : ''}"><b>${name} <kbd>${f + 5}</kbd></b><span>${count(f)} officer${count(f) === 1 ? '' : 's'}</span></button>`,
      )
      .join('')}</div><ul id="feed">${feed()}</ul>`;
  document.body.classList.toggle('aim', !!ui.menu);
  document.body.style.setProperty('--sel', SEL[ui.scope]);
  $('scopes').innerHTML = SCOPES.map(
    ([q, t], i) =>
      `<button data-scope="${q}" class="${ui.scope === q ? 'on' : ''}" ${busy || !scopesUp().includes(q) ? 'disabled' : ''}>${t}<kbd>${i + 1}</kbd></button>`,
  ).join('');
  // short: what stands on the button of a phone
  const words = (t: string, short?: string) => (small && short ? `<span aria-label="${t}">${short}</span>` : t);
  const Tg = (a: KeyName, t: string, on: string, short?: string) =>
    `<button class="act tog ${on}" data-do="${a}" aria-pressed="${on === 'half' ? 'mixed' : !!on}" ${busy ? 'disabled' : ''}>${words(t, short)}${k(a)}</button>`; // stays on until pressed again: a small switch shows which
  const B = (a: KeyName, t: string, x = false, on = false, short?: string) =>
      `<button class="act ${ui.tool === a || on ? 'on' : ''}" data-do="${a}" ${busy || x ? 'disabled' : ''}>${words(t, short)}${k(a)}</button>`,
    noMark = !markWaiting() || plan().some((s) => s.k === 'mark');
  // Every action has its own slot, as wide as the widest thing that can stand in it, so nothing moves when you switch between you and the team
  const slot = (mine: string, theirs: string) => {
      const [a, b] = ui.scope === 'you' ? [mine, theirs] : [theirs, mine],
        rest = (h: string) =>
          h.replace('<button', '<button tabindex="-1" aria-hidden="true"').replace(/ data-do="\w+"/, '');
      return `<span class="slot">${a}${b === a ? '' : `<span class="rest">${rest(b)}</span>`}</span>`;
    },
    same = (b: string) => slot(b, b);
  const find = same(B('door', 'Door', false, ui.menu?.kind === 'door')) + same(B('suspect', 'Person', !target())),
    agg = (ui.scope === 'you' ? [me()] : ui.scope === 'team' ? men('blue').concat(men('green')) : men(ui.scope)).every(
      (o) => ui.orders.officers[o.id].mode === 'aggressive',
    );
  // On a phone the cards have no room for switches, doors and people are easy to tap, and Undo stands above Go
  $('acts').innerHTML =
    (small
      ? `<button class="act mode ${agg ? 'agg' : ''}" data-do="mode" ${busy ? 'disabled' : ''}>${agg ? 'Aggressive' : 'Justified'}</button>`
      : find) +
    slot(B('follow', 'Fall in', !men('blue').concat(men('green')).length), B('follow', 'Follow')) +
    slot(B('face', 'Look at', false, false, 'Look'), B('hold', 'Hold')) +
    slot(
      B('flash', 'Flashbang (' + flashesLeft() + ')', flashesLeft() < 1, false, 'Flash (' + flashesLeft() + ')'),
      Tg('onmark', 'On my mark', ui.scope === 'you' ? '' : isOn('mark'), 'On mark'),
    ) +
    same(B('mark', 'Give mark', noMark)) +
    same(Tg('quiet', 'Crouch', isOn('quiet'))) +
    (small ? '' : same(B('undo', 'Undo', !undoable()))) +
    same(B('stick', 'Light stick', false, false, 'Stick')) +
    same(Tg('stop', 'Stop on contact', isOn('stop'), 'Auto-stop')) +
    (small ? find : '');
  $('side').innerHTML = small
    ? `<button data-panel="toggle">${ui.panel ? 'Close' : 'Menu'}</button><button data-do="log" class="${logOpen ? 'on' : ''}" aria-pressed="${logOpen}" aria-controls="log" aria-label="Radio log">Log</button><button data-do="replay" ${ui.playing || !ui.canReplay ? 'disabled' : ''}>Replay</button>${ui.tool ? '<button data-cancel="1">Cancel</button>' : `<button data-do="undo" ${busy || !undoable() ? 'disabled' : ''}>Undo</button>`}`
    : '';
  const i = ui.view.officers.findIndex((o) => o.id === ui.view.player),
    segs: { a: string; s: number; e: number }[] = [];
  src.forEach((f, t) => {
    if (!t) return;
    const a = f.officers[i].act,
      l = segs.at(-1);
    if (l && l.a === a) l.e = t;
    else segs.push({ a, s: t - 1, e: t });
  });
  $('track').innerHTML =
    segs
      .filter((s) => !['hold', 'follow'].includes(s.a))
      .map(
        (s) =>
          `<span class="seg ${KIND(s.a)}" title="${ACT[s.a] || ''}" style="left:${(100 * s.s) / N}%;width:${(100 * (s.e - s.s)) / N}%">${s.e - s.s > 5 ? ACT[s.a] || '' : ''}</span>`,
      )
      .join('') + '<i></i>';
  $('go').querySelector('span')!.textContent = ui.playing ? 'Skip' : 'Go';
  $('go').disabled = !ui.playing && !!ui.view.over;
  const none = ui.playing ? [] : idle();
  $('go').classList.toggle('open', none.length > 0);
  $('go').title = none.length ? 'No orders yet: ' + none.map(cap).join(', ') : '';
  $('idle')
    .querySelectorAll('i')
    .forEach((e) => e.classList.toggle('on', none.includes(e.dataset.q as Group)));
  $('replay').disabled = !!ui.playing || !ui.canReplay;
  $('scrub').max = String(N);
  $('scrub').disabled = !!ui.playing;
  $('replay').querySelector('kbd')!.textContent = label(KEYS.replay);
  drawLog();
  drawStatus();
  drawPanel();
  drawMenu();
  drawLesson();
  clock();
}
export const feed = () => soFar().slice(0, 4).map(li).join('');
// ---- The settings menu, and the pages it leads to
const top = (title: string, back = true) =>
  `<div class="top">${back ? '<button data-panel="settings">Back</button>' : ''}<h2>${title}</h2><button data-panel="close">Close</button></div>`;
const toggle = (name: string, text: string, on: boolean, key = '') =>
  `<button class="tg ${on ? 'yes' : ''}" data-set="${name}" aria-pressed="${on}">${text}${key}</button>`;
const slider = (kind: Sound.Kind, text: string) => {
  const v = Math.round(Sound.levels[kind] * 100);
  return `<label class="vol"><span>${text}</span><input type="range" data-volume="${kind}" min="0" max="100" value="${v}"><output>${v}</output></label>`;
};
/** Only a mission can be left or saved, and only a mission has keys. */
const missionTiles = () =>
  `<div class="tiles"><button data-leave="1">Leave</button>${M.DRILL || ui.view.setup.run ? '' : `<button data-do="save" ${locked() ? 'disabled' : ''}>Save${k('save')}</button>`}<button data-panel="keys">${phone.matches ? 'Touch' : 'Keys'}${k('keys')}</button>${phone.matches && document.fullscreenEnabled ? '<button data-full="1">Full screen</button>' : ''}</div>`;
const PAGES: Record<Panel, () => string> = {
  settings: () => {
    const playing = !$('game').hidden;
    return `${top('Settings', false)}${playing ? missionTiles() : ''}<h2>Help</h2><div class="tiles"><button data-panel="rules">Rules${playing ? k('rules') : ''}</button><button data-set="again" ${hints.fresh ? 'disabled' : ''}>Repeat hints</button></div>${toggle('hints', 'Hints during play', hints.on)}<h2>Sound</h2>${toggle('sound', 'All sound', Sound.levels.on, playing ? k('sound') : '')}${slider('effects', 'Effects')}${slider('background', 'Background')}${slider('music', 'Music')}<p class="note">Background is the weather and the hum of the room.</p><h2>Motion and light</h2>${toggle('motion', 'Reduced motion', motion.less)}${toggle('effects', 'Flashing lights and shaking', effects.on)}`;
  },
  rules: () => top('Rules') + rulebook.html(),
  keys: () =>
    phone.matches
      ? `${top('Touch')}<ul><li><b>Hold</b> a finger on a door, a person, an officer or the floor to fan out the orders. Slide to one and let go.</li><li><b>Tap</b> the floor to walk there. Tap a door or a person for its orders.</li><li><b>Two fingers</b> move and zoom the map. One finger drags it.</li><li><b>Tap a group</b> on the left to give it orders.</li></ul>`
      : `${top('Keys')}<p>Pick a key to change it. 1 to 4 pick you, the team, Blue or Green. 5 and 6 show the ground floor or the other one. With a menu open, numbers choose from it, and 0 and - the tenth and eleventh line. Arrows walk one tile, Space is Go, Enter finishes a mission when only optional objectives are left, and Esc closes what is open or opens the settings. Right-click a spot for every order there. Drag a map that is bigger than the screen to look around.</p>${NAMES.map(([a, t]) => `<div class="row"><button class="key ${ui.asking === a ? 'ask' : ''}" data-key="${a}">${ui.asking === a ? 'Press' : label(KEYS[a])}</button><span>${t}</span></div>`).join('')}<button class="wide" data-key="reset">Restore the usual keys</button>`,
};
export function drawPanel() {
  const el = $('panel'),
    at = document.activeElement;
  $('settingsB').setAttribute('aria-expanded', String(!!ui.panel));
  el.hidden = !ui.panel;
  if (!ui.panel) return;
  const inside = el.contains(at) && at !== el;
  // A slider in the player's hand stays there
  if (inside && at!.matches('input:active') && el.dataset.page === ui.panel) return;
  const mark = inside && [...at!.attributes].find((a) => a.name.startsWith('data-')),
    scroll = el.dataset.page === ui.panel ? el.scrollTop : 0;
  el.dataset.page = ui.panel;
  el.innerHTML = PAGES[ui.panel]();
  el.scrollTop = scroll;
  if (mark) el.querySelector<HTMLElement>(`[${mark.name}="${mark.value}"]`)?.focus({ preventScroll: true });
}
export const say = (t: string) => {
  $('msg').textContent = t;
};
export const NAMES: [KeyName, string][] = [
  ['next', 'Next of you, the team, Blue and Green'],
  ['door', 'Nearest door, then the next one'],
  ['suspect', 'Nearest known suspect or hostage, or something you have found'],
  ['floor', 'Show the other floor'],
  ['mode', 'Justified or aggressive'],
  ['face', 'Look at a spot'],
  ['flash', 'Throw a flashbang'],
  ['wait', 'Wait 1 second'],
  ['stick', 'Drop a light stick, to mark a room'],
  ['stop', 'Stop on contact'],
  ['quiet', 'Crouch: slower and quieter'],
  ['follow', 'Follow, or Fall in'],
  ['hold', 'Hold'],
  ['onmark', 'Orders wait for my mark'],
  ['mark', 'Give the mark'],
  ['undo', 'Undo'],
  ['replay', 'Replay the last turn'],
  ['save', 'Save'],
  ['log', 'Show or hide the radio log'],
  ['status', 'Objectives in full or on one line'],
  ['sound', 'Sound on or off'],
  ['keys', 'This list'],
  ['rules', 'The rules'],
];

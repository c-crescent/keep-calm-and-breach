import * as Sound from './sound.ts';
import * as Art from './art.ts';
import { E } from './rules.ts';
import { D } from './story.ts';
import { COMMANDS, WEAPON, callsign, type Look, type Officer, type Pair, type Step } from '@kcb/rules';
import { $, effectsSwitch, esc } from './dom.ts';
import { KEYS, label, type KeyName } from './keys.ts';
import { SEL, clock, wide } from './map.ts';
import { drawMenu, target } from './menu.ts';
import { flashesLeft, idle, isOn, markGiven, markWaiting, myEnd, undoable } from './orders.ts';
import { cap, li, lines, secs } from './radio.ts';
import { threat } from './refresh.ts';
import { FLOORS, SCOPES, everyone, known, locked, me, men, music, plan, scopesUp, ui, type Group } from './state.ts';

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
  charge: 'Set charge',
  blow: 'Blow',
  flash: 'Flashbang',
  face: 'Look',
  wait: 'Wait',
  arrest: 'Arrest',
  secure: 'Secure',
  check: 'Check',
  treat: 'Treat',
  wedge: 'Wedge',
  cut: 'Cut music',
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
/** What someone carries. */
type Carried = Pick<Officer, 'weapon' | 'flash' | 'charge' | 'wedge' | 'camera'>;
export const kitText = (l: Carried[]) => {
  const n = (k: 'flash' | 'charge' | 'wedge' | 'camera') => l.reduce((a, o) => a + o[k], 0),
    many = (c: number, w: string) => (c ? [c + ' ' + w + (c > 1 ? 's' : '')] : []);
  return (
    [...new Set(l.map((o) => WEAPON[o.weapon].name))]
      .join(' and ')
      .toLowerCase()
      .replace(/^./, (c) => c.toUpperCase()) +
    [
      ...many(n('flash'), 'flashbang'),
      ...many(n('charge'), 'charge'),
      ...many(n('wedge'), 'wedge'),
      ...(n('camera') ? ['camera'] : []),
    ]
      .map((x) => ', ' + x)
      .join('')
  );
};
const STEP: Partial<Record<Step['k'], string>> = {
  mark: 'Give the mark',
  wait: 'Wait',
  face: 'Look',
  ahead: 'Look ahead',
  flash: 'Flashbang',
  arrest: 'Arrest',
  check: 'Check',
  secure: 'Secure',
  camera: 'Camera under door',
  listen: 'Listen',
  open: 'Open quietly',
  kick: 'Kick door',
  charge: 'Set charge',
  blow: 'Detonate',
  knock: 'Knock',
  wedge: 'Wedge',
  cut: 'Cut the music',
};
export const stepText = (s: Step) => (s.k === 'move' ? (s.quiet ? 'Crouch' : 'Walk') : STEP[s.k] || s.k);
export const k = (a: KeyName) => `<kbd>${label(KEYS[a])}</kbd>`;
export function hint() {
  if (ui.tool === 'face') return 'Pick a spot to look at.';
  if (ui.tool === 'flash') return 'Pick where the flashbang lands. It needs a clear line.';
  if (ui.menu) return 'Pick an order, or press its number.';
  const act = ui.pv.frames.at(-1)!.officers.find((o) => o.id === ui.view.player)!.act;
  const keep = ui.pv.log.find((e) => e.type === 'cant' && e.who === ui.view.player);
  if (keep || act === 'nosight')
    return (
      (keep && /far/.test(keep.text!) ? 'Too far to throw. ' : 'No clear line to throw. ') +
      label(KEYS.undo) +
      ' to undo.'
    );
  if (markWaiting() && !markGiven()) return 'Your team waits for your mark, or for you to open their door.';
  const cmd = Object.values(ui.orders.cmd).find((c) => c.k === 'blow');
  if (cmd && E.SIDES[cmd.d!].some((p) => E.same(p, myEnd())))
    return 'Careful: you are standing in front of the charge.';
  if (threat()) return 'A hostage is at gunpoint.';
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
/** How long the wounded hostage has left. It keeps its place in the bar after it stops. */
function countdown() {
  const c = ui.view.clock;
  if (!c) return '';
  const past = ui.playing && ui.playing.turn === ui.view.turn ? Math.floor(ui.playing.i / 10) : 0,
    left = Math.max(0, (c.last - ui.view.turn + 1) * 5 - past),
    text = c.end || `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return `<span class="timer ${c.end === 'dead' || (!c.end && left <= 60) ? 'low' : ''}">${cap(D.wounded!.replace('the ', ''))} <b>${text}</b></span>`;
}
/** Whether the music still covers footsteps. */
const musicNow = () =>
  music()
    ? `<span class="timer" title="While the music plays, nobody hears footsteps">Music <b>${music() === 'on' ? 'On' : 'Off'}</b></span>`
    : '';
export function panels() {
  const src = ui.playing ? ui.playing.frames : ui.pv.frames,
    F = ui.playing ? ui.playing.frames[ui.playing.i] : src[0],
    N = ui.view.rules.turnTicks,
    busy = locked(),
    g = $('game');
  g.classList.toggle('live', !!ui.playing && !ui.playing.hush);
  g.classList.toggle('hush', !!ui.playing && ui.playing.hush);
  $('status').textContent =
    secs({ turn: ui.playing ? ui.playing.turn : ui.view.turn, t: ui.playing ? ui.playing.i : 0 }) +
    (ui.playing ? '' : '. Time is stopped');
  const count2 = (kind: string, ...looks: Look[]) =>
      everyone(kind).filter((id) => looks.includes(known(id)!.look)).length,
    sec = count2('s', 'cuffed', 'checked'),
    safe = count2('c', 'secured'),
    dead = count2('c', 'down');
  $('counts').innerHTML =
    countdown() +
    musicNow() +
    `<span><b>${sec}</b> of ${D.intel.suspects} suspects secured</span><span><b>${safe}</b> of ${D.intel.hostages} hostages safe${dead ? `, <b style="color:var(--sus)">${dead} dead</b>` : ''}</span>`;
  const mode = (l: Officer[], w: Group) => {
      const agg = l.length && l.every((o) => ui.orders.officers[o.id].mode === 'aggressive');
      return `<button class="roe ${agg ? 'agg' : ''}" data-mode="${w}" ${busy || !l.length ? 'disabled' : ''}>${agg ? 'Aggressive' : 'Justified'}${k('mode').replace('<kbd', w === ui.scope || (ui.scope === 'team' && w === 'blue') ? '<kbd' : '<kbd class="rest"')}</button>`;
    },
    hurt = (l: Officer[]) =>
      l
        .filter((o) => o.hp > 0 && o.hp < o.max)
        .map((o) => `${o.id === ui.view.player ? 'You are' : callsign(o) + ' is'} wounded, ${o.hp} of ${o.max} left`)
        .join('. ');
  const card = (w: Group, name: string, l: Officer[], task: string) => {
    const up = l.filter((o) => o.hp > 0),
      h = hurt(l);
    return l.length
      ? `<div class="crew ${w} ${ui.scope === w || (ui.scope === 'team' && w !== 'you') ? 'on' : ''}"><div class="row">${l.map((o) => `<i class="num ${o.hp > 0 ? '' : 'out'}" style="font-style:normal">${o.id === ui.view.player ? Art.starBadge() : callsign(o)}</i>`).join('')}<button class="name" data-scope="${w}" ${busy || !up.length ? 'disabled' : ''}>${name}</button>${mode(up, w)}</div><div class="task" title="${esc(task)}">${up.length ? esc(task) : 'Down'}</div>${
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
            (c.zone ? ': ' + c.zone.toLowerCase() : c.d !== undefined ? ': ' + E.DOORS[c.d].name.toLowerCase() : '')
        : men(el).some((o) => o.plan[0] && o.plan[0].k === 'hold' && o.plan[0].code === 'M')
          ? 'Ready, waiting for your mark'
          : (men(el).some((o) => o.halt) ? 'Stopped. Next: ' : '') + ui.view.task[el];
    },
    count = (f: number) => F.officers.filter((o) => o.f === f && o.hp > 0).length;
  $('crew').innerHTML =
    card('you', 'You', [me()], plan().map(stepText).join(', ') || 'No orders yet') +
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
    `<div class="floors">${FLOORS.map((_, f) => `<button data-floor="${f}" class="${ui.floor === f ? 'on' : ''} ${ui.hot[f] && ui.floor !== f ? 'hot' : ''}"><b>${FLOORS[f]} <kbd>${f + 5}</kbd></b><span>${count(f)} officer${count(f) === 1 ? '' : 's'}</span></button>`).join('')}</div><ul id="feed">${feed()}</ul>`;
  document.body.classList.toggle('aim', !!ui.menu);
  document.body.style.setProperty('--sel', SEL[ui.scope]);
  $('scopes').innerHTML = SCOPES.map(
    ([q, t], i) =>
      `<button data-scope="${q}" class="${ui.scope === q ? 'on' : ''}" ${busy || !scopesUp().includes(q) ? 'disabled' : ''}>${t}<kbd>${i + 1}</kbd></button>`,
  ).join('');
  const Tg = (a: KeyName, t: string, on: string) =>
    `<button class="act tog ${on}" data-do="${a}" aria-pressed="${on === 'half' ? 'mixed' : !!on}" ${busy ? 'disabled' : ''}>${t}${k(a)}</button>`; // stays on until pressed again: a small switch shows which
  const B = (a: KeyName, t: string, x = false, on = false) =>
      `<button class="act ${ui.tool === a || on ? 'on' : ''}" data-do="${a}" ${busy || x ? 'disabled' : ''}>${t}${k(a)}</button>`,
    noMark = !markWaiting() || plan().some((s) => s.k === 'mark');
  // Every action has its own slot, as wide as the widest thing that can stand in it, so nothing moves when you switch between you and the team
  const slot = (mine: string, theirs: string) => {
      const [a, b] = ui.scope === 'you' ? [mine, theirs] : [theirs, mine],
        rest = (h: string) =>
          h.replace('<button', '<button tabindex="-1" aria-hidden="true"').replace(/ data-do="\w+"/, '');
      return `<span class="slot">${a}${b === a ? '' : `<span class="rest">${rest(b)}</span>`}</span>`;
    },
    same = (b: string) => slot(b, b);
  $('acts').innerHTML =
    same(B('door', 'Door', false, ui.menu?.kind === 'door')) +
    same(B('suspect', 'Person', !target())) +
    slot(B('follow', 'Fall in', !men('blue').concat(men('green')).length), B('follow', 'Follow')) +
    slot(B('face', 'Look at'), B('hold', 'Hold')) +
    slot(
      B('flash', 'Flashbang (' + flashesLeft() + ')', flashesLeft() < 1),
      Tg('onmark', 'On my mark', ui.scope === 'you' ? '' : isOn('mark')),
    ) +
    same(B('mark', 'Give mark', noMark)) +
    same(Tg('quiet', 'Crouch', isOn('quiet'))) +
    same(B('undo', 'Undo', !undoable())) +
    slot(B('wait', 'Wait'), '') +
    same(Tg('stop', 'Stop on contact', isOn('stop')));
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
  for (const [id, a] of [
    ['saveB', 'save'],
    ['soundB', 'sound'],
    ['logB', 'log'],
    ['keysB', 'keys'],
    ['replay', 'replay'],
  ] as const)
    $(id).querySelector('kbd')!.textContent = label(KEYS[a]);
  $('soundB').firstChild!.textContent = Sound.on ? 'Sound on' : 'Sound off';
  drawPanel();
  drawMenu();
  clock();
}
export const feed = () => (ui.playing ? ui.playing.said : lines()).slice(0, 4).map(li).join('');
export function drawPanel() {
  const el = $('panel');
  el.hidden = !ui.panel;
  if (!ui.panel) return;
  const top = el.scrollTop;
  el.innerHTML =
    ui.panel === 'log'
      ? `<h2>Radio log</h2><ul id="log">${(ui.playing ? ui.playing.said : lines()).map(li).join('')}</ul>`
      : `<h2>Keys</h2><p>Pick a key to change it. 1 to 4 pick you, the team, Blue or Green. 5 and 6 show the ground floor or upstairs. With a menu open, numbers choose from it. Arrows walk one tile, Space is Go and Esc closes. Drag a map that is bigger than the screen to look around.</p>${NAMES.map(([a, t]) => `<div class="row"><button class="key ${ui.asking === a ? 'ask' : ''}" data-key="${a}">${ui.asking === a ? 'Press' : label(KEYS[a])}</button><span>${t}</span></div>`).join('')}<button class="wide" data-key="reset">Restore the usual keys</button><h2 style="margin-top:20px">Sound</h2><input type="range" id="vol" min="0" max="100" value="${Sound.on ? Sound.vol * 100 : 0}" aria-label="Volume"><h2 style="margin-top:20px">Effects</h2>${effectsSwitch()}`;
  el.scrollTop = top;
}
export const say = (t: string) => {
  $('msg').textContent = t;
};
export const NAMES: [KeyName, string][] = [
  ['next', 'Next of you, the team, Blue and Green'],
  ['door', 'Nearest door, then the next one'],
  ['suspect', 'Nearest known suspect or hostage'],
  ['floor', 'Show the other floor'],
  ['mode', 'Justified or aggressive'],
  ['face', 'Look at a spot'],
  ['flash', 'Throw a flashbang'],
  ['wait', 'Wait 1 second'],
  ['stop', 'Stop on contact'],
  ['quiet', 'Crouch: slower and quieter'],
  ['follow', 'Follow, or Fall in'],
  ['hold', 'Hold'],
  ['onmark', 'Orders wait for my mark'],
  ['mark', 'Give the mark'],
  ['undo', 'Undo'],
  ['replay', 'Replay the last turn'],
  ['save', 'Save'],
  ['log', 'Radio log'],
  ['sound', 'Sound on or off'],
  ['keys', 'This list'],
];

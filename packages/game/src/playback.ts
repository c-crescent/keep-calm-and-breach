import * as Sound from './sound.ts';
import { E } from './rules.ts';
import { D } from './story.ts';
import { openFrame, type Frame, type GameEvent, type TurnReport } from '@kcb/rules';
import { timing } from './light.ts';
import { ask } from './connection.ts';
import { debrief } from './debrief.ts';
import { $, motion, esc } from './dom.ts';
import { CAP, draw, people, reveal } from './map.ts';
import { impact, settle } from './impact.ts';
import { desk } from './missions.ts';
import { freshOrders, given } from './orders.ts';
import { panels, say } from './panels.ts';
import { heard, surroundings } from './surroundings.ts';
import { lines, report, secs, who } from './radio.ts';
import { jolt } from './tension.ts';
import { refresh } from './refresh.ts';
import { remember } from './status.ts';
import { me, off, scopesUp, show, ui } from './state.ts';

// ---- Playing a turn: a held breath, then five seconds nobody can stop
export function play(fr: Frame[], turn: number, done: (() => void) | null, opts: { quick?: boolean } = {}) {
  ui.bubbles = [];
  ui.tool = ui.menu = null;
  ui.hot = [0, 0];
  const old = lines();
  ui.playing = {
    frames: fr,
    i: 0,
    turn,
    done,
    hush: !motion.less && !opts.quick,
    replay: opts.quick,
    last: performance.now(),
    said: old,
    zones: fr[0].officers.map((o) => E.zone({ f: o.f, x: Math.round(o.x), y: Math.round(o.y) })),
  };
  ui.looked = false;
  follow(true);
  panels();
  draw();
  say(ui.playing.hush ? 'Stand by.' : 'Moving.');
  if (ui.playing.hush) Sound.play('go', { dry: true });
  else {
    Sound.time(true);
    tick(fr[0]); // what happened as the turn began
  }
  requestAnimationFrame(step);
}
/** Shows the floor that your officer is on, whenever they change floors. */
export function follow(first = false) {
  const P = ui.playing!,
    { f } = P.frames[P.i].officers.find((o) => o.id === ui.view.player)!;
  if (first) P.f = f;
  else if (f !== P.f) ui.floor = P.f = f;
}
let seen = 0;
export function step(now: number) {
  if (!ui.playing) return;
  const P = ui.playing;
  if (P.hush) {
    if (now - P.last < 620) return requestAnimationFrame(step);
    P.hush = false;
    P.last = now;
    Sound.time(true);
    tick(P.frames[0]);
    panels();
    say('Moving.');
  }
  timing(now - seen);
  seen = now;
  let moved = false;
  if (now - P.last > 1000) P.last = now - 100;
  while (ui.playing && now - P.last >= 100) {
    P.last += 100;
    P.i++;
    moved = true;
    if (P.i >= P.frames.length) return finish();
    tick(P.frames[P.i]);
  }
  if (moved) draw();
  const F = P.frames[P.i],
    G = P.frames[Math.min(P.i + 1, P.frames.length - 1)];
  const t = motion.less ? 0 : Math.max(0, Math.min(1, (now - P.last) / 100)), // below 0 while a blow makes time stand still
    [a, b] = [F, G].map((q) => q.officers.find((o) => o.id === ui.view.player)!);
  if (!ui.looked && a.f === ui.floor) reveal(a.f === b.f ? { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t } : a);
  people(F, G, t);
  requestAnimationFrame(step);
}
export const NOISE: Record<string, (e: GameEvent) => string | null | undefined> = {
  door: (e) =>
    /shot out/.test(e.text!)
      ? 'breachgun'
      : /rammed/.test(e.text!)
        ? 'ram'
        : /kicked|holds/.test(e.text!)
          ? 'kick'
          : /charge blows/.test(e.text!)
            ? 'blast'
            : /unlocked|Locked/.test(e.text!)
              ? 'latch'
              : /wedged|set|disarmed|Sensor/.test(e.text!)
                ? 'latch'
                : 'door',
  release: () => 'bolts',
  flash: (e) => (/Breach/.test(e.text!) ? 'blast' : 'flash'),
  blast: () => 'blast',
  bomb: () => 'blast',
  goal: () => 'latch',
  shout: () => 'shout',
  knock: () => 'knock',
  cuff: () => 'cuff',
  call: (e) =>
    /^"|sob/.test(e.text!)
      ? 'cry'
      : /creaks/.test(e.text!)
        ? 'door'
        : /run|steps/i.test(e.text!)
          ? 'step'
          : /crash|falls|Glass/.test(e.text!)
            ? 'crash'
            : 'latch',
  panic: () => 'cry',
  force: () => 'kick',
  hit: (e) => (/down|killed/.test(e.text!) ? 'body' : null),
  shot: (e) => e.gun,
  up: () => 'murmur',
  sensor: () => 'beep',
  stick: () => 'crack',
  gas: () => 'hiss',
  camdown: () => 'crack',
  cambroken: () => 'crash',
  smoke: () => 'hiss',
  cough: () => 'cough',
  pepper: () => 'spray',
  taser: () => 'taser',
  bean: (e) => (/blinded/.test(e.text!) ? 'cough' : 'body'),
  aid: () => 'bandage',
  block: () => 'clang',
  vest: () => 'body',
};
/** Who speaks over the radio. The player is not on their own. */
const RADIO = /^(Control|Lead|Blue|Green)/;
let calmDown = 0,
  fade = 0;
export function tick(F: Frame) {
  const P = ui.playing!;
  let news = false;
  for (const e of F.ev) {
    if (!e.seen) continue;
    const n = NOISE[e.type] && NOISE[e.type](e);
    if (n) Sound.play(n, heard(e));
    if (jolt(e)) Sound.danger(jolt(e));
    if (e.type === 'steps') {
      Sound.play('step', { ...heard(e), v: 1.6 });
      if (P.i % 4 === 0) Sound.play('murmur', { ...heard(e), v: 0.5 });
    }
    const c =
      e.type === 'hit'
        ? e.who && e.who[0] === 'o'
          ? /is down/.test(e.text!)
            ? 'Officer down!'
            : 'Hit!'
          : 'Hit'
        : e.type === 'door' && /wedge holds/.test(e.text!)
          ? 'Wedge holds'
          : e.type === 'door' && /Locked|holds/.test(e.text!)
            ? 'Locked'
            : e.type === 'bean' && /blinded/.test(e.text!)
              ? 'Blinded'
              : e.type === 'stray' && /goes through/.test(e.text!)
                ? 'Went through'
                : e.type === 'scout' || e.type === 'call'
                  ? e.text
                  : /^(The .* misses|Armour stops)/.test(e.text || '')
                    ? /misses/.test(e.text!)
                      ? 'Missed'
                      : 'Armour stops it'
                    : CAP[e.type];
    ui.bubbles.push({
      ...e,
      at: P.i,
      cap: c,
      lift: ui.bubbles.filter(
        (b) => b.cap && b.f === e.f && P.i - b.at < 13 && Math.abs(b.x - e.x) < 4 && Math.abs(b.y - e.y) < 2,
      ).length,
    });
    if (e.type !== 'steps' && e.f !== ui.floor) ui.hot[e.f] = 1;
    const r = e.type !== 'steps' && report(e);
    if (r) {
      // Teammates and the control room are on the radio. Everyone else is in the building, and heard there
      if (RADIO.test(r.from) && !['shout', 'knock'].includes(e.type)) Sound.talk(r.from, e.type);
      P.said = [{ ...r, turn: e.turn, t: e.t }, ...P.said];
      news = true;
    }
    if (['shot', 'aim', 'threat'].includes(e.type) || (e.type === 'hit' && e.who![0] === 'o')) {
      $('game').classList.add('danger');
      clearTimeout(calmDown);
      calmDown = window.setTimeout(() => $('game').classList.remove('danger'), 1500);
    }
    P.last += impact(e);
  }
  F.officers.forEach((o, i) => {
    if (o.act === 'walk' && P.i % 5 === i % 5)
      Sound.play('step', { ...heard(o), v: o.id === ui.view.player ? 0.5 : 0.3, own: true });
    if (['flash'].includes(o.act) && P.i % 6 === 0) Sound.play('pin', heard(o));
    const z = E.zone({ f: o.f, x: Math.round(o.x), y: Math.round(o.y) });
    if (z && o.hp > 0 && z !== P.zones[i]) {
      P.zones[i] = z;
      if (D.notes[z] && !ui.seenRooms.includes(z) && !P.replay) {
        ui.seenRooms.push(z);
        ui.notes.push({
          turn: P.turn,
          t: P.i,
          from: who(o.id)!,
          v: off(o.id)!.el === 'lead' ? '' : 'v-' + off(o.id)!.el,
          text: D.notes[z],
        });
        P.said = [ui.notes.at(-1)!, ...P.said];
        news = true;
        if (o.f === ui.floor) title(z, D.notes[z]);
      }
    }
  });
  follow();
  surroundings();
  if (news || P.i % 5 === 0) panels();
  else {
    $('status').textContent = secs({ turn: P.turn, t: P.i });
  }
}
export function title(a: string, b: string) {
  const p = $('place');
  p.innerHTML = `<b>${esc(a)}</b><span>${esc(b)}</span>`;
  p.classList.add('on');
  clearTimeout(fade);
  fade = window.setTimeout(() => p.classList.remove('on'), 2600);
}
export function finish() {
  const P = ui.playing!,
    d = P.done;
  for (const F of P.frames.slice(P.i + 1))
    F.officers.forEach((o) => {
      const z = E.zone({ f: o.f, x: Math.round(o.x), y: Math.round(o.y) });
      if (z && o.hp > 0 && D.notes[z] && !P.replay && !ui.seenRooms.includes(z)) {
        ui.seenRooms.push(z);
        ui.notes.push({ turn: P.turn, t: 50, from: who(o.id)!, v: '', text: D.notes[z] });
      }
    });
  settle();
  ui.playing = null;
  ui.bubbles = [];
  ui.scrub = 0;
  Sound.time(false);
  d && d();
  ui.floor = me().f;
  if (!ui.looked) reveal(me());
  refresh();
  if (ui.view.over && !P.replay) setTimeout(debrief, motion.less ? 0 : 900);
}
export async function go() {
  if (ui.playing) return finish();
  if (ui.view.over) return debrief();
  if (ui.waiting) return;
  Sound.start();
  ui.waiting = true;
  let r: TurnReport;
  try {
    const answer = await ask({ type: 'orders', turn: ui.view.turn, orders: given(), desk: desk(null) });
    r = answer.report;
    ui.won = answer.won || null;
  } catch (e) {
    return say((e as Error).message + '.');
  } finally {
    ui.waiting = false;
  }
  ui.canReplay = true;
  ui.frames = r.frames.map(openFrame);
  ui.lastTurn = r.turn;
  remember();
  play(ui.frames, r.turn, () => {
    show(r.view);
    ui.log = ui.log.concat(r.log);
    freshOrders();
    if (!scopesUp().includes(ui.scope)) ui.scope = 'you';
  });
}
/** Ends a mission in which only optional objectives are left. */
export async function complete() {
  if (ui.playing || ui.waiting || ui.view.over || !ui.view.clear) return;
  ui.waiting = true;
  try {
    const r = await ask({ type: 'finish', desk: desk(null) });
    ui.won = r.won;
    show(r.view);
  } catch (e) {
    return say((e as Error).message + '.');
  } finally {
    ui.waiting = false;
  }
  debrief();
}
export async function replay() {
  if (!ui.canReplay || ui.playing || ui.waiting) return;
  if (!ui.frames) {
    const r = (await ask({ type: 'replay' })).report;
    ui.frames = r.frames.map(openFrame);
    ui.lastTurn = r.turn;
  }
  play(ui.frames!, ui.lastTurn, null, { quick: true });
}

import * as Sound from './sound.ts';
import { notYet } from './lesson.ts';
import { E, M } from './rules.ts';
import { ENTRY, type Command, type DoorWork, type Orders, type Step, type Tile } from '@kcb/rules';
import { say } from './panels.ts';
import { cap } from './radio.ts';
import { refresh } from './refresh.ts';
import {
  els,
  locked,
  me,
  men,
  plan,
  scopesUp,
  ui,
  type Group,
  type Scope,
  type Toggle,
  type Toggles,
} from './state.ts';

// ---- State of this screen
// Toggles belong to you, Blue or Green, and stay on from turn to turn. The team's switch stands for both pairs.
export const OFF = (): Toggles => ({
  you: { quiet: false, stop: false },
  blue: { quiet: false, mark: false, stop: false },
  green: { quiet: false, mark: false, stop: false },
});
/** Switches from a save. Older ones kept yours for Stop on contact with your officer, and the pairs had none. */
export const oldSwitches = (tog: Partial<Toggles> = {}): Toggles => {
  const t = OFF();
  t.you.stop = me().stop;
  for (const q of ['you', 'blue', 'green'] as const) Object.assign(t[q], tog[q]);
  return t;
};
export const who4 = (): Group[] => (ui.scope === 'team' ? ['blue', 'green'] : [ui.scope]);
export const low = () => ui.orders.tog.you.quiet;
export const isOn = (a: Toggle, w: Group[] = who4()) => {
  const n = w.filter((q) => ui.orders.tog[q][a]).length;
  return n === 0 ? '' : n === w.length ? 'yes' : 'half';
};
export const given = (): Orders => {
  for (const o of ui.view.officers) {
    const mine = o.id === ui.view.player;
    if (o.el === 'lead' && !mine) continue;
    const t = ui.orders.tog[mine || o.el === 'lead' ? 'you' : o.el];
    ui.orders.officers[o.id].stop = t.stop;
    if (!mine) ui.orders.officers[o.id].quiet = t.quiet;
  }
  return { cmd: ui.orders.cmd, officers: ui.orders.officers };
};
export const press = (f: () => void) => {
  if (locked()) return;
  ui.hist.push(JSON.stringify(ui.orders));
  f();
  ui.scrub = 0;
  refresh();
};
export const flick = (a: Toggle, w: Group[] = who4()) =>
  press(() => {
    const v = isOn(a, w) !== 'yes';
    for (const q of w) {
      ui.orders.tog[q][a] = v;
      const c = q !== 'you' && ui.orders.cmd[q];
      if (c && (a === 'quiet' || (a === 'mark' && ENTRY.includes(c.k)))) c[a] = v;
    }
  });
export const freshOrders = () => {
  ui.orders = { cmd: {}, officers: {}, tog: ui.orders?.tog || OFF() };
  for (const o of ui.view.officers) ui.orders.officers[o.id] = { mode: o.mode };
  const { mode, plan } = me();
  ui.orders.officers[ui.view.player] = { mode, plan: JSON.parse(JSON.stringify(plan)) };
  ui.hist = [];
};
export const change = (f: () => void) => {
  if (locked()) return;
  ui.hist.push(JSON.stringify(ui.orders));
  f();
  const no = M.DRILL && notYet();
  if (no) ui.orders = JSON.parse(ui.hist.pop()!);
  ui.tool = ui.menu = null;
  ui.scrub = 0;
  refresh();
  if (no) say(no);
};
export const add = (step: Step) => change(() => plan().push(step));
// Every Go is final, so Undo only touches what has not happened yet: first the orders given this turn, then whatever the selected group is still carrying out
export const running = (q: Group) =>
  q === 'you'
    ? plan().length > 0
    : !ui.orders.cmd[q] &&
      men(q).some(
        (o) =>
          o.plan.some((s) => !['guard', 'follow'].includes(s.k)) && !(o.plan.length === 1 && o.plan[0].k === 'face'),
      );
export const undoable = () => ui.hist.length > 0 || who4().some(running);
export const undo = () => {
  if (locked() || !undoable()) return;
  let text = '';
  ui.tool = ui.menu = null;
  ui.scrub = 0;
  if (ui.hist.length) ui.orders = JSON.parse(ui.hist.pop()!);
  else {
    const l = who4().filter(running);
    for (const q of l)
      if (q === 'you') plan().length = 0;
      else ui.orders.cmd[q] = { k: 'hold', quiet: ui.orders.tog[q].quiet, g: 'stop' };
    text = l[0] === 'you' ? 'Your unfinished orders are cancelled.' : l.map(cap).join(' and ') + ' will stop and hold.';
  }
  refresh();
  if (text) say(text);
};
// Who has nothing to do when you press Go. An order still under way counts, and so does a Follow, Hold or Cover that you gave.
export const idle = () =>
  ui.view.over
    ? []
    : (['you', 'blue', 'green'] as const).filter(
        (q) =>
          (q === 'you' ? me().hp > 0 : men(q).length) &&
          !running(q) &&
          !(
            q !== 'you' &&
            (ui.orders.cmd[q] ||
              (men(q).some((o) => o.g) && ['Following you', 'Holding position', 'Covering'].includes(ui.view.task[q])))
          ),
      );
/** Where someone walking from here would come into a room. */
const nearestIn = (room: string, from: Tile): Tile =>
  E.ZT[room]
    .filter((t) => !E.CHOKE[E.I(t)])
    .map((t): [number, Tile] => [E.far(ui.world, from, t), t])
    .sort((a, b) => a[0] - b[0])[0]?.[1] || from;
export function myEnd() {
  const o = me();
  let p: Tile = o.mv ? o.mv : o;
  for (const s of plan()) {
    if (s.k === 'move') p = s.to;
    const g = (s.k === 'bag' || s.k === 'defuse') && ui.view.goals.find((q) => q.id === s.id);
    if (g && g.at) p = E.beside(ui.world, p, g.at) || p;
    const c = s.k === 'order' ? s.c : null,
      room = c?.zone || (s.k === 'sweep' && ui.view.sweeps[s.g]?.zone);
    if (c?.d !== undefined) p = E.SIDES[c.d][1 - E.sideOf(ui.world, p, c.d)];
    if (room && E.zone(p) !== room) p = nearestIn(room, p);
    if ((s.k === 'arrest' || s.k === 'check' || s.k === 'secure') && ui.view.known[s.id]) p = ui.view.known[s.id];
  }
  return { f: p.f, x: p.x, y: p.y };
}
export const flashesLeft = () =>
  me().flash -
  plan().filter((s) => s.k === 'flash' || (s.k === 'order' && (s.c.k === 'bang' || s.c.k === 'bangin'))).length;
/** Your plan gives the mark this turn, by saying so or by opening the door they wait at. */
export const markGiven = () => plan().some((s) => s.k === 'mark') || ui.pv.log.some((e) => e.type === 'mark');
export const markWaiting = () =>
  [...ui.view.officers, ...ui.pv.state.officers].some(
    (o) => o.id !== ui.view.player && o.plan.some((s) => s.k === 'hold' && s.code === 'M'),
  );
// ---- Orders
export const command = (c: Command) =>
  change(() => {
    const g = ui.scope + ui.hist.length;
    for (const el of els())
      if (men(el).length) {
        const was = ui.orders.cmd[el],
          both =
            was &&
            was.d === c.d &&
            [was.k, was.also, c.k].filter((k, i, l) => (k === 'camera' || k === 'listen') && l.indexOf(k) === i);
        ui.orders.cmd[el] = {
          ...c,
          ...(both && both.length === 2 && ['camera', 'listen'].includes(c.k)
            ? { also: both.find((k) => k !== c.k) as 'camera' | 'listen' }
            : {}),
          quiet: ui.orders.tog[el].quiet,
          mark: ui.orders.tog[el].mark && ENTRY.includes(c.k),
          g,
          // A light stick already asked for is not lost
          ...(was?.stick || (was?.k === 'stick' && !was.to && c.k !== 'stick') ? { stick: true } : {}),
        };
      }
    Sound.play('key', { dry: true, v: 0.8 });
  });
/** Leaves a light stick: you where your plan ends, a pair where it stands, on top of any other order. */
export const dropStick = () => {
  if (ui.scope === 'you') return add({ k: 'stick' });
  change(() => {
    const el = els().find((q) => men(q).length)!,
      was = ui.orders.cmd[el];
    ui.orders.cmd[el] = was ? { ...was, stick: true } : { k: 'stick', quiet: ui.orders.tog[el].quiet, g: 'stick' };
  });
};
export function doorStep(k: DoorWork, d: number) {
  const p = myEnd(),
    i = E.sideOf(ui.world, p, d),
    at = E.near(p, E.DOORS[d]) && E.CHOKE[E.I(p)] < 2,
    t =
      E.posts(ui.world, d, i).find(
        (t) =>
          E.near(t, E.DOORS[d]) && !ui.view.officers.some((o) => o.hp > 0 && o.id !== ui.view.player && E.same(o, t)),
      ) || E.SIDES[d][i];
  change(() => {
    if (!at) plan().push({ k: 'move', to: t, quiet: low() });
    plan().push({ k, d });
  });
}
export const the = (z: string) => 'the ' + z[0].toLowerCase() + z.slice(1);
export const setScope = (s: Scope) => {
  if (locked() || !scopesUp().includes(s)) return;
  ui.scope = s;
  ui.tool = null;
  refresh();
};
export const nextScope = () => {
  const l = scopesUp();
  return l[(l.indexOf(ui.scope) + 1) % l.length];
};
export const flip = (w: Scope) => {
  let warn = false;
  change(() => {
    const l = w === 'you' ? [me()] : w === 'team' ? men('blue').concat(men('green')) : men(w),
      agg = l.every((o) => ui.orders.officers[o.id].mode === 'aggressive');
    l.forEach((o) => {
      ui.orders.officers[o.id].mode = agg ? 'justified' : 'aggressive';
    });
    if (!agg) warn = true;
  });
  if (warn && !M.DRILL) say('Aggressive: they shoot first, and shots that miss can hit hostages.');
};
// With you selected, these go to the whole team, and you stay selected
export const whole = (c: Command, text: string) => {
  if (ui.scope !== 'you') return command(c);
  if (!(['blue', 'green'] as const).flatMap(men).length) return say('You are on your own.');
  ui.scope = 'team';
  command(c);
  ui.scope = 'you';
  refresh();
  say(text);
};

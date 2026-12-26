/* Shared by the tests and the balance report: ways of writing orders, and a plain player who clears room by room. */
import { house } from '../src/maps/house.ts';
import { createRules, type Rules } from '../src/rules.ts';
import type { Command, CommandKind, Mode, Orders, State, Step, TurnResult } from '../src/types.ts';

export const E = createRules(house);
export const doorId = (name: string) => E.DOORS.find((d) => d.name === name)!.id;

/** Orders for everyone at once. No plan: your officer carries on. One command: both pairs do it together. */
export function orders(
  S: State,
  plan?: Step[] | null,
  cmd?: Command | Orders['cmd'] | null,
  mode: Mode = 'justified',
): Orders {
  const officers: Orders['officers'] = Object.fromEntries(S.officers.map((o) => [o.id, { mode }]));
  officers[S.player].plan = plan || S.officers.find((o) => o.id === S.player)!.plan;
  return {
    officers,
    cmd: !cmd ? {} : 'k' in cmd ? { blue: { ...cmd, g: 1 }, green: { ...cmd, g: 1 } } : cmd,
  };
}

type Route = [door: string | null, room: string][];
const HOUSE: Route = [
  ['Front door', 'Hall'],
  ['Hall to living room', 'Living room'],
  ['Living room arch', 'Dining room'],
  ['Dining room to kitchen', 'Kitchen'],
  ['Cupboard under the stairs', 'Cupboard'],
  ['Kitchen to utility', 'Utility'],
  ['Study to utility', 'Study'],
  ['Garage to study', 'Garage'],
  [null, 'Landing'],
  ['Landing to small bedroom', 'Small bedroom'],
  ['Small bedroom to back passage', 'Back passage'],
  ['Back passage to spare bedroom', 'Spare bedroom'],
  ['Landing to bathroom', 'Bathroom'],
  ['Main bedroom to bathroom', 'Main bedroom'],
  ['Landing to teen bedroom', 'Teen bedroom'],
  ['Landing to box room', 'Box room'],
];
/** Every room of a map, nearest to the first way in first, each through a door from a room already seen.
    start: goes in only where this squad stands, and leaves the other ways in alone. */
export function routeOf(R: Rules, start?: number): Route {
  const [f, x, y] = R.M.SPAWNS.squad[start || 0].at[0],
    ways = R.DOORS.filter((d) => d.kind === 'outside').sort((a, b) => R.dist(a, { f, x, y }) - R.dist(b, { f, x, y })),
    shut = start === undefined ? [] : ways.slice(1);
  const route: Route = [],
    seen = new Set<string | null>();
  const links: [string | null, string | null, string | null][] = [
    ...R.DOORS.filter((d) => !shut.includes(d)).map((d): (typeof links)[number] => [
      d.name,
      R.zone(R.SIDES[d.id][0]),
      R.zone(R.SIDES[d.id][1]),
    ]),
    ...R.M.STAIRS.map((s): (typeof links)[number] => [
      null,
      R.zone({ f: 0, x: s.x[0], y: s.low[0] - s.up }),
      R.zone({ f: 1, x: s.x[0], y: s.high.at(-1)! + s.up }),
    ]),
  ];
  // Out of doors one room runs into the next without a door. These are tried only when no door or stair leads further
  const open = new Set<string>();
  for (const p of R.TILES)
    for (const [t] of R.M.steps(p)) {
      const a = R.zone(p),
        b = R.zone(t);
      if (a === b || R.M.doorAt(p.f, p.x, p.y) || R.M.doorAt(t.f, t.x, t.y) || open.has(a + '|' + b)) continue;
      open.add(a + '|' + b);
      links.push([null, a, b]);
    }
  // A way in such as a tunnel starts in a room of its own, which neither a door to the street nor open ground leads to
  seen.add(links.some(([, a, b]) => a === 'Outside' || b === 'Outside') ? 'Outside' : R.zone({ f, x, y }));
  // A way in that was left alone may still be the only one into another building
  for (const d of shut) links.push([d.name, R.zone(R.SIDES[d.id][0]), R.zone(R.SIDES[d.id][1])]);
  for (let more = true; more;) {
    more = false;
    for (const [door, a, b] of links)
      if (seen.has(a) !== seen.has(b)) {
        const room = seen.has(a) ? b : a;
        seen.add(room);
        route.push([door, room!]);
        more = true;
        break;
      }
  }
  return route;
}
export type Way = 'open' | 'bang' | 'kick' | 'blow';

/** Sends the whole team into each room in turn, and goes round again for anything missed. */
export function play(
  seed: number,
  way: Way,
  mode: Mode,
  most = 160,
  watch?: (r: TurnResult, before: State, turn: number) => void,
  R: Rules = E,
  start?: number,
): State {
  const ROUTE = R === E ? HOUSE : routeOf(R, start);
  let S = R.newMission(seed, { start: start || 0 }),
    step = -1,
    round = 0,
    wait = 0;
  for (let t = 0; t < most && !S.over; t++) {
    let cmd: Command | null = null;
    const team = S.officers.filter((o) => o.hp > 0 && o.id !== S.player),
      idle = team.every((o) => !o.plan.length || ['guard', 'follow'].includes(o.plan[0].k));
    wait++;
    const bomb = S.goals?.find((g) => g.kind === 'bomb' && g.found && !g.end);
    if (bomb && !R.cannot(S, team, 'defuse')) {
      if (!team.some((o) => o.plan.some((s) => s.k === 'defuse'))) cmd = { k: 'defuse', id: bomb.id };
    } else if (idle || wait > 14) {
      step = (step + 1) % ROUTE.length;
      if (!step) round++;
      wait = 0;
      const [door, zone] = ROUTE[step];
      // Behind a door already, going through it again would lead away from the room
      if (!door || (R !== E && round > 1)) cmd = { k: 'sweep', zone };
      else {
        const d = S.doors[R.DOORS.find((d) => d.name === door)!.id],
          flash = team.some((o) => o.flash),
          charge = team.some((o) => o.charge);
        let k: CommandKind = way;
        if (d.open) k = way === 'bang' && flash ? 'bangin' : 'clear';
        else if (way === 'bang' && !flash) k = 'open';
        else if (way === 'blow' && !charge) k = 'kick';
        if (k === 'kick' && R.cannot(S, team, k, d.id)) k = 'open'; // steel
        cmd = { k, d: d.id };
      }
    }
    const r = R.resolveTurn(S, orders(S, t ? null : [], cmd, mode));
    watch?.(r, S, t);
    S = r.state;
  }
  // Only optional goals were left, and the player would finish here
  if (S.clear && !S.over) S.over = 'won';
  return S;
}

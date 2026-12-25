/* Shared by the tests and the balance report: ways of writing orders, and a plain player who clears room by room. */
import { house } from '../src/maps/house.ts';
import { createRules } from '../src/rules.ts';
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

const ROUTE: [door: string | null, room: string][] = [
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
export type Way = 'open' | 'bang' | 'kick' | 'blow';

/** Sends the whole team into each room in turn, and goes round again for anything missed. */
export function play(
  seed: number,
  way: Way,
  mode: Mode,
  most = 160,
  watch?: (r: TurnResult, before: State, turn: number) => void,
): State {
  let S = E.newMission(seed),
    step = -1,
    wait = 0;
  for (let t = 0; t < most && !S.over; t++) {
    let cmd: Command | null = null;
    const team = S.officers.filter((o) => o.hp > 0 && o.id !== S.player),
      idle = team.every((o) => !o.plan.length || ['guard', 'follow'].includes(o.plan[0].k));
    wait++;
    if (idle || wait > 14) {
      step = (step + 1) % ROUTE.length;
      wait = 0;
      const [door, zone] = ROUTE[step];
      if (!door) cmd = { k: 'sweep', zone };
      else {
        const d = S.doors[doorId(door)],
          flash = team.some((o) => o.flash),
          charge = team.some((o) => o.charge);
        let k: CommandKind = way;
        if (d.open) k = way === 'bang' && flash ? 'bangin' : 'clear';
        else if (way === 'bang' && !flash) k = 'open';
        else if (way === 'blow' && !charge) k = 'kick';
        cmd = { k, d: d.id };
      }
    }
    const r = E.resolveTurn(S, orders(S, t ? null : [], cmd, mode));
    watch?.(r, S, t);
    S = r.state;
  }
  return S;
}

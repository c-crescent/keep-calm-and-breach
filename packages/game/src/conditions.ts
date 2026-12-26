/* What the team has to do, and what is special about the map, in words for the player. All of it comes from the map's own
   data, so a new map has nothing to add here. It says only what the team knows. */
import type { GameMap, GoalState, TeamView } from '@kcb/rules';
import { D } from './story.ts';

/** One line of the briefing and of the panel over the map. */
export interface Item {
  id: string;
  /** SVG paths for a box of 24 by 24, drawn as lines. */
  icon: string;
  /** Two to four words. They may change with the state. */
  label: string;
  /** Where it stands now, in about 24 characters. */
  short: string;
  /** One or two sentences on what it means. */
  text: string;
  /** off: a condition that no longer holds. */
  state: 'on' | 'off' | 'done' | 'lost';
  /** Seconds left, for something with a deadline. */
  left?: number;
  /** Somebody was lost, though it can still be done. */
  hurt?: boolean;
}
/** Paths for each icon, in a box of 24 by 24. */
export const ICON = {
  open: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 0 0 0-17z',
  done: 'M4.5 12.5l5 5L19.5 7',
  lost: 'M6 6l12 12M18 6L6 18',
  bomb: 'M10.5 8.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13zM15 10l2.5-2.5M17.5 7.5q0-4 3.5-4',
  evidence: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13zM15.2 15.2L20.5 20.5',
  music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3a3 3 0 0 1 3 3M20 16a3 3 0 1 1-3-3a3 3 0 0 1 3 3',
  muted: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3a3 3 0 0 1 3 3M20 16a3 3 0 1 1-3-3a3 3 0 0 1 3 3M3 3l18 18',
  steel: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2.5',
  released: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 7.8-1.2M12 15v2.5',
  glass: 'M4 3h16v18H4zM12 3v18M7 9l3-3M14.5 17l3-3',
  vest: 'M8 3v4L4 9v12h16V9l-4-2V3q-4 4-8 0zM12 12v9M4 15h16',
  thin: 'M6 21V3h12v18M3 21h18M12 7l-2 4l4 2l-2 4',
  footsteps:
    'M7 4c2 0 3 2 3 4s-1 4-2.5 4S5 10 5 8s.5-4 2-4M5.5 15h4M16 9c2 0 3 2 3 4s-1 4-2.5 4S14 15 14 13s.5-4 2-4M14.5 20h4',
  camera: 'M2 12q10-12 20 0q-10 12-20 0M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6',
  gas: 'M5 4h14v8q0 6-7 9q-7-3-7-9zM8 9h2M14 9h2M10 15h4v3h-4z',
  plans: 'M9 4L3 6.5v14l6-2.5 6 2.5 6-2.5v-14L15 6.5 9 4zM9 4v14M15 6.5v14',
  power: 'M13 3L5 13.5h6L10 21l9-11.5h-6zM4 4l16 16',
  sniper: 'M12 5a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM12 2v5M12 17v5M2 12h5M17 12h5',
};
export const icon = (paths: string, size = 20) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths}"/></svg>`;

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const minutes = (turns: number) => {
  const n = (turns * 5) / 60;
  return n + (n === 1 ? ' minute' : ' minutes');
};
/** Each goal of the map's own, in the words of its story where it has some. */
function ownGoals(M: GameMap, view: TeamView | undefined, past: number): Omit<Item, 'icon'>[] {
  // A mission saved before its map had goals goes on without them
  const now: GoalState[] = view
    ? view.goals || []
    : M.GOALS.map((g, i) => ({ id: 'g' + (i + 1), kind: g.kind, name: g.name, optional: g.optional }));
  return now.map((g) => {
    const goal = M.GOALS[+g.id.slice(1) - 1],
      looks = g.who ? view?.known[g.who]?.look : undefined,
      say = (label: string, open: string, done: string, lost: string, text: string) => ({
        label,
        short: g.end === 'done' ? done : g.end === 'lost' ? lost : g.optional && !view ? 'Optional' : open,
        text: `${D.goals?.[+g.id.slice(1) - 1] || text}${g.optional ? ' Optional: worth bonus points.' : ''}`,
      });
    const words = {
      bomb: () =>
        say(
          `Make ${g.name} safe`,
          g.t ? 'Being made safe' : g.at ? 'Found, still live' : 'Not found yet',
          'Safe',
          'It went off',
          `Find ${g.name} and make it safe with a disposal kit. ${goal?.kind === 'bomb' ? `It goes off after ${minutes(goal.turns)}, and` : 'If it goes off,'} that ends the mission.`,
        ),
      witness: () =>
        say(
          `Bring out ${g.name}`,
          !g.found
            ? looks
              ? 'Found, not reached yet'
              : 'Not found yet'
            : looks === 'panic'
              ? 'Running scared'
              : g.way === false
                ? g.needs
                  ? `Clear first: ${g.needs}`
                  : 'No way out is open'
                : 'Walking out',
          'Out of the building',
          'Dead',
          `Reach ${g.name}. They then walk out alone, but only through rooms you have cleared.${g.way === false && g.needs ? ` Clear this next: ${g.needs}.` : ''}`,
        ),
      arrest: () =>
        say(
          `Take ${g.name} alive`,
          looks ? (looks === 'up' || looks === 'fake' ? 'Hands up' : 'Seen, still at large') : 'Not found yet',
          'In custody',
          'Not taken alive',
          `Arrest ${g.name}. Dead does not count.`,
        ),
      evidence: () =>
        say(
          `Find ${g.name}`,
          g.at ? 'Found, not bagged yet' : 'Not found yet',
          'Bagged',
          'Lost',
          `Find ${g.name} and bag it.`,
        ),
    }[g.kind]();
    return {
      id: g.id,
      ...words,
      label: cap(words.label),
      state: g.end || 'on',
      ...(g.last && !g.end && view ? { left: Math.max(0, (g.last - view.turn + 1) * 5 - past) } : {}),
    };
  });
}
/** M: the map. view: the mission as it stands, or nothing before it starts. past: seconds of the turn already played. */
export function objectives(M: GameMap, view?: TeamView, past = 0): Item[] {
  const list: Item[] = [],
    add = (q: Omit<Item, 'icon'>) =>
      list.push({ ...q, icon: q.state === 'done' ? ICON.done : q.state === 'lost' ? ICON.lost : ICON.open }),
    count = (kind: string, ...looks: string[]) =>
      Object.entries(view?.known || {}).filter(([id, k]) => id.startsWith(kind) && !k.gone && looks.includes(k.look))
        .length;
  if (M.WOUNDED) {
    // As in "the nurse"
    const them = D.wounded!,
      end = view?.clock?.end,
      minutes = (M.WOUNDED.turns * 5) / 60;
    add({
      id: 'wounded',
      label: `Reach ${them}`,
      short:
        end === 'safe' ? 'Treated in time' : end === 'dead' ? 'Died before you got there' : 'Shot and losing blood',
      text: `Find ${them} and treat the wound within ${minutes} minutes, or ${them} dies.`,
      state: end === 'safe' ? 'done' : end === 'dead' ? 'lost' : 'on',
      left: view?.clock && !end ? Math.max(0, (view.clock.last - view.turn + 1) * 5 - past) : undefined,
    });
  }
  const own = ownGoals(M, view, past),
    must = (q: { id: string }) =>
      !(view ? view.goals?.find((g) => g.id === q.id) : M.GOALS[+q.id.slice(1) - 1])?.optional;
  own.filter(must).forEach(add);
  const won = view?.over === 'won',
    dead = count('c', 'down'),
    standing = view?.officers.some((o) => o.hp > 0);
  add({
    id: 'suspects',
    label: 'Secure every suspect',
    short: `${count('s', 'cuffed', 'checked')} of ${D.intel.suspects} secured`,
    text:
      `Arrest them, or make sure they can no longer fight. Reports say ${D.intel.suspects}, all armed.` +
      (view ? '' : ' We have the floor plan, not their positions.'),
    state: won || view?.clear ? 'done' : 'on',
  });
  add({
    id: 'hostages',
    label: 'Keep the hostages alive',
    short: `${count('c', 'secured')} of ${D.intel.hostages} safe${dead ? `, ${dead} dead` : ''}`,
    text: `Reports say ${D.intel.hostages} people. Losing one costs score, losing all of them ends the mission.`,
    state: won ? 'done' : view?.over === 'lost' && standing ? 'lost' : 'on',
    hurt: dead > 0,
  });
  own.filter((q) => !must(q)).forEach(add);
  return list;
}

/** Where the desk that releases the steel doors stands, as in the middle of a sentence. */
const releaseRoom = (M: GameMap) => {
  const p = M.RELEASE!;
  return M.ROOMS.find(
    ([f, , x, y, w, h]) => f === p.f && p.x >= x && p.x < x + w && p.y >= y && p.y < y + h,
  )![1].toLowerCase();
};
export function conditions(M: GameMap, view?: TeamView): Item[] {
  const list: Item[] = [];
  if (M.MUSIC) {
    const cut = view?.music === 'cut';
    list.push({
      id: 'music',
      icon: cut ? ICON.muted : ICON.music,
      label: cut ? 'Music cut' : 'Loud music',
      short: cut ? 'Footsteps can be heard' : 'Nobody hears footsteps',
      text: cut
        ? 'Footsteps can be heard again, yours and theirs. Listening at doors works.'
        : 'Nobody hears footsteps, and listening at doors is useless, until someone cuts it at the decks. Everyone will notice when it stops.',
      state: cut ? 'off' : 'on',
    });
  }
  if (M.DOORS.some((d) => d.kind === 'steel')) {
    const open = view?.steel === 'released';
    list.push({
      id: 'steel',
      icon: open ? ICON.released : ICON.steel,
      label: open ? 'Steel doors released' : 'Steel doors',
      short: open ? 'They open like any other' : 'Pick, blow or release them',
      text: open
        ? 'Every steel door is unlocked. They still can’t be kicked, listened at or looked under.'
        : 'They can’t be kicked in, listened at or looked under. Pick one slowly, blow it with a charge, or release them all from the desk in the ' +
          releaseRoom(M) +
          '.',
      state: open ? 'off' : 'on',
    });
  }
  if (M.FURNITURE.some((o) => o.kind === 'glass'))
    list.push({
      id: 'glass',
      icon: ICON.glass,
      label: 'Glass walls',
      short: 'See and shoot through them',
      text: 'Many inside walls are glass. You see and shoot through them, and so do they. Nobody can walk through.',
      state: 'on',
    });
  if (M.GAS !== undefined)
    list.push({
      id: 'gas',
      icon: ICON.gas,
      label: 'Tear gas',
      short: 'Some throw it, masked',
      text: 'Some suspects carry tear gas and wear masks. Anyone of yours without a mask chokes in their cloud.',
      state: 'on',
    });
  if ((M.SPAWNS.armoured || 0) >= 50)
    list.push({
      id: 'armour',
      icon: ICON.vest,
      label: 'Body armour',
      short: 'Most of them wear it',
      text: 'Most suspects wear body armour. They take one hit more, and a taser does nothing to them.',
      state: 'on',
    });
  if (M.CHANGED)
    list.push({
      id: 'changed',
      icon: ICON.plans,
      label: 'Plans out of date',
      short: 'Doors have moved',
      text: 'Someone has changed the doors since the plans were drawn. Check each room for yourself.',
      state: 'on',
    });
  if (M.CHANGED?.dark)
    list.push({
      id: 'power',
      icon: ICON.power,
      label: 'Power cut',
      short: 'The lamps are out',
      text: 'The room lamps are off. It is darker to look at, but your officers and the suspects see as well as ever.',
      state: 'on',
    });
  if (M.THIN)
    list.push({
      id: 'thin',
      icon: ICON.thin,
      label: 'Thin doors',
      short: 'One kick opens any of them',
      text: 'A locked door inside gives at the first kick. But every sound goes straight through them, yours and theirs.',
      state: 'on',
    });
  if (M.CARRY > 1)
    list.push({
      id: 'footsteps',
      icon: ICON.footsteps,
      label: M.id === 'yard' ? 'Dead of night' : 'Creaking floors',
      short: 'Footsteps carry further',
      text: 'It is so quiet that walking is heard from much further away, yours and theirs. Crouching stays silent.',
      state: 'on',
    });
  for (const w of M.WATCHERS)
    list.push({
      id: w.name,
      icon: ICON[w.kind],
      label: w.name,
      short: 'Reports who it sees',
      text: w.area
        ? 'Reports who it sees in the long lane it covers. It never shoots.'
        : 'Reports who it sees through the windows and open doors. It never shoots.',
      state: 'on',
    });
  return list;
}

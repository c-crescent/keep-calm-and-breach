/* What the game explains the first time it comes up. A hint goes only by what the team knows, so it can't give anything
   away. hints.ts shows them, one at a time. */
import { GEAR, RULES, SCORE, TASK, WOUND, type GameEvent, type Look, type TeamView } from '@kcb/rules';
import { seconds, type Topic } from './rulebook.ts';

export interface Hint {
  /** Remembered in the player's browser once it has shown, so it must not change. */
  id: string;
  title: string;
  text: string;
  /** The page of the rules that says more. */
  more: Topic;
  /** Whether it has come up. last: what the team noticed in the turn just played. */
  when: (view: TeamView, last: GameEvent[]) => boolean;
}
/** Somebody of this kind, s or c, whom the team sees now and who looks like this. */
const sees = (view: TeamView, kind: 's' | 'c', ...looks: Look[]) =>
  Object.entries(view.known).some(([id, k]) => id[0] === kind && k.now && !k.gone && looks.includes(k.look));
const goal = (view: TeamView, kind: string) => view.goals.find((g) => g.kind === kind && !g.end);

/** The most urgent first: only one shows each turn, and the others wait until they come up again. */
export const HINTS: Hint[] = [
  {
    id: 'threat',
    title: 'A hostage at gunpoint',
    text: 'This suspect will soon let go or shoot. Shooting them is justified, and your officers do it by themselves once they have a clear line. A flashbang also breaks it up.',
    more: 'suspects',
    when: (v) => sees(v, 's', 'threat'),
  },
  {
    id: 'fake',
    title: 'Hands up, with a question mark',
    text: 'One hand is out of sight: this suspect hides a second gun. Arrest them at once, or keep two officers watching until it drops. Shooting before they draw is not justified.',
    more: 'suspects',
    when: (v) => sees(v, 's', 'fake'),
  },
  {
    id: 'blast',
    title: 'That door was trapped',
    text: 'A trap wounds everyone right beside the door. A camera under the door finds traps and locks before you open it.',
    more: 'doors',
    when: (_, last) => last.some((e) => e.type === 'blast'),
  },
  {
    id: 'trap',
    title: 'This door is trapped',
    text: `Kicking it in sets the trap off. Disarming takes ${seconds(RULES.disarm)}, or ${seconds(GEAR.bombkit.disarm)} with a bomb disposal kit. A breaching charge is safe too, and so is another way in.`,
    more: 'doors',
    when: (v) => v.doors.some((d) => d.knowTrap && d.trapped && !d.seen),
  },
  {
    id: 'unjustified',
    title: 'That shot was not justified',
    text: `The suspect was no threat at that moment. Each such shot costs ${SCORE.badShot} points, and a death ${SCORE.badKill} more. Officers set to Justified wait for a threat before they shoot.`,
    more: 'shooting',
    when: (_, last) => last.some((e) => e.type === 'shot' && e.off && /not a threat/.test(e.text || '')),
  },
  {
    id: 'down',
    title: 'An officer is down',
    text: `They are out for this mission, which costs ${SCORE.down} points. If it was you, you now lead as the nearest officer. When all five are down, the mission is lost.`,
    more: 'score',
    when: (v) => v.officers.some((o) => o.hp <= 0),
  },
  {
    id: 'hurt',
    title: 'An officer is wounded',
    text: `They fight on, but can take less. Someone with a first aid kit can get them back to full strength: pick the wounded officer. A wound left at the end costs ${SCORE.wounded} points.`,
    more: 'score',
    when: (v) => v.officers.some((o) => o.hp > 0 && o.hp < o.max),
  },
  {
    id: 'wounded',
    title: 'A wounded hostage',
    text: `They can’t walk and are losing blood. Pick them and choose Treat the wound. It takes ${seconds(WOUND.treat)}, or ${seconds(GEAR.firstaid.treat)} with a first aid kit. The time left stands with the objectives.`,
    more: 'hostages',
    when: (v) => sees(v, 'c', 'wounded'),
  },
  {
    id: 'bomb',
    title: 'You found a bomb',
    text: `Only an officer with a bomb disposal kit can make it safe. It takes ${seconds(TASK.defuse)}. Work done stays done, so somebody else can carry on.`,
    more: 'score',
    when: (v) => !!goal(v, 'bomb')?.at,
  },
  {
    id: 'up',
    title: 'Someone gives up',
    text: 'Arrest them soon. Out of your officers’ sight, they may pick the gun up again. If the label has a question mark, the surrender is a trick.',
    more: 'suspects',
    when: (v) => sees(v, 's', 'up'),
  },
  {
    id: 'armed',
    title: 'An armed suspect',
    text: 'Your officers challenge anyone armed, and shoot only at someone who takes aim or threatens a hostage. To arrest a suspect, stand right beside them while their hands are up or they are stunned.',
    more: 'shooting',
    when: (v) => sees(v, 's', 'armed', 'aim'),
  },
  {
    id: 'body',
    title: 'A suspect is down',
    text: 'They still have to be secured before the mission can end. Pick them and choose Check and secure.',
    more: 'suspects',
    when: (v) => sees(v, 's', 'down'),
  },
  {
    id: 'witness',
    title: 'You found the witness',
    text: 'Reach them, and they walk out by themselves, but only through rooms you have cleared. The objectives say which room to clear next. If they die, the mission is lost.',
    more: 'hostages',
    when: (v) => {
      const g = goal(v, 'witness');
      return !!g?.who && !!v.known[g.who];
    },
  },
  {
    id: 'hostage',
    title: 'You found a hostage',
    text: 'Pick them and choose Secure hostage. Until then they may panic and run into danger. Once they are safe, many can tell you where a suspect is.',
    more: 'hostages',
    when: (v) => sees(v, 'c', 'scared', 'comply', 'panic'),
  },
  {
    id: 'evidence',
    title: 'You found evidence',
    text: `Pick it and choose to bag it, which takes ${seconds(TASK.bag)}. Blue and Green bag what they find while they clear a room.`,
    more: 'score',
    when: (v) => !!goal(v, 'evidence')?.at,
  },
  {
    id: 'ajar',
    title: 'A door that was shut before',
    text: 'Someone has opened it since, and may be waiting right beside it. Throw a flashbang in first, or look round the corner with a mirror.',
    more: 'suspects',
    when: (_, last) => last.some((e) => e.type === 'ajar'),
  },
  {
    id: 'voice',
    title: 'Somebody calls out',
    text: 'It may be a hostage, or a suspect who wants to draw you in: they use the same words. Listen at the door or look under it before you go in.',
    more: 'suspects',
    when: (_, last) =>
      // An answer to your own knock is no surprise
      !last.some((e) => e.type === 'knock') && last.some((e) => e.type === 'call' && /^"|sobbing/.test(e.text || '')),
  },
  {
    id: 'locked',
    title: 'A locked door',
    text: `Opening it quietly means picking the lock, which takes ${seconds(RULES.pick)} and makes no noise. A kick is faster and loud, and the lock holds ${100 - RULES.kickLocked} times out of 100.`,
    more: 'doors',
    when: (v) => v.doors.some((d) => d.knowLock && d.locked && !d.seen && d.picked === undefined),
  },
  {
    id: 'heard',
    title: 'Someone was heard',
    text: 'A ring on the map marks roughly where. It does not tell a hostage from a suspect.',
    more: 'noise',
    when: (v) => v.heard.some((h) => !h.told),
  },
];
/** The hint for this moment, or nothing when all that comes up has been explained. */
export const nextHint = (view: TeamView, last: GameEvent[], seen: readonly string[]) =>
  HINTS.find((h) => !seen.includes(h.id) && h.when(view, last)) || null;

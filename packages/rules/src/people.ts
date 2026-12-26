/* Questions about one person. */
import type { Civilian, DoorState, Look, Officer, Person, Suspect } from './types.ts';

export const isOfficer = (e: Person): e is Officer => e.id[0] === 'o';
export const isSuspect = (e: Person): e is Suspect => e.id[0] === 's';
export const isCivilian = (e: Person): e is Civilian => e.id[0] === 'c';
export const able = (o: Officer) => o.hp > 0 && !o.stun;
/** Work that takes both hands, so that the shield is down for as long as it lasts. */
const HANDS = [
  ...[
    'open',
    'pick',
    'disarm',
    'kick',
    'ram',
    'breach',
    'charge',
    'blow',
    'camera',
    'listen',
    'knock',
    'wedge',
    'sensor',
  ],
  ...[
    'flash',
    'gas',
    'smoke',
    'pepper',
    'taser',
    'arrest',
    'check',
    'secure',
    'treat',
    'cut',
    'bag',
    'defuse',
    'aid',
    'mic',
  ],
  'mirror',
  'throwcam',
];
/** Whether an officer holds up a shield at this moment. */
export const shielding = (o: Pick<Officer, 'hp' | 'stun' | 'act'>, shield: number) =>
  shield > 0 && o.hp > 0 && !o.stun && !HANDS.includes(o.act);
export const secured = (s: Suspect) => s.mode === 'cuffed' || (s.hp <= 0 && !!s.checked);
export const out = (s: Suspect | Civilian) => s.hp <= 0 || s.mode === 'cuffed';
export const handsUp = (s: Person): boolean => s.mode === 'up' || s.mode === 'fake';
export const danger = (s: Suspect) => !out(s) && !s.stun && (s.mode === 'fight' || s.mode === 'threat');
export const civOut = (c: Civilian) => c.hp <= 0 || c.mode === 'secured';
/** Nothing is left for an officer to do for them. */
export const reached = (c: Civilian) => civOut(c) || c.mode === 'leaving';
/** Whether an officer can make a bomb safe. */
export const hasKit = (o: Officer) => (o.bombkit || 0) > 0;
export const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
/** What the team thinks of a door's state. It may be wrong until someone looks. */
export const believed = (d: DoorState) =>
  d.thought || { charge: d.charge, wedged: d.wedged, locked: d.knowLock && d.locked, trapped: d.knowTrap && d.trapped };
/** An officer's label on the map and the cards. Your own officer has a star instead, whoever that is. */
export const callsign = (o: { n: number }) => ['Lead', 'B1', 'B2', 'G1', 'G2'][o.n - 1];
export const nameOf = (e: Person, player: string) =>
  isOfficer(e)
    ? (e.n > 1 ? 'Officer ' + callsign(e) : 'The lead officer') + (e.id === player ? ' (you)' : '')
    : e.name
      ? capital(e.name)
      : isCivilian(e)
        ? 'Hostage ' + e.n
        : e.leader
          ? 'The leader'
          : 'Suspect ' + String.fromCharCode(64 + e.n);
/** How this person looks to someone who sees them. */
export function look(s: Suspect | Civilian): Look {
  if (isCivilian(s))
    return s.hp <= 0
      ? 'down'
      : s.mode === 'secured'
        ? 'secured'
        : s.mode === 'leaving' && !s.goal
          ? 'leaving'
          : s.wounded
            ? 'wounded'
            : s.goal
              ? 'panic'
              : s.comply
                ? 'comply'
                : 'scared';
  if (s.hp <= 0) return s.checked ? 'checked' : 'down';
  if (s.mode === 'cuffed') return 'cuffed';
  if (s.stun) return 'stunned';
  if (s.mode === 'fight') return 'aim';
  return s.mode === 'threat' || s.mode === 'up' || s.mode === 'fake' ? s.mode : 'armed';
}

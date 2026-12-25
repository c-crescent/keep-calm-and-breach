/* How tense the music is, from 0 to 1. It goes only by what the team can already see, never by what the rules know,
   so the music can't warn of anyone the team hasn't found. */
import type { GameEvent, TeamView } from '@kcb/rules';

type Seen = Pick<TeamView, 'known' | 'officers' | 'over'>;
export function tension(view: Seen): number {
  if (view.over) return 0;
  let t = 0;
  for (const k of Object.values(view.known)) {
    if (k.gone) continue;
    if (k.now && (k.look === 'threat' || k.look === 'aim')) t = Math.max(t, 1);
    else if (k.now && k.look === 'armed') t = Math.max(t, 0.7);
    // Someone armed was here, and nobody is watching them. A trick surrender counts like a real one, so as not to give it away
    else if (['armed', 'aim', 'threat'].includes(k.look)) t = Math.max(t, 0.35);
  }
  return t;
}
/** What an event that the team noticed does to it. */
export const jolt = (e: Pick<GameEvent, 'type' | 'seen'>): number =>
  !e.seen ? 0 : ['shot', 'aim', 'threat', 'hit', 'blast', 'bomb'].includes(e.type) ? 1 : e.type === 'spot' ? 0.7 : 0;

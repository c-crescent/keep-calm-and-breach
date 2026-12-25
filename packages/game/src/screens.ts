/* One screen shows at a time. */
import { $ } from './dom.ts';

const SCREENS = ['missions', 'team', 'brief', 'game', 'end'] as const;
export function showScreen(name: (typeof SCREENS)[number]) {
  for (const id of SCREENS) $(id).hidden = id !== name;
  if (name !== 'game') scrollTo(0, 0);
}

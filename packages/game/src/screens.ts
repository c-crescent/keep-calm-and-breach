/* One screen shows at a time. */
import { $ } from './dom.ts';
import { ui } from './state.ts';

const SCREENS = ['home', 'run', 'missions', 'team', 'career', 'brief', 'game', 'end'] as const;
export function showScreen(name: (typeof SCREENS)[number]) {
  for (const id of SCREENS) $(id).hidden = id !== name;
  ui.panel = null;
  $('panel').hidden = true;
  if (name !== 'game') scrollTo(0, 0);
}

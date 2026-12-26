import { GEAR, ITEM_IDS, ITEMS, RULES, SCORE, WEAPON, type GameEvent, type TeamView } from '@kcb/rules';
import { expect, test } from 'vitest';
import { HINTS, nextHint } from '../src/hint-list.ts';
import { pageOf, TOPICS } from '../src/rulebook.ts';

const view = (more: object = {}) =>
  ({ known: {}, officers: [{ hp: 3, max: 3 }], doors: [], goals: [], heard: [], ...more }) as unknown as TeamView;
const known = (id: string, look: string, now = true) => ({ known: { [id]: { look, now } } });
const event = (type: string, text = '', more = {}) => ({ type, text, seen: true, ...more }) as GameEvent;
const first = (v: TeamView, last: GameEvent[] = [], seen: string[] = []) => nextHint(v, last, seen)?.id;

test('nothing is explained before it comes up', () => {
  expect(first(view())).toBeUndefined();
  // Seen earlier, out of sight now
  expect(first(view(known('s2', 'armed', false)))).toBeUndefined();
});
test.each([
  ['threat', view(known('s1', 'threat'))],
  ['fake', view(known('s1', 'fake'))],
  ['up', view(known('s1', 'up'))],
  ['armed', view(known('s1', 'armed'))],
  ['body', view(known('s1', 'down'))],
  ['wounded', view(known('c1', 'wounded'))],
  ['hostage', view(known('c1', 'scared'))],
  ['trap', view({ doors: [{ knowTrap: true, trapped: true, seen: false }] })],
  ['locked', view({ doors: [{ knowLock: true, locked: true, seen: false }] })],
  ['hurt', view({ officers: [{ hp: 1, max: 3 }] })],
  ['down', view({ officers: [{ hp: 0, max: 3 }] })],
  ['bomb', view({ goals: [{ kind: 'bomb', at: {} }] })],
  ['evidence', view({ goals: [{ kind: 'evidence', at: {} }] })],
  ['witness', view({ goals: [{ kind: 'witness', who: 'c1' }], ...known('c1', 'scared') })],
  ['heard', view({ heard: [{ told: false }] })],
])('%s is explained once', (id, v) => {
  expect(first(v)).toBe(id);
  expect(first(v, [], [id])).not.toBe(id);
});
test('what happened in the last turn is explained too', () => {
  expect(first(view(), [event('blast')])).toBe('blast');
  expect(first(view(), [event('ajar')])).toBe('ajar');
  expect(first(view(), [event('call', '"Help! In here!"')])).toBe('voice');
  expect(first(view(), [event('call', '"Go away!"'), event('knock')])).toBeUndefined();
  expect(first(view(), [event('call', 'Glass breaks')])).toBeUndefined();
  const shot = 'The lead officer (you) fires at Suspect B, who was not a threat';
  expect(first(view(), [event('shot', shot, { off: true })])).toBe('unjustified');
});
test('the most urgent goes first, and the others wait', () => {
  const v = view({ known: { c1: { look: 'scared', now: true }, s1: { look: 'threat', now: true } } });
  expect(first(v)).toBe('threat');
  expect(first(v, [], ['threat'])).toBe('hostage');
});
test('every hint has its own name, is short, and leads to a page', () => {
  expect(new Set(HINTS.map((h) => h.id)).size).toBe(HINTS.length);
  for (const h of HINTS) {
    expect(h.text.length, h.id).toBeLessThanOrEqual(215);
    expect(TOPICS).toContain(h.more);
  }
});
test('the rules explain every item and weapon', () => {
  const page = pageOf('gear');
  for (const id of ITEM_IDS) expect(page).toContain(ITEMS[id].name);
  for (const { name } of Object.values(WEAPON)) expect(page).toContain(name);
});
test('the rules take their numbers from the rules', () => {
  const change = (o: Record<string, number>, k: string, page: Parameters<typeof pageOf>[0], now: string) => {
    const was = o[k];
    expect(pageOf(page)).not.toContain(now);
    o[k] = 777;
    expect(pageOf(page)).toContain(now);
    o[k] = was;
  };
  change(SCORE, 'hostage', 'score', '777');
  change(SCORE, 'badShot', 'shooting', '777');
  change(RULES as unknown as Record<string, number>, 'pick', 'doors', '77.7 seconds');
  change(GEAR.bombkit, 'disarm', 'doors', '77.7 seconds');
  for (const id of TOPICS) expect(pageOf(id)).not.toMatch(/undefined|NaN/);
});

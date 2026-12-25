import { type TeamView } from '@kcb/rules';
import { expect, test } from 'vitest';
import { conditions, objectives } from '../src/conditions.ts';
import { maps, openMap } from '../src/maps/index.ts';
import { M } from '../src/rules.ts';

const view = (more: Partial<TeamView>) =>
  ({ turn: 1, over: null, known: {}, officers: [{ hp: 3 }], clock: null, ...more }) as unknown as TeamView;
const goal = (id: string, v: TeamView, past = 0) => objectives(M, v, past).find((q) => q.id === id)!;

test('every map says what to do, and no two lines share an id', () => {
  for (const { data } of maps) {
    openMap(data.id);
    const l = [...objectives(M), ...conditions(M)];
    expect(l.length).toBeGreaterThan(1);
    expect(new Set(l.map((q) => q.id)).size).toBe(l.length);
    for (const q of l) expect(q.short.length, q.short).toBeLessThanOrEqual(28);
  }
});
test('the nurse has five minutes, and the clock stops when it is settled', () => {
  openMap('clinic');
  expect(goal('wounded', view({ clock: { last: 60 } })).left).toBe(300);
  expect(goal('wounded', view({ clock: { last: 60 }, turn: 50 }), 3).left).toBe(52);
  expect(goal('wounded', view({ clock: { last: 60, end: 'safe' } }))).toMatchObject({ state: 'done', left: undefined });
  expect(goal('wounded', view({ clock: { last: 60, end: 'dead' } }))).toMatchObject({ state: 'lost', left: undefined });
});
test('a dead hostage is counted, and the objective only fails when the mission is lost for it', () => {
  openMap('house');
  const known = {
    c1: { look: 'down' },
    c2: { look: 'secured' },
    s1: { look: 'cuffed' },
  } as unknown as TeamView['known'];
  expect(goal('hostages', view({ known }))).toMatchObject({
    state: 'on',
    hurt: true,
    short: '1 of 2 to 4 safe, 1 dead',
  });
  expect(goal('hostages', view({ known, over: 'lost' })).state).toBe('lost');
  expect(goal('hostages', view({ over: 'lost', officers: [] })).state).toBe('on');
  expect(goal('suspects', view({ known })).short).toBe('1 of 3 to 5 secured');
  expect(goal('suspects', view({ known, over: 'won' })).state).toBe('done');
});
test('cutting the music changes its line', () => {
  openMap('club');
  expect(conditions(M, view({ music: 'on' }))[0].state).toBe('on');
  expect(conditions(M, view({ music: 'cut' }))[0]).toMatchObject({ state: 'off', label: 'Music cut' });
});
test('steel doors stay listed until they are released, and thin doors are always listed', () => {
  const line = (id: string, v?: TeamView) => conditions(M, v).find((q) => q.id === id);
  openMap('bank');
  expect(line('steel', view({ steel: 'locked' }))?.state).toBe('on');
  expect(line('steel', view({ steel: 'released' }))?.state).toBe('off');
  expect(line('thin')).toBeUndefined();
  openMap('flats');
  expect(line('thin', view({}))?.state).toBe('on');
  expect(line('steel')).toBeUndefined();
});

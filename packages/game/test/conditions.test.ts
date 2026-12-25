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
test('the steel line names the room with the desk, and glass walls are listed', () => {
  const line = (id: string) => conditions(M).find((q) => q.id === id);
  openMap('bank');
  expect(line('steel')!.text).toContain('the desk in the security room.');
  openMap('court');
  expect(line('steel')!.text).toContain('the desk in the custody suite.');
  expect(line('glass')).toBeUndefined();
  openMap('office');
  expect(line('glass')?.state).toBe('on');
});
test('the panel follows evidence and named arrests, and says no more than the team knows', () => {
  openMap('bank');
  const before = objectives(M).filter((q) => /^g\d/.test(q.id));
  expect(before.map((q) => q.label)).toEqual(['Take Victor Hale alive', 'Find the code list']);
  expect(before.every((q) => q.short === 'Optional' && /bonus/.test(q.text))).toBe(true);
  // Optional ones come last
  expect(objectives(M).at(-1)!.id).toBe('g2');
  const goals = (list: object, known = {}) => view({ goals: [list], known } as unknown as Partial<TeamView>),
    list = { id: 'g2', kind: 'evidence', name: 'the code list', optional: true };
  expect(goal('g2', goals(list)).short).toBe('Not found yet');
  expect(goal('g2', goals({ ...list, at: { f: 0, x: 1, y: 1 } })).short).toBe('Found, not bagged yet');
  expect(goal('g2', goals({ ...list, end: 'done' })).state).toBe('done');
  const hale = { id: 'g1', kind: 'arrest', name: 'Victor Hale', optional: true, who: 's1' };
  expect(goal('g1', goals(hale, { s1: { look: 'armed' } })).short).toBe('Seen, still at large');
  expect(goal('g1', goals({ ...hale, end: 'lost' })).state).toBe('lost');
});
test('a bomb counts down like the nurse, and the witness says which room is in the way', () => {
  openMap('shop');
  const goals = (g: object, more = {}) => view({ goals: [g], ...more } as unknown as Partial<TeamView>),
    bomb = { id: 'g1', kind: 'bomb', name: 'the bomb', last: 60 };
  expect(goal('g1', goals(bomb)).left).toBe(300);
  expect(goal('g1', goals(bomb, { turn: 50 }), 3).left).toBe(52);
  expect(goal('g1', goals({ ...bomb, end: 'done' })).left).toBeUndefined();
  const witness = { id: 'g1', kind: 'witness', name: 'the witness', who: 'c1', found: 1, way: false, needs: 'Hall' };
  expect(goal('g1', goals(witness))).toMatchObject({ short: 'Clear first: Hall' });
  expect(goal('g1', goals({ ...witness, way: true, needs: undefined })).short).toBe('Walking out');
});
test('a mission saved before its map had goals goes on without them', () => {
  openMap('bank');
  expect(objectives(M, view({})).map((q) => q.id)).toEqual(['suspects', 'hostages']);
});

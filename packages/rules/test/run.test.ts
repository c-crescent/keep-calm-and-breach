/* One Last Job: the run from mission to mission, and that it leaves the career alone. */
import { expect, test } from 'vitest';
import { createHost } from '../src/host.ts';
import { MAPS } from '../src/index.ts';
import type { Orders, RunInfo, State, ToHost, ToPlayer } from '../src/index.ts';
import { createRules } from '../src/rules.ts';
import { score } from '../src/score.ts';
import { endMission, newRun, runHard, runOffer, runOrder, runSetup, piecesOf } from '../src/run.ts';
import { usualGear } from '../src/gear.ts';
import { readSave, writeSave } from '../src/saves.ts';
import { randomPlayer } from '../tools/random-player.ts';

type Answer<T extends ToPlayer['type']> = Extract<ToPlayer, { type: T }>;
function table(saved: Record<string, string> = {}) {
  let seed = 1;
  const host = createHost({
    maps: MAPS,
    storage: {
      read: (slot) => saved[slot] ?? null,
      write: (slot, text) => {
        saved[slot] = text;
        return true;
      },
    },
    newSeed: () => seed++ * 7919,
  });
  const ask = <T extends ToPlayer['type']>(type: T, msg: ToHost): Answer<T> => {
    const answer = host.handle(msg);
    expect(answer.type, JSON.stringify(answer).slice(0, 200)).toBe(type);
    return answer as Answer<T>;
  };
  const run = (msg: ToHost = { type: 'run' }): RunInfo => ask('run', msg).run!;
  const truth = (): State => readSave(JSON.parse(saved.run).mission)!.state;
  return { ask, run, truth, saved, host };
}
const none: Orders = { cmd: {}, officers: {} };
/** Ends the mission under way as it is told to, with these officers down. */
function end(saved: Record<string, string>, over: 'won' | 'lost', down: number[] = []) {
  const run = JSON.parse(saved.run),
    save = readSave(run.mission)!;
  save.state.over = over;
  for (const i of down) save.state.officers[i].hp = 0;
  saved.run = JSON.stringify(endMission(run, save.state, MAPS, 5));
}

test('a run begins with five officers, basic equipment and the smallest map', () => {
  const { run } = table(),
    r = run({ type: 'run-new' });
  expect(r.officers.map((o) => o.n)).toEqual([0, 1, 2, 3, 4]);
  expect(r).toMatchObject({ cleared: 0, score: 0, map: 'house', turn: null, over: null });
  // Nothing that the career unlocks, whatever is asked for
  const greedy = r.officers.map((o) => ({ n: o.n, gear: { ...o.gear, weapon: 'breachgun', items: ['ram', 'gas'] } }));
  for (const o of run({ type: 'run-kit', officers: greedy as never }).officers) {
    expect(o.gear.weapon).not.toBe('breachgun');
    expect(o.gear.items).toEqual([]);
  }
});

test('the maps go from small to large, and then get harder', () => {
  const order = runOrder(MAPS),
    size = (id: string) => MAPS.find((m) => m.id === id)!.SPAWNS.count[1];
  expect(order).toHaveLength(12);
  expect(order.map(size)).toEqual(order.map(size).sort((a, b) => a - b));
  expect([0, 11, 12, 24].map((n) => runHard(MAPS, n))).toEqual([0, 0, 1, 13]);
  // Two maps to choose from: the smallest that have not had their turn
  expect(runOffer(MAPS, [])).toEqual(order.slice(0, 2));
  expect(runOffer(MAPS, [order[1]])).toEqual([order[0], order[2]]);
  expect(runOffer(MAPS, order.slice(0, 11))).toEqual([order[11], order[0]]);

  const house = createRules(MAPS.find((m) => m.id === 'house')!),
    usual = house.newMission(3),
    harder = house.newMission(3, { hard: 4 }),
    most = house.newMission(3, { hard: 99 });
  expect(harder.suspects).toHaveLength(usual.suspects.length + 4);
  expect(most.suspects.length).toBeGreaterThan(harder.suspects.length);
  expect(most.suspects.length).toBeLessThan(40);
});

test('every map can be started and played with fewer than five', () => {
  for (const [i, map] of MAPS.entries())
    for (let size = 1; size <= 4; size++) {
      const rules = createRules(map),
        run = newRun(MAPS, 1, 1);
      run.officers = run.officers.slice(0, size);
      run.crew = run.crew.slice(0, size);
      let S = rules.newMission(i * 10 + size, runSetup(run, MAPS));
      expect(S.officers).toHaveLength(size);
      const player = randomPlayer(i * 100 + size, rules);
      for (let t = 0; t < 12 && !S.over; t++) S = rules.resolveTurn(S, player.orders(S)).state;
    }
});

test('a mission under way survives closing the page', () => {
  const first = table(),
    { view } = (first.run({ type: 'run-new' }), first.ask('mission', { type: 'run-go', start: 1 }));
  expect(view.setup.start).toBe(1);
  first.ask('turn', { type: 'orders', turn: 1, orders: none, desk: null });
  first.ask('saved', { type: 'save', slot: 'auto', desk: { turn: 2 } });
  const later = table(first.saved);
  expect(later.run()).toMatchObject({ turn: 2, map: 'house' });
  const back = later.ask('mission', { type: 'run-load' });
  expect(back.desk).toEqual({ turn: 2 });
  expect(back.view.turn).toBe(2);
  // There is no drawing it again, and no other save to go back to
  expect(later.host.handle({ type: 'run-go', start: 0 }).type).toBe('error');
  expect(later.host.handle({ type: 'again' }).type).toBe('error');
  expect(later.ask('saved', { type: 'save', slot: 'slot', desk: null }).ok).toBe(false);
});

test('a run leaves the career as it was', () => {
  const career = table();
  career.ask('mission', { type: 'new', map: 'house', setup: { start: 0, gear: usualGear() } });
  career.ask('turn', { type: 'orders', turn: 1, orders: none, desk: null });
  career.ask('saved', { type: 'save', slot: 'slot', desk: null });
  const before = { ...career.saved };
  career.run({ type: 'run-new' });
  career.ask('mission', { type: 'run-go', start: 0 });
  const player = randomPlayer(4);
  for (let t = 0; t < 400 && career.run().turn !== null; t++) {
    const S = career.truth();
    if (S.clear) career.ask('finished', { type: 'finish', desk: null });
    else career.ask('turn', { type: 'orders', turn: S.turn, orders: player.orders(S), desk: null });
  }
  for (const slot of ['auto', 'slot', 'progress', 'service']) expect(career.saved[slot], slot).toBe(before[slot]);
});

test('whoever goes down is out, and your place is taken', () => {
  const t = table();
  t.run({ type: 'run-new' });
  t.ask('mission', { type: 'run-go', start: 0 });
  end(t.saved, 'won', [0, 3]);
  const r = t.run();
  expect(r).toMatchObject({ cleared: 1, fallen: [0, 3], map: runOrder(MAPS)[1], turn: null, over: null });
  expect(r.officers.map((o) => o.n)).toEqual([1, 2, 4]);
  expect(r.last).toMatchObject({ map: 'house', won: true, down: [0, 3] });
  // No going on before the reward is taken
  expect(t.host.handle({ type: 'run-go', start: 0 }).type).toBe('error');
  t.run({ type: 'run-reward', pick: r.rewards!.length - 1 });
  const { view } = t.ask('mission', { type: 'run-go', start: 0 });
  expect(view.officers.map((o) => o.id)).toEqual(['o1', 'o2', 'o3']);
  expect(view.setup.run!.who).toEqual([1, 2, 4]);
});

test('a failed mission ends the run, and so does abandoning it', () => {
  const t = table();
  t.run({ type: 'run-new' });
  t.ask('mission', { type: 'run-go', start: 0 });
  end(t.saved, 'lost');
  expect(t.run().over).toMatchObject({ map: 'house' });
  expect(t.host.handle({ type: 'run-go', start: 0 }).type).toBe('error');

  expect(t.run({ type: 'run-new' }).over).toBeNull();
  t.ask('mission', { type: 'run-go', start: 0 });
  expect(t.run({ type: 'run-quit' }).over!.why).toBe('You abandoned the run');
  expect(t.host.handle({ type: 'run-load' }).type).toBe('error');
});

test('the record keeps the longest run, then the higher score, and travels in the progress file', () => {
  const t = table();
  t.run({ type: 'run-new' });
  t.ask('mission', { type: 'run-go', start: 0 });
  // Only optional objectives are left, so the player finishes
  const run = JSON.parse(t.saved.run),
    save = readSave(run.mission)!;
  save.state.clear = 1;
  t.saved.run = JSON.stringify({ ...run, mission: writeSave(save, null) });
  t.ask('mission', { type: 'run-load' });
  t.ask('finished', { type: 'finish', desk: null });
  const best = t.ask('run', { type: 'run' }).record;
  expect(best.missions).toBe(1);
  t.run({ type: 'run-new' });
  expect(t.ask('run', { type: 'run' }).record).toEqual(best);

  const other = table();
  other.ask('progress', { type: 'import', progress: { v: 1, done: {} }, record: best });
  expect(other.ask('progress', { type: 'progress' }).record).toEqual(best);
});

/** A run after one mission, with these rewards to choose from and equipment found. */
function between(over: (S: State) => void = () => {}, stock = {}) {
  const t = table();
  t.run({ type: 'run-new' });
  if (Object.keys(stock).length) t.saved.run = JSON.stringify({ ...JSON.parse(t.saved.run), stock });
  t.ask('mission', { type: 'run-go', start: 0 });
  const run = JSON.parse(t.saved.run),
    save = readSave(run.mission)!;
  save.state.over = 'won';
  over(save.state);
  t.saved.run = JSON.stringify(endMission(run, save.state, MAPS, 5));
  return t;
}
/** The run with other rewards on offer. */
function offer(t: ReturnType<typeof table>, rewards: unknown[]) {
  t.saved.run = JSON.stringify({ ...JSON.parse(t.saved.run), rewards });
}

test('after a mission there is one reward of each kind, better for a good grade', () => {
  const good = between().run(),
    poor = between((S) => (S.stats.killsBad = 2)).run();
  for (const [r, pieces, strong] of [
    [good, 4, true],
    [poor, 3, false],
  ] as const) {
    const [recruit, gear, ease] = r.rewards!;
    expect(recruit).toMatchObject({ kind: 'recruit', n: 5 });
    expect('piece' in recruit).toBe(strong);
    expect(gear.kind === 'gear' && new Set(gear.pieces).size).toBe(pieces);
    expect(ease).toMatchObject({ kind: 'ease', ease: { strong } });
  }
  // Leaving the screen draws nothing again
  const t = between();
  expect(t.run().rewards).toEqual(t.run().rewards);
});

test('a recruit fills a free place, up to ten on the team and five on a mission', () => {
  const t = between((S) => (S.officers[1].hp = 0));
  offer(t, [{ kind: 'recruit', n: 5, piece: 'ram' }]);
  const r = t.run({ type: 'run-reward', pick: 0 });
  expect(r.rewards).toBeNull();
  expect(r.crew).toEqual([0, 2, 3, 4, 5]);
  expect(r.stock).toEqual({ ram: 1 });
  expect(r.officers.at(-1)!.gear.items).toContain('ram');
  // With the team full, nobody new is offered
  const full = between();
  full.saved.run = JSON.stringify({
    ...JSON.parse(full.saved.run),
    officers: Array.from({ length: 10 }, (_, n) => ({ n, gear: usualGear()[0] })),
  });
  full.run({ type: 'run-reward', pick: 2 });
  full.ask('mission', { type: 'run-go', start: 0 });
  end(full.saved, 'won');
  expect(full.run().rewards!.map((q) => q.kind)).toEqual(['gear', 'ease']);
});

test('a found piece is for one officer at a time, and is lost with them', () => {
  const t = between(undefined, {});
  offer(t, [{ kind: 'gear', pieces: ['gas', 'breachgun', 'firstaid'] }]);
  const r = t.run({ type: 'run-reward', pick: 0 }),
    greedy = r.officers.map((o) => ({
      n: o.n,
      gear: { ...o.gear, weapon: 'breachgun', items: ['gas', 'gas', 'ram'] },
    })),
    after = t.run({ type: 'run-kit', officers: greedy as never });
  expect(after.officers.flatMap((o) => piecesOf(o.gear)).sort()).toEqual(['breachgun', 'gas']);
  t.ask('mission', { type: 'run-go', start: 0 });
  end(t.saved, 'won', [0]);
  expect(t.run().stock).toEqual({ firstaid: 1 });
});

test('a wound lasts until a mission sat out, or a first aid kit', () => {
  const t = between(
    (S) => {
      S.officers[1].hp--;
      S.officers[2].hp--;
    },
    { firstaid: 1 },
  );
  t.run({ type: 'run-reward', pick: 2 });
  let r = t.run();
  expect(r.officers.filter((o) => o.wounded).map((o) => o.n)).toEqual([1, 2]);
  r = t.run({ type: 'run-aid', officer: 1 });
  expect(r.stock).toEqual({});
  expect(r.officers.filter((o) => o.wounded).map((o) => o.n)).toEqual([2]);
  expect(t.run({ type: 'run-aid', officer: 2 }).officers[2].wounded).toBe(true);

  // Going in wounded: one hit less, and not counted against the next grade
  t.ask('mission', { type: 'run-go', start: 0 });
  const S = t.truth(),
    two = S.officers[2];
  expect(two.hp).toBe(two.max - 1);
  expect(score({ ...S, over: 'won' }).rows.find((q) => q[0] === 'Officers wounded')![1]).toBe(0);
  end(t.saved, 'won');
  expect(t.run().officers[2].wounded).toBe(true);

  t.run({ type: 'run-reward', pick: 0 });
  expect(t.run({ type: 'run-squad', crew: [0, 1, 3, 4] }).crew).toEqual([0, 1, 3, 4]);
  t.ask('mission', { type: 'run-go', start: 0 });
  expect(t.truth().officers).toHaveLength(4);
  end(t.saved, 'won');
  r = t.run();
  expect(r.officers.some((o) => o.wounded)).toBe(false);
  // Rested, they take a free place again
  expect(r.crew).toContain(2);
  for (const crew of [[], [0, 0], [99], [0, 1, 2, 3, 4, 5]])
    expect(t.run({ type: 'run-squad', crew }).crew).toEqual(r.crew);
});

test('a reward can make the next mission easier, for that mission only', () => {
  const house = createRules(MAPS.find((m) => m.id === 'house')!),
    usual = house.newMission(3),
    few = house.newMission(3, { ease: { what: 'suspects', strong: false } }),
    bare = house.newMission(3, { ease: { what: 'armour', strong: true } }),
    safe = house.newMission(3, { ease: { what: 'traps', strong: true } });
  expect(few.suspects).toHaveLength(Math.max(2, usual.suspects.length - 2));
  expect(bare.suspects.filter((s) => s.armour !== 'none')).toHaveLength(1);
  expect(safe.doors.some((d) => d.trapped || (d.locked && d.id !== undefined))).toBe(false);

  const t = between();
  t.run({ type: 'run-reward', pick: 2 });
  const { view } = t.ask('mission', { type: 'run-go', start: 0 });
  expect(view.setup.ease).toEqual(t.run().ease);
  end(t.saved, 'won');
  expect(t.run().ease).toBeNull();
});

test('either of the two maps on offer can be next', () => {
  const t = table(),
    [, second] = t.run({ type: 'run-new' }).offer;
  expect(t.run({ type: 'run-map', map: 'court' }).map).toBe('house');
  expect(t.run({ type: 'run-map', map: second }).map).toBe(second);
  expect(t.ask('mission', { type: 'run-go', start: 0 }).view.map).toBe(second);
});

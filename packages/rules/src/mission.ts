import { hash } from './random.ts';
import { looks } from './goals.ts';
import { countItems, usualGear } from './gear.ts';
import { ARMOUR, RULES } from './numbers.ts';
import type { ArmourId, Civilian, DoorState, GoalState, Officer, Setup, Spot, State, Suspect, Tile } from './types.ts';
import type { World } from './world.ts';

export function createMission(w: World) {
  const { DOORS, M, ZD, dist, same, zone } = w;

  // ---- New mission. setup: { start: index into SPAWNS.squad, gear: five loadouts, crew: who stands in each place }
  function newMission(seed: number, setup: Partial<Setup> = {}, rules: Partial<State['rules']> = {}): State {
    const r = (...n: (string | number)[]) => hash(seed, 'setup', ...n) % 100,
      take = (list: Spot[], n: string) => list.splice(((r(n) * list.length) / 100) | 0, 1)[0],
      T = ([f, x, y]: Spot): Tile => ({ f, x, y });
    const gear = setup.gear || usualGear(),
      start = M.SPAWNS.squad[setup.start || 0];
    const S: State = {
      officers: [],
      suspects: [],
      civs: [],
      doors: [],
      v: 2,
      map: M.id,
      seed,
      setup: {
        start: setup.start || 0,
        gear,
        ...(setup.crew ? { crew: setup.crew } : {}),
        ...(setup.run ? { run: setup.run } : {}),
        ...(setup.hard ? { hard: setup.hard } : {}),
        ...(setup.ease ? { ease: setup.ease } : {}),
        ...(setup.changed ? { changed: setup.changed } : {}),
      },
      turn: 1,
      rules: { ...RULES, ...rules },
      rolls: {},
      over: null,
      flying: [],
      heard: [],
      known: {},
      player: 'o1',
      marks: 0,
      bangs: {},
      sweeps: {},
      quiet: 0,
      knocks: 0,
      cmdN: 0,
      task: { blue: 'Following you', green: 'Following you' },
      stats: { shots: 0, bad: 0, arrests: 0, killsOk: 0, killsBad: 0, civBySquad: 0 },
    };
    // A run goes on with whoever is left
    S.officers = start.at.slice(0, setup.run?.who.length || 5).map(([f, x, y], i): Officer => {
      const k = gear[i];
      return {
        id: 'o' + (i + 1),
        n: i + 1,
        el: (['lead', 'blue', 'blue', 'green', 'green'] as const)[i],
        f,
        x,
        y,
        fx: start.face[0],
        fy: start.face[1],
        weapon: k.weapon,
        ...(k.ammo ? { ammo: k.ammo } : {}),
        armour: k.armour,
        // A wound from an earlier mission of a run
        ...(setup.run?.wounded?.includes(setup.run.who[i])
          ? { hurt: 1 as const, hp: ARMOUR[k.armour].hits - 1 }
          : { hp: ARMOUR[k.armour].hits }),
        max: ARMOUR[k.armour].hits,
        ...countItems(k.items.concat((M.LENDS || []).filter((id) => !k.items.includes(id)))),
        mode: 'justified',
        stop: false,
        stun: 0,
        cam: null,
        look: null,
        plan: i ? [{ k: 'follow' }] : [],
        act: 'hold',
        track: 0,
        cd: 0,
        shout: 0,
        wait: 0,
        downed: 0,
        wrongly: 0,
      };
    });
    // The leader waits with one hostage. The rest are spread over both floors.
    const L = T(take(M.SPAWNS.leader.slice(), 'leader')),
      used = [L],
      spread = (list: Spot[], n: string, gap: [most: number, apart: number], bad: (p: Tile) => boolean) => {
        const all = list.map(T);
        for (let i = all.length - 1; i > 0; i--) {
          const j = hash(seed, n, i) % (i + 1);
          [all[i], all[j]] = [all[j], all[i]];
        }
        const out: Tile[] = [];
        for (const p of all)
          if (out.length < gap[0] && !bad(p) && !used.some((q) => q.f === p.f && dist(p, q) < gap[1])) {
            out.push(p);
            used.push(p);
          }
        return out;
      };
    const [least, most] = M.SPAWNS.count,
      hard = setup.hard || 0,
      eased = (what: string) => (setup.ease?.what === what ? (setup.ease.strong ? 2 : 1) : 0),
      drawn = least + (((r('count') * (most - least + 1)) / 100) | 0) + hard,
      // The leader and one more are always there, whom a map may ask the team to take alive
      count = Math.max(2, drawn - 2 * eased('suspects')),
      wing: Tile[] = [];
    for (const gap of [3.5, 2, 1])
      if (wing.length < count - 1)
        wing.push(...spread(M.SPAWNS.suspects, 'wing', [count - 1 - wing.length, gap], (p) => zone(p) === zone(L)));
    S.suspects = [L, ...wing].map((p, i): Suspect => {
      const q = r('gun' + i),
        [fx, fy] = [
          [0, 1],
          [1, 0],
          [-1, 0],
          [0, -1],
        ][r('face' + i) % 4],
        worn = Math.min(80, (M.SPAWNS.armoured ?? 15) + 8 * hard),
        armoured = [worn, worn >> 1, 0][eased('armour')],
        armour: ArmourId = i ? (r('arm' + i) < armoured ? 'light' : 'none') : 'light';
      return {
        id: 's' + (i + 1),
        n: i + 1,
        leader: !i,
        ...p,
        fx,
        fy,
        weapon: i ? (q < 60 ? 'pistol' : q < 80 ? 'shotgun' : 'smg') : 'rifle',
        armour,
        hp: ARMOUR[armour].hits,
        max: ARMOUR[armour].hits,
        morale: ((i ? 40 : 62) + (r('morale' + i) * (i ? 45 : 30)) / 100) | 0,
        mode: 'calm',
        stun: 0,
        flashed: 0,
        timer: 0,
        aim: 0,
        cd: 0,
        goal: null,
        think: 0,
        unseen: 0,
        home: zone(p)!,
        from: null,
        ...(M.GAS !== undefined && (!i || r('gas' + i) < M.GAS) ? { gas: 1, mask: 1 as const } : {}),
      };
    });
    const mate = M.SPAWNS.civilians.map(T).filter((p) => zone(p) === zone(L) && !same(p, L))[0];
    if (mate) used.push(mate);
    const { WOUNDED } = M,
      hurt = WOUNDED && T(take(WOUNDED.at.slice(), 'wounded'));
    if (hurt) {
      used.push(hurt);
      S.clock = { last: WOUNDED.turns };
    }
    // The map's own goals. A thing never lies under somebody, nor two in one place
    const placed: Tile[] = [],
      spot = (at: Spot[], n: string) => {
        const free = at.filter((p) => ![...used, ...placed].some((q) => same(q, T(p)))),
          p = T(take((free.length ? free : at).slice(), n));
        placed.push(p);
        return p;
      };
    let witness: Tile | undefined;
    const goals = M.GOALS.map((g, i): GoalState => {
      const id = 'g' + (i + 1),
        base = { id, kind: g.kind, name: g.name, ...(g.optional ? { optional: true } : {}) };
      switch (g.kind) {
        case 'arrest': {
          const s = S.suspects[g.who === 'leader' ? 0 : 1 + (((r(id) * (S.suspects.length - 1)) / 100) | 0)];
          s.name = g.name;
          return { ...base, who: s.id };
        }
        case 'witness':
          witness = spot(g.at, id);
          used.push(witness);
          return base;
        default:
          return { ...base, at: spot(g.at, id), ...(g.kind === 'bomb' ? { last: g.turns } : {}) };
      }
    });
    const first = [...(mate ? [mate] : []), ...(hurt ? [hurt] : []), ...(witness ? [witness] : [])];
    S.civs = [
      ...first,
      ...spread(M.SPAWNS.civilians, 'civ', [(M.SPAWNS.hostages || 4) - first.length, 2], () => false),
    ].map((p, i): Civilian => ({
      id: 'c' + (i + 1),
      n: i + 1,
      ...p,
      fx: 0,
      fy: 1,
      hp: p === hurt ? 1 : 2,
      max: 2,
      armour: 'none',
      ...(p === hurt ? { wounded: 1, comply: 1 } : {}),
      mode: 'scared',
      stun: 0,
      nerve: r('nerve' + i),
      calls: 0,
      goal: null,
      unseen: 0,
    }));
    if (goals.length) S.goals = goals;
    const asked = goals.find((g) => g.kind === 'witness');
    if (asked) {
      const c = S.civs[first.indexOf(witness!)];
      c.name = asked.name;
      asked.who = c.id;
      S.unlooked = looks(w);
    }
    if (M.MUSIC) S.music = 'on';
    if (M.RELEASE) S.steel = 'locked';
    const lead = ZD[zone(L)!];
    S.doors = DOORS.map((d): DoorState => ({
      id: d.id,
      f: d.f,
      x: d.x,
      y: d.y,
      open: d.kind === 'arch',
      arch: d.kind === 'arch',
      locked:
        d.kind === 'steel' ||
        (!M.DRILL &&
          eased('traps') < 2 &&
          (d.kind === 'outside'
            ? r('lock' + d.id) < 60
            : lead.includes(d.id)
              ? r('lock' + d.id) < 70
              : d.kind === 'door' && r('lock' + d.id) < 12)),
      trapped:
        !M.DRILL &&
        !eased('traps') &&
        d.kind !== 'arch' &&
        d.kind !== 'steel' &&
        r('trap' + d.id) < (lead.includes(d.id) ? 25 : 8),
      charge: false,
      wedged: false,
      knowLock: d.kind === 'steel',
      knowTrap: false,
      seen: d.kind === 'arch',
    }));
    return S;
  }
  return { newMission };
}

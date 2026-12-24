/* Game rules. Pure and deterministic: resolveTurn(state, orders) -> { state, frames, log }.
   - The map comes from ../maps/house/house.js. Nothing here knows about a particular room or door.
   - State and orders are plain JSON, so a save is JSON.stringify(state).
   - orders[officerId] = { plan?, mode, stop }; orders.cmd = { blue: command, green: command }.
     A command is turned into steps by compile(); officers also react on their own while it runs.
   - Every random roll is a hash of (seed, turn, who, what, count): the same orders from the same
     state always give the same result, and one person's roll never changes another's. */
const Engine = (M => {
  // ---- Numbers to tune. 10 ticks = 1 second, 1 tile = 1 m.
  const RULES = {
    turnTicks: 50, softCover: 15, hardCover: 40,
    walk: 5, walkDiag: 7, quiet: 8, quietDiag: 11, heavy: 1,
    knock: 10, open: 10, pick: 40, disarm: 30, kick: 8, kickLocked: 70, camera: 20, listen: 25, charge: 20, blow: 3,
    throwT: 5, fuse: 10, arrest: 15, secure: 10, check: 8, wedge: 12, unwedge: 15, force: 100,
    flashRadius: 3.6, flashSuspect: 30, flashOfficer: 18, throwMax: 9,
    react: 4, reactAggressive: 3, suspectAim: 6, shoutEvery: 13, holdPatience: 60, nerve: 62,
    noise: { walk: 4, shout: 10, kick: 18, flash: 22, shot: 24, blast: 30, pick: 1.5, force: 14 },
  };
  // hits: pistol hits to go down. dmg: how many pistol hits one shot counts as.
  const ARMOUR = { none: { name: 'No armour', hits: 2 }, light: { name: 'Light armour', hits: 3 }, heavy: { name: 'Heavy armour', hits: 4, slow: 1 } };
  const WEAPON = {
    pistol: { name: 'Pistol', acc: 84, fall: 5, rate: 7, dmg: () => 1 }, smg: { name: 'Submachine gun', acc: 92, fall: 5, rate: 4, dmg: () => 1 },
    rifle: { name: 'Rifle', acc: 94, fall: 3, rate: 7, dmg: () => 2 }, shotgun: { name: 'Shotgun', acc: 98, fall: 7, rate: 9, dmg: d => d <= 4 ? 2 : 1 } };
  const KITS = {
    assault: { name: 'Assault', weapon: 'rifle', armour: 'light', flash: 2, charge: 0, wedge: 1, camera: 0 },
    breacher: { name: 'Breacher', weapon: 'shotgun', armour: 'heavy', flash: 1, charge: 2, wedge: 1, camera: 0 },
    scout: { name: 'Scout', weapon: 'smg', armour: 'light', flash: 1, charge: 0, wedge: 3, camera: 1 } };
  const DEFAULT_KITS = ['scout', 'assault', 'breacher', 'assault', 'scout'];

  // ---- Map tables, built once
  const { W, H, DOORS } = M, N = 2 * W * H, I = p => (p.f * H + p.y) * W + p.x, P = i => ({ f: i / (W * H) | 0, y: (i / W | 0) % H, x: i % W });
  const TILES = []; M.each(p => TILES.push(p));
  const SHOWN = []; for (let i = 0; i < N; i++) { const p = P(i), c = M.cell(p.f, p.x, p.y); if (!'# '.includes(c)) SHOWN.push(p); }
  const doorAt = new Int8Array(N).fill(-1); for (const d of DOORS) doorAt[I(d)] = d.id;
  const SIDES = DOORS.map(d => M.sides(d));
  const ZONE = new Array(N).fill(null);
  for (const p of SHOWN) ZONE[I(p)] = doorAt[I(p)] >= 0 ? null : M.room(p);
  for (const s of M.STAIRS) { const end = f => { const y = f ? s.high.at(-1) + s.up : s.low[0] - s.up; return ZONE[I({ f, x: s.x[0], y })]; }; for (const x of s.x) { for (const y of s.low) ZONE[I({ f: 0, x, y })] = end(0); for (const y of s.high) ZONE[I({ f: 1, x, y })] = end(1); } }
  const zone = p => ZONE[I(p)];
  const ZT = {}; for (const p of TILES) { const z = zone(p); if (z) (ZT[z] = ZT[z] || []).push(p); }
  const ZD = {}; for (const d of DOORS) for (const s of SIDES[d.id]) (ZD[zone(s)] = ZD[zone(s)] || []).push(d.id);
  const CHOKE = new Uint8Array(N); for (const d of DOORS) { CHOKE[I(d)] = 2; for (const s of SIDES[d.id]) CHOKE[I(s)] = 1; }
  for (const p of TILES) if (M.cell(p.f, p.x, p.y) === '/') CHOKE[I(p)] = 1;
  const NEXT = []; for (const p of TILES) NEXT[I(p)] = M.steps(p).map(([q, diag]) => [I(q), diag ? 7 : 5]);
  const near = (a, b) => a.f === b.f && Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;
  const dist = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2) + (a.f === b.f ? 0 : 4);
  const same = (a, b) => a.x === b.x && a.y === b.y && a.f === b.f;
  const at = p => ({ f: p.f, x: p.x, y: p.y });

  // ---- Sight. LOS holds, for two tiles, which doors must be open (as bits), or -1 when a wall is in the way.
  const LOS = new Int32Array(N * N).fill(-2);
  function los(a, b) {
    const k = I(a) * N + I(b); if (LOS[k] !== -2) return LOS[k];
    let m = 0; const t = M.sight(a, b, d => { m |= 1 << d.id; return true; });
    return LOS[k] = LOS[I(b) * N + I(a)] = t ? m : -1;
  }
  // ---- Covering a room. What one pair of eyes adds is counted tile by tile: ways in matter most, then the room, then what shows through open doors.
  const DIRS = [...Array(16).keys()].map(i => ({ fx: Math.round(Math.cos(i * Math.PI / 8) * 100), fy: Math.round(Math.sin(i * Math.PI / 8) * 100) }));
  const worth = (S, z, p) => { const d = doorAt[I(p)]; if (d >= 0) return SIDES[d].some(q => zone(q) === z) ? S.doors[d].wedged ? 1 : 4 : .3; return zone(p) !== z ? .3 : (NEXT[I(p)] || []).some(([j]) => P(j).f !== p.f) ? 3 : 1; };
  const inSight = (S, from) => { const m = openMask(S), out = []; for (const p of SHOWN) { const l = los(from, p); if (l >= 0 && !(l & ~m)) out.push(p); } return out; };
  // Where a team should stand and look so that together they see the most of a room. fixed: officers who are there but not moving.
  function coverage(S, z, team, fixed, free) {
    const taken = new Map(), seen = new Map(), plan = {}, add = (l, n) => { for (const i of l) seen.set(i, (seen.get(i) || 0) + n); }, value = new Map();
    const views = tile => { const v = inSight(S, tile); for (const p of v) if (!value.has(I(p))) value.set(I(p), worth(S, z, p)); return DIRS.map(d => ({ ...d, sees: v.filter(p => M.inCone({ ...tile, ...d }, p)).map(I) })); };
    for (const q of fixed) add(inSight(S, q).filter(p => M.inCone(q, p)).map(I), 1);
    let spots = ZT[z].filter(t => CHOKE[I(t)] < 1 && free(t)); if (spots.length < team.length) spots = ZT[z].filter(t => CHOKE[I(t)] < 2 && free(t));
    const all = spots.map(t => ({ t, i: I(t), views: views(t) }));
    for (let pass = 0; pass < 3; pass++) for (const o of team) {
      const was = plan[o.id], F = field(S, o, 'o'); let b = null; if (was) { add(was.sees, -1); taken.delete(was.i); }
      for (const { t, i, views } of all) { if (taken.has(i) || F.D[i] > 60) continue; const cost = F.D[i] / 5 * .4 + ([...taken.values()].some(u => near(u, t)) ? 1.5 : 0);
        for (const v of views) { let g = -cost; for (const j of v.sees) g += value.get(j) * (seen.get(j) > 0 ? .1 : 1); if (!b || g > b.g + 1e-9) b = { g, i, t, fx: v.fx, fy: v.fy, sees: v.sees }; } }
      if (b) { plan[o.id] = b; taken.set(b.i, b.t); add(b.sees, 1); }
    }
    return plan;
  }
  const openMask = S => { let m = 0; for (const d of S.doors) if (d.open) m |= 1 << d.id; return m; };
  const clearLine = (S, a, b) => { const m = los(a, b); return m >= 0 && S.doors.every(d => d.open || !(m >> d.id & 1)); };
  const lineIf = (a, b, ids) => { const m = los(a, b); let ok = 0; for (const i of ids) ok |= 1 << i; return m >= 0 && !(m & ~ok & ~ARCH); };
  let ARCH = 0; for (const d of DOORS) if (d.kind === 'arch') ARCH |= 1 << d.id;
  const tilesTo = (a, b) => M.sight(a, b, () => true) || [];
  const sees = (S, e, p) => M.inCone(e, p) && clearLine(S, e, p);
  const camSees = (S, o, p) => { const [d, i] = o.cam, eye = SIDES[d][i]; return zone(p) === zone(eye) && (dist(eye, p) < 1.1 || M.inCone({ ...eye, fx: eye.x - DOORS[d].x, fy: eye.y - DOORS[d].y }, p)) && clearLine(S, eye, p); };
  const able = o => o.hp > 0 && !o.stun;
  const eyesOn = (S, o, p) => able(o) && (sees(S, o, p) || (o.cam && camSees(S, o, p)));
  const squadSees = (S, p) => S.officers.some(o => eyesOn(S, o, p));
  function visible(S) {
    const out = new Uint8Array(N), m = openMask(S);
    for (const o of S.officers) { if (!able(o)) continue; const k = I(o) * N;
      for (const p of SHOWN) { const i = I(p); if (out[i]) continue; let l = LOS[k + i]; if (l === -2) l = los(o, p); if (l >= 0 && !(l & ~m) && M.inCone(o, p)) out[i] = 1; else if (o.cam && camSees(S, o, p)) out[i] = 1; } }
    return out;
  }

  // ---- Walking distance from a tile to everywhere. kind: 'o' officers, 's' suspects and civilians, 'n' how far sound carries.
  const FIELDS = new Map();
  function field(S, src, kind) {
    let o = 0, k = 0, w = 0; for (const d of S.doors) { if (d.open) o |= 1 << d.id; if (d.knowLock && d.locked) k |= 1 << d.id; if (d.wedged) w |= 1 << d.id; }
    const key = kind + I(src) + '|' + o + '|' + (kind === 'o' ? k : 0) + '|' + w; let F = FIELDS.get(key); if (F) return F;
    if (FIELDS.size > 3000) FIELDS.clear();
    const D = new Int32Array(N).fill(1e9), Q = new Int32Array(N).fill(-1), B = [[I(src)]]; D[I(src)] = 0;
    for (let c = 0; c < B.length; c++) { if (!B[c]) continue; for (const i of B[c]) { if (D[i] !== c) continue;
      for (const [j, cost] of NEXT[i]) {
        if (kind === 's' && ZONE[j] === 'Outside') continue;
        const d = doorAt[j]; let n = c + cost;
        if (d >= 0 && !(o >> d & 1)) n += kind === 'n' ? 15 : (w >> d & 1) ? (kind === 'o' ? 40 : 400) : kind === 'o' ? (k >> d & 1 ? 45 : 12) : 8;
        if (n < D[j]) { D[j] = n; Q[j] = i; (B[n] = B[n] || []).push(j); } } } }
    F = { D, Q }; FIELDS.set(key, F); return F;
  }
  function path(S, a, b, kind = 'o') { const F = field(S, a, kind); if (F.D[I(b)] >= 1e9) return null; const out = []; let k = I(b); const s = I(a); while (k !== s) { out.unshift(P(k)); k = F.Q[k]; } return out; }
  const far = (S, a, b, kind = 'o') => field(S, a, kind).D[I(b)] / 5;

  // ---- Random
  function hash(...parts) { let h = 2166136261; for (const c of parts.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return h >>> 0; }
  function roll(S, who, what) { const k = who + ':' + what; S.rolls[k] = (S.rolls[k] || 0) + 1; return hash(S.seed, S.turn, k, S.rolls[k]) % 100; }
  const pick = (S, who, what, list) => list[Math.floor(roll(S, who, what) * list.length / 100)];

  // ---- New mission. setup: { start: index into SPAWNS.squad, kits: five kit names }
  function newMission(seed, setup = {}, rules) {
    const r = (...n) => hash(seed, 'setup', ...n) % 100, take = (list, n) => list.splice(r(n) * list.length / 100 | 0, 1)[0], T = ([f, x, y]) => ({ f, x, y });
    const kits = setup.kits || DEFAULT_KITS, start = M.SPAWNS.squad[setup.start || 0];
    const S = { v: 2, seed, setup: { start: setup.start || 0, kits }, turn: 1, rules: { ...RULES, ...rules }, rolls: {}, over: null, flying: [], heard: [], known: {}, player: 'o1', marks: 0, bangs: {}, sweeps: {}, quiet: 0, knocks: 0, cmdN: 0,
      task: { blue: 'Following you', green: 'Following you' }, stats: { shots: 0, bad: 0, arrests: 0, killsOk: 0, killsBad: 0, civBySquad: 0 } };
    S.officers = start.at.map(([f, x, y], i) => { const k = KITS[kits[i]]; return { id: 'o' + (i + 1), n: i + 1, el: ['lead', 'blue', 'blue', 'green', 'green'][i], f, x, y, fx: start.name === 'Garage side' ? -1 : 0, fy: start.name === 'Front drive' ? -1 : start.name === 'Back garden' ? 1 : 0,
      kit: kits[i], weapon: k.weapon, armour: k.armour, hp: ARMOUR[k.armour].hits, max: ARMOUR[k.armour].hits, flash: k.flash, charge: k.charge, wedge: k.wedge, camera: k.camera,
      mode: 'justified', stop: false, stun: 0, cam: null, look: null, plan: i ? [{ k: 'follow' }] : [], act: 'hold', track: 0, cd: 0, shout: 0 }; });
    // The leader waits upstairs with one hostage. The rest are spread over both floors.
    const L = T(take(M.SPAWNS.leader.slice(), 'leader')), used = [L], spread = (list, n, gap, bad) => { const all = list.map(T); for (let i = all.length - 1; i > 0; i--) { const j = hash(seed, n, i) % (i + 1); [all[i], all[j]] = [all[j], all[i]]; } const out = []; for (const p of all) if (out.length < gap[0] && !bad(p) && !used.some(q => q.f === p.f && dist(p, q) < gap[1])) { out.push(p); used.push(p); } return out; };
    const [least, most] = M.SPAWNS.count, count = least + (r('count') * (most - least + 1) / 100 | 0), wing = [];
    for (const gap of [3.5, 2, 1]) if (wing.length < count - 1) wing.push(...spread(M.SPAWNS.suspects, 'wing', [count - 1 - wing.length, gap], p => zone(p) === zone(L)));
    S.suspects = [L, ...wing].map((p, i) => { const q = r('gun' + i), [fx, fy] = [[0, 1], [1, 0], [-1, 0], [0, -1]][r('face' + i) % 4], armour = i ? (r('arm' + i) < 15 ? 'light' : 'none') : 'light';
      return { id: 's' + (i + 1), n: i + 1, leader: !i, ...p, fx, fy, weapon: i ? (q < 60 ? 'pistol' : q < 80 ? 'shotgun' : 'smg') : 'rifle', armour, hp: ARMOUR[armour].hits, max: ARMOUR[armour].hits, morale: (i ? 40 : 62) + r('morale' + i) * (i ? 45 : 30) / 100 | 0, mode: 'calm', stun: 0, flashed: 0, timer: 0, aim: 0, cd: 0, goal: null, think: 0, unseen: 0, home: zone(p), from: null }; });
    const mate = M.SPAWNS.civilians.map(T).filter(p => zone(p) === zone(L) && !same(p, L))[0]; if (mate) used.push(mate);
    S.civs = [...(mate ? [mate] : []), ...spread(M.SPAWNS.civilians, 'civ', [mate ? 3 : 4, 2], () => false)].map((p, i) => ({ id: 'c' + (i + 1), n: i + 1, ...p, fx: 0, fy: 1, hp: 2, max: 2, armour: 'none', mode: 'scared', stun: 0, nerve: r('nerve' + i), calls: 0, goal: null, unseen: 0 }));
    const lead = ZD[zone(L)];
    S.doors = DOORS.map(d => ({ id: d.id, f: d.f, x: d.x, y: d.y, open: d.kind === 'arch', arch: d.kind === 'arch', locked: d.kind === 'outside' ? r('lock' + d.id) < 60 : lead.includes(d.id) ? r('lock' + d.id) < 70 : d.kind === 'door' && r('lock' + d.id) < 12, trapped: d.kind !== 'arch' && r('trap' + d.id) < (lead.includes(d.id) ? 25 : 8), charge: false, wedged: false, knowLock: false, knowTrap: false, seen: d.kind === 'arch' }));
    return S;
  }
  const secured = s => s.mode === 'cuffed' || (s.hp <= 0 && !!s.checked);
  const out = s => s.hp <= 0 || s.mode === 'cuffed';
  const handsUp = s => s.mode === 'up' || s.mode === 'fake';
  const danger = s => !out(s) && !s.stun && (s.mode === 'fight' || s.mode === 'threat');
  const civOut = c => c.hp <= 0 || c.mode === 'secured';

  // ---- Commands: { k, d, to, id, zone, quiet, mark, g }. Both elements act as one when g matches.
  const COMMANDS = { stack: 'Stack up', open: 'Open and clear', bang: 'Open, bang and clear', kick: 'Kick and clear', blow: 'Blow the door and clear', camera: 'Check under the door', listen: 'Listen at the door', draw: 'Knock and wait in ambush', wedge: 'Wedge shut',
    clear: 'Move in and clear', bangin: 'Bang and clear', sweep: 'Clear this room', move: 'Move here', look: 'Cover this spot', flash: 'Flashbang here', arrest: 'Challenge and arrest', check: 'Check the body', secure: 'Secure', follow: 'Follow', hold: 'Hold here' };
  const ENTRY = ['open', 'bang', 'kick', 'blow', 'clear', 'bangin'];
  const doing = (c, room) => ({ stack: 'Stacking up', follow: 'Following you', hold: 'Holding position', camera: 'Checking under the door', listen: 'Listening at the door', draw: 'Waiting in ambush', wedge: 'Wedging the door', move: 'Moving', look: 'Covering', flash: 'Throwing a flashbang', arrest: 'Making an arrest', check: 'Checking a suspect', secure: 'Securing a hostage' }[c.k] || (room ? 'Clearing the ' + room[0].toLowerCase() + room.slice(1) : COMMANDS[c.k]));
  // Why a group cannot do something, or null
  function cannot(S, men, k, d) {
    if (!men.length) return 'Nobody left to do it'; const D = S.doors[d];
    if (['bang', 'bangin', 'flash'].includes(k) && !men.some(o => o.flash)) return 'No flashbangs left';
    if (k === 'blow' && !men.some(o => o.charge) && !(D && D.charge)) return 'No breaching charge';
    if (k === 'camera' && !men.some(o => o.camera)) return 'No camera';
    if (k === 'wedge' && !men.some(o => o.wedge)) return 'No wedges left';
    if (k === 'wedge' && D && (D.wedged || D.arch)) return D.arch ? 'There is no door to wedge' : 'Already wedged';
    return null;
  }
  // Where a door's group stands: beside it, not in front of it. lat = offset along the wall, dep = distance from it.
  function frame(d, i) { const D = DOORS[d], a = SIDES[d][i], v = a.x === D.x; return { a, lat: p => v ? p.x - D.x : p.y - D.y, dep: p => v ? (p.y - D.y) * (a.y - D.y) : (p.x - D.x) * (a.x - D.x) }; }
  function posts(S, d, i, wing) {
    const { a, lat, dep } = frame(d, i), z = zone(a), F = field(S, a, 'o');
    return ZT[z].filter(p => p.f === a.f && !same(p, a) && dep(p) > 0 && F.D[I(p)] <= 26 && dist(p, a) < 4.3).map(p => { const l = lat(p); return [Math.hypot(l, dep(p) - 1) + (l === 0 ? 3 : 0) + (wing && l * wing < 0 ? 1.2 : 0) + (CHOKE[I(p)] ? 1.4 : 0) + (F.D[I(p)] / 5 > dist(p, a) + 2 ? 3 : 0), p]; }).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  }
  // Where each officer goes on entering, and the corner to check on the way in
  function beats(S, d, i, n) {
    const { a, lat, dep } = frame(d, i), z = zone(a), F = field(S, a, 'o'), taken = new Set(), out = [];
    const free = ZT[z].filter(p => p.f === a.f && dep(p) > 0 && CHOKE[I(p)] < 1 && F.D[I(p)] <= 30), all = ZT[z].filter(p => p.f === a.f);
    for (let q = 0; q < n; q++) { const s = q % 2 ? 1 : -1, wl = q < 2 ? 2 : 1, wd = q < 2 ? 1.6 : 3.4; let best = null;
      for (const p of free) { if (taken.has(I(p))) continue; const c = Math.hypot(lat(p) - s * wl, dep(p) - wd) + (lat(p) * s < 0 ? 1.5 : 0); if (!best || c < best[0]) best = [c, p]; }
      if (best) taken.add(I(best[1]));
      const corner = all.filter(p => lat(p) * s > 0).sort((x, y) => dep(x) - dep(y) || Math.abs(lat(y)) - Math.abs(lat(x)))[0] || all[0];
      out.push({ spot: best && best[1], corner }); }
    return out;
  }
  const sideOf = (S, o, d) => { const [a, b] = SIDES[d], F = field(S, o, 'o'); return F.D[I(a)] <= F.D[I(b)] ? 0 : 1; };

  function compile(S, orders, say) {
    const cmd = orders.cmd || {}, me = S.officers.find(o => o.id === S.player), live = el => S.officers.filter(o => o.el === el && o.id !== S.player && o.hp > 0), jobs = [];
    if (cmd.blue && cmd.green && cmd.blue.g === cmd.green.g) jobs.push([cmd.blue, ['blue', 'green']]); else for (const el of ['blue', 'green']) if (cmd[el]) jobs.push([cmd[el], [el]]);
    let mine = me; for (const s of me.plan) if (s.k === 'move') mine = s.to;
    const used = new Set([I(mine)]), watching = (o, d) => o.cam && (d === undefined || o.cam[0] === d) && near(o, DOORS[o.cam[0]]);
    for (const [c, els] of jobs) {
      const men = els.flatMap(live); if (!men.length) continue;
      const no = cannot(S, men, c.k, c.d); if (no) { for (const el of els) S.task[el] = no; if (say) say('cant', men[0], (els.length > 1 ? 'Team' : els[0] === 'blue' ? 'Blue' : 'Green') + ' can\'t do that: ' + no.toLowerCase()); continue; }
      const g = 'g' + (++S.cmdN), q = !!c.quiet, set = (o, plan) => { o.plan = plan; o.look = null; o.path = null; o.cam = null; o.g = g; };
      const by = p => men.slice().sort((a, b) => far(S, a, p) - far(S, b, p) || a.n - b.n), take = list => { const t = list.find(p => !used.has(I(p))); if (t) used.add(I(t)); return t; };
      const D = c.d !== undefined && S.doors[c.d], name = z => { for (const el of els) S.task[el] = doing(c, z); }; name(null);
      if (c.k === 'follow') { men.forEach(o => set(o, [{ k: 'follow' }])); continue; }
      if (c.k === 'hold') { men.forEach(o => watching(o) ? o.plan = [] : set(o, [{ k: 'guard' }])); continue; }
      if (c.k === 'look') { men.forEach(o => set(o, [{ k: 'face', to: c.to }])); continue; }
      if (c.k === 'move') { const F = field(S, c.to, 'o'), z = zone(c.to), spots = TILES.filter(t => F.D[I(t)] < 22 && (same(t, c.to) || (zone(t) === z && !CHOKE[I(t)]))).sort((a, b) => F.D[I(a)] - F.D[I(b)]); by(c.to).forEach(o => set(o, [{ k: 'move', to: take(spots) || c.to, quiet: q }, { k: 'guard' }])); continue; }
      if (c.k === 'flash') { const o = by(c.to).find(o => o.flash); set(o, [{ k: 'flash', to: c.to, g }, ...o.plan.filter(s => s.k !== 'flash')]); continue; }
      if (['arrest', 'check', 'secure'].includes(c.k)) { const l = by(S.known[c.id] || me); set(l[0], [{ k: c.k, id: c.id, quiet: q }, { k: 'guard' }]); if (l[1]) set(l[1], [...(c.k === 'arrest' ? [{ k: 'cover', id: c.id, quiet: q }] : []), { k: 'guard' }]); continue; }
      if (c.k === 'sweep') { name(c.zone); S.sweeps[g] = { zone: c.zone, seen: {} }; men.forEach(o => set(o, [{ k: 'sweep', g, quiet: q }])); continue; }
      // Everything else happens at a door
      for (const o of S.officers) if (o.hp > 0 && !men.includes(o) && watching(o)) used.add(I(o));
      if (['camera', 'listen', 'stack'].includes(c.k) && !D.open && scout(S, c, men, D, set, used, watching, by, g, q)) continue;
      const side = sideOf(S, by(D)[0], c.d), front = SIDES[c.d][side], back = SIDES[c.d][1 - side], target = zone(back), post = {};
      const L = { blue: posts(S, c.d, side, -1), green: posts(S, c.d, side, 1) };
      const go = o => ({ k: 'move', to: post[o.id], quiet: q, must: o === w ? 1 : 0 }), beside = o => near(post[o.id], D);
      const need = { camera: 'camera', wedge: 'wedge', blow: D.charge ? null : 'charge' }[c.k], line = by(front), w = line.find(o => !need || o[need]);      // whoever works the door gets the first place beside it
      for (const o of [w, ...line.filter(o => o !== w)]) post[o.id] = (o === w && take(L[o.el].concat(L[o.el === 'blue' ? 'green' : 'blue']).filter(p => near(p, D)))) || take(L[o.el]) || take(L.blue.concat(front)) || front;
      const wGo = beside(w) ? [go(w)] : [go(w), { k: 'move', to: front, quiet: q, must: 1 }], face = { k: 'face', to: at(D) };
      if (['stack', 'camera', 'listen', 'wedge'].includes(c.k)) { men.forEach(o => set(o, [go(o), face])); if (c.k !== 'stack') set(w, [...wGo, { k: c.k, d: c.d }, ...(c.k === 'camera' ? [] : [face])]); continue; }
      const code = { k: 'hold', code: g }, mark = c.mark ? [{ k: 'hold', code: 'M', base: S.marks }] : [];
      if (c.k === 'draw') { men.forEach(o => set(o, [go(o), code, ...(o === w ? [{ k: 'knock', d: c.d }] : []), face])); continue; }
      name(target); S.sweeps[g] = { zone: target, seen: {} };
      const open = D.open ? [] : [{ k: { kick: 'kick', blow: 'charge' }[c.k] || 'open', d: c.d }];
      let thrower = null, aim = null, step = false;
      if (c.k === 'bang' || c.k === 'bangin') {
        thrower = men.filter(o => o !== w).concat(w).find(o => o.flash && near(post[o.id], D)) || men.find(o => o.flash);
        const known = [...S.suspects].map(s => S.known[s.id]).filter(k => k && !['down', 'cuffed'].includes(k.look) && zone(k) === target), tiles = ZT[target].filter(t => t.f === D.f), mid = list => ({ x: list.reduce((a, k) => a + k.x, 0) / list.length, y: list.reduce((a, k) => a + k.y, 0) / list.length }), goal = mid(known.length ? known : tiles);
        for (const from of [post[thrower.id], front]) { for (const t of tiles) if (lineIf(from, t, [c.d]) && dist(t, D) >= 2.2 && dist(t, from) <= S.rules.throwMax) { const e = Math.hypot(t.x - goal.x, t.y - goal.y); if (!aim || e < aim[0]) aim = [e, t]; } if (aim) { step = from === front; break; } }
        aim = aim && aim[1]; if (!aim) thrower = null;
      }
      const first = o => o === w ? 1 : o === thrower ? 2 : 0, order = men.slice().sort((a, b) => first(a) - first(b) || b.n - a.n), B = beats(S, c.d, 1 - side, order.length);
      order.forEach((o, i) => {
        const p = o === w ? [...wGo] : [go(o)]; p.push(code);
        if (c.k === 'blow' && o === w && !D.open) p.push(...(D.charge ? [] : open), { k: 'move', to: post[w.id] }, ...mark, { k: 'blow', d: c.d }); else p.push(...mark, ...(o === w ? open : []));
        if (o === thrower) { p.push({ k: 'until', d: c.d, n: 1 }); if (step) p.push({ k: 'move', to: front }); p.push({ k: 'flash', to: aim, g }); if (step) p.push(go(o)); }
        p.push(thrower ? { k: 'until', bang: g, n: 1 + i * 6 } : { k: 'until', d: c.d, n: 1 + i * 6 });
        if (B[i].spot) p.push({ k: 'move', to: back }, { k: 'face', to: B[i].corner }, { k: 'move', to: B[i].spot, careful: 1 }, { k: 'ahead' });
        p.push({ k: 'sweep', g }); set(o, p);
      });
    }
  }

  // Camera and listening work together at one door. Whoever already has the camera under it stays put. Returns false if there is only one job to do.
  function scout(S, c, men, D, set, used, watching, by, g, q) {
    const d = c.d, due = k => c.k === k || c.also === k || men.some(o => o.plan.some(s => s.k === k && s.d === d));
    const holder = men.find(o => watching(o, d)), cam = !holder && due('camera') && men.some(o => o.camera), ear = due('listen');
    if (!holder && !(cam && ear)) return false;
    const side = sideOf(S, holder || by(D)[0], d), front = SIDES[d][side], face = { k: 'face', to: at(D) }, rest = men.filter(o => o !== holder), post = {};
    if (holder) { holder.g = g; holder.look = null; holder.path = null; holder.plan = []; used.add(I(holder)); }
    const near1 = by(front).filter(o => o !== holder), spots = [...new Set([posts(S, d, side, -1), posts(S, d, side, 1)].flat())], take = beside => { const p = spots.find(p => !used.has(I(p)) && (!beside || near(p, D))); if (p) used.add(I(p)); return p; };
    const w = cam ? near1.find(o => o.camera) : null; if (w) post[w.id] = take(true) || front;
    let l = ear ? near1.find(o => o !== w) : null; if (l) { const p = take(true); if (p) post[l.id] = p; else l = null; }     // no room beside the door: the camera officer does both
    for (const o of rest) if (!post[o.id]) post[o.id] = take() || front;
    for (const o of rest) set(o, [{ k: 'move', to: post[o.id], quiet: q, must: o === w || o === l ? 1 : 0 }, ...(o === w ? [{ k: 'camera', d }] : []), ...(ear && (o === l || (o === w && !l)) ? [{ k: 'listen', d }] : []), ...(o === w ? [] : [face])]);
    if (holder && ear && !l) holder.plan = [{ k: 'listen', d }];
    return true;
  }

  // ---- One turn
  function resolveTurn(state, orders, preview) {
    const S = JSON.parse(JSON.stringify(state)), R = S.rules, frames = [], log = [];
    S.rolls = {}; S.heard = [];
    let T = 0, ev = [];
    const say = (type, p, text, seen = true, by = null) => { const e = { t: T, turn: S.turn, type, f: p.f, x: p.x, y: p.y, who: by ? by.id : typeof p.id === 'string' ? p.id : undefined, text, seen }; ev.push(e); log.push(e); };
    for (const o of S.officers) { const ord = orders[o.id]; o.halt = false; o.path = null; o.wait = 0; if (ord) { if (ord.plan) { o.plan = JSON.parse(JSON.stringify(ord.plan)); o.look = o.plan.length ? o.look : null; } o.mode = ord.mode; o.stop = !!ord.stop; } }
    compile(S, orders, say);
    // Crouching is a setting of each pair, so it also changes orders they are already carrying out
    for (const o of S.officers) { const ord = orders[o.id]; if (o.id === S.player || !ord || ord.quiet === undefined) continue; o.low = !!ord.quiet; for (const s of o.plan) if (['move', 'arrest', 'check', 'secure', 'cover', 'sweep'].includes(s.k)) s.quiet = o.low; }
    const people = () => [...S.officers, ...S.suspects, ...S.civs];
    const off = e => e.id[0] === 'o', sus = e => e.id[0] === 's', civ = e => e.id[0] === 'c';
    const blocks = e => e.hp > 0 && e.mode !== 'cuffed' && e.mode !== 'secured';
    const holds = (e, p) => blocks(e) && (same(e, p) || (e.mv && !e.mv.done && same(e.mv, p)));
    const whoAt = (p, me) => { for (const l of [S.officers, S.suspects, S.civs]) for (const e of l) if (e !== me && holds(e, p)) return e; };
    const name = e => off(e) ? 'Officer ' + e.n + (e.id === S.player ? ' (you)' : '') : civ(e) ? 'Hostage ' + e.n : e.leader ? 'The leader' : 'Suspect ' + 'ABCDEFG'[e.n - 1];
    const face = (e, p) => { if (p.x !== e.x || p.y !== e.y) { e.fx = p.x - e.x; e.fy = p.y - e.y; } };
    const place = p => { const z = zone(p); return z ? 'the ' + z[0].toLowerCase() + z.slice(1) : 'a doorway'; };

    // ---- Sound travels along the floor plan: round corners freely, through closed doors with a loss
    function noise(p, radius, why) {
      if (preview) return; const F = field(S, p, 'n');
      for (const s of S.suspects) { if (out(s) || s.stun || !['calm', 'wary'].includes(s.mode) || F.D[I(s)] / 5 > radius) continue;
        s.from = at(p); if (s.mode === 'wary') continue;
        s.mode = 'wary'; s.goal = null; s.think = 5 + roll(S, s.id, 'startle') % 6; say('alert', s, name(s) + ' heard ' + why, squadSees(S, s)); }
      if (radius > 15) for (const c of S.civs) if (!civOut(c) && !c.stun && !c.goal && F.D[I(c)] / 5 < 10 && !c.jump) { c.jump = 1; if (roll(S, c.id, 'jump') + (c.comply ? 25 : 0) < 22) bolt(c); }
    }
    function bolt(c) {
      const z = zone(c), F = field(S, c, 's'), opts = TILES.filter(t => F.D[I(t)] > 10 && F.D[I(t)] < 60 && !CHOKE[I(t)] && zone(t) !== 'Outside' && (zone(t) !== z || roll(S, c.id, 'x') < 50)); if (!opts.length) return;
      c.goal = pick(S, c.id, 'run', opts); c.comply = 0; say('panic', c, name(c) + ' panics and runs', squadSees(S, c));
    }
    // Officers knock: some come to look, some get ready, some ignore it. It works less well each time.
    function draw(o) {
      if (preview) return; const F = field(S, o, 'n'), k = S.knocks++ * 15;
      const list = S.suspects.filter(s => !out(s) && !s.stun && !s.leader && ['calm', 'wary'].includes(s.mode) && F.D[I(s)] / 5 < 16).sort((a, b) => F.D[I(a)] - F.D[I(b)] || a.n - b.n); let taken = false;
      for (const s of list) { s.think = 0; s.from = at(o);
        if (!taken && roll(S, s.id, 'bait') < (s.mode === 'calm' ? 75 : 35) - k) { taken = true; s.goal = at(o); s.drawn = S.turn + 1; s.ambush = null; say('alert', s, name(s) + ' takes the bait and comes to look', squadSees(S, s)); }
        else if (s.mode === 'calm' && roll(S, s.id, 'ignore') >= k) { s.mode = 'wary'; s.think = 6; say('alert', s, name(s) + ' hears the knock and does not trust it', squadSees(S, s)); } }
    }
    function openDoor(D, by, how) {
      if (D.open) return; const boom = D.trapped && how !== 'charge' && !(how === 'open' && D.knowTrap) && off(by);
      D.open = true; D.charge = D.wedged = false; if (off(by)) D.knowLock = D.knowTrap = true;
      if (boom && !preview) { say('blast', D, 'The door was trapped'); noise(D, R.noise.blast, 'the trap go off'); for (const e of people()) if (e.hp > 0 && near(e, D)) { hurt(e, 1); e.stun = Math.max(e.stun, 20); } }
      D.trapped = false; D.locked = false; say('door', D, how === 'charge' ? 'The charge blows the door in' : how === 'kick' ? 'Door kicked in' : 'Door opens', off(by) || squadSees(S, D), by);
    }
    function flashAt(p, radius, len, offLen, label, g) {
      if (g) S.bangs[g] = 1; say('flash', p, label); noise(p, R.noise.flash, 'a flashbang'); if (preview) return;
      for (const e of people()) { if (e.hp <= 0 || e.f !== p.f || dist(e, p) > radius || !clearLine(S, p, e)) continue; const n = off(e) ? offLen : len; if (!n) continue;
        e.stun = Math.max(e.stun, n); e.aim = 0; e.track = 0; if (sus(e)) { e.flashed = 1; if (!handsUp(e) && e.mode !== 'cuffed') e.mode = 'wary'; e.timer = 0; e.goal = null; } else if (off(e)) say('stun', e, name(e) + ' is caught by the flash'); else e.goal = null; }
    }
    function hurt(e, n, by) {
      if (e.hp <= 0) return; e.hp = Math.max(0, e.hp - n); const down = !e.hp;
      if (off(e)) say('hit', e, name(e) + (down ? ' is down' : ' is hit but still up'));
      else if (civ(e)) { say('hit', e, name(e) + (down ? ' has been killed' : ' is wounded'), squadSees(S, e)); if (down && by && off(by)) S.stats.civBySquad++; if (!down && e.mode !== 'secured') bolt(e); }
      else { say('hit', e, name(e) + (down ? ' is down' : ' is hit'), squadSees(S, e)); if (down) { S.stats[e.lastBad ? 'killsBad' : 'killsOk']++; shaken(e); } else { e.morale -= 20; if (by) face(e, by); if (danger(e)) { e.mode = 'contact'; e.timer = 3; e.held = null; } } }
      if (down) { e.mv = null; e.cam = null; e.goal = null; }
    }
    const shaken = who => { for (const s of S.suspects) if (s !== who && !out(s) && (s.f === who.f && dist(s, who) < 12)) s.morale -= 15; };

    function shoot(a, b, hits) {
      if (!clearLine(S, a, b)) return; const w = WEAPON[a.weapon], d = dist(a, b); let p = w.acc - w.fall * d - (off(a) ? 0 : 6); if (a.mv) p -= 18; if (b.mv) p -= 10;
      let cover = 0; for (const c of tilesTo(a, b)) if (near(c, b)) { const k = M.cell(c.f, c.x, c.y); if (k === 's') cover = Math.max(cover, R.softCover); if (k === 'c') cover = Math.max(cover, R.hardCover); }
      p = Math.max(8, Math.min(95, p - cover)); const hit = roll(S, a.id, 'shot') < p, mine = off(a), shot = { type: 'shot', t: T, turn: S.turn, who: a.id, at: b.id, gun: a.weapon, f: a.f, x: a.x, y: a.y, tf: b.f, tx: b.x, ty: b.y, hit, off: mine, seen: mine || off(b) || squadSees(S, a) || squadSees(S, b) };
      if (mine) { S.stats.shots++; b.lastBad = !danger(b); if (b.lastBad) S.stats.bad++; }
      shot.text = name(a) + ' fires at ' + name(b) + (mine && b.lastBad ? ', who was not a threat' : '') + (hit ? '' : ' and misses') + (cover ? ' (cover)' : ''); ev.push(shot); log.push(shot);
      if (hit) hits.push([b, w.dmg(d), a]);
      else if (!mine || a.mode === 'aggressive') {        // officers' misses are only dangerous when aggressive; suspects' always are
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
        const risk = people().find(e => e !== a && e !== b && e.hp > 0 && e.f === b.f && (e.x - a.x) * dx + (e.y - a.y) * dy > len * 1.5 && Math.abs((e.x - a.x) * dy - (e.y - a.y) * dx) / len < 1.1 && dist(a, e) < d + 6 && clearLine(S, a, e));
        if (risk && roll(S, a.id, 'stray') < 30) { say('stray', risk, 'Stray shot from ' + name(a) + ' hits ' + name(risk)); if (sus(risk)) risk.lastBad = !danger(risk); hits.push([risk, w.dmg(dist(a, risk)), a]); } }
      if (!mine && off(b) && b.hp > 0 && !b.stun && !b.track) face(b, a);
      noise(a, R.noise.shot, 'gunfire');
    }

    // ---- Officers
    const codeReady = (c, st) => c === 'M' ? S.marks > st.base : S.officers.every(o => o.hp <= 0 || !o.plan.some(s => s.k === 'hold' && s.code === c) || (o.plan[0].k === 'hold' && o.plan[0].code === c && !o.mv && !o.stun && !o.halt));
    function openWork(o, st, D) {
      if (D.open) return true;
      const need = (D.wedged ? R.unwedge : 0) + R.open + (D.locked && !preview ? R.pick - R.open : 0) + (D.trapped && D.knowTrap ? R.disarm : 0); if (st.on !== D.id) { st.on = D.id; st.n0 = 0; } st.n0++;
      if (D.locked && !D.knowLock && !preview && st.n0 >= 6) { D.knowLock = true; say('door', D, 'Locked. Picking it quietly', true, o); }
      o.act = D.wedged ? 'open' : D.trapped && D.knowTrap ? 'disarm' : D.locked && D.knowLock ? 'pick' : 'open';
      if (st.n0 >= need) { openDoor(D, o, 'open'); return true; } return false;
    }
    const passable = e => off(e) || civ(e) || handsUp(e) || e.stun > 0;
    const busy = (id, k, not) => S.officers.some(q => q !== not && q.hp > 0 && q.plan[0] && q.plan[0].k === k && q.plan[0].id === id);
    function walkTo(o, to, quiet, wants) {     // returns true when there, or as near as makes sense
      if (o.mv) { o.act = quiet ? 'quiet' : 'walk'; return false; } if (same(o, to)) return true;
      if (!o.path || !o.path.length || !NEXT[I(o)].some(([j]) => j === I(o.path[0])) || o.pathTo !== I(to)) { o.path = path(S, o, to); o.pathTo = I(to); }
      if (!o.path) return true;
      const n = o.path[0], dn = doorAt[I(n)], last = same(n, to);
      if (dn >= 0 && !S.doors[dn].open) { face(o, n); if (S.officers.some(q => q !== o && q.plan[0] && q.plan[0].on === dn && ['open', 'pick', 'disarm'].includes(q.act) && q.n < o.n)) o.act = 'queue2'; else openWork(o, o.plan[0], S.doors[dn]); return false; }
      const w = whoAt(n, o), solo = o.plan[0].k;
      if (w && last && CHOKE[I(to)] < 2 && (handsUp(w) || civ(w)) && solo === 'move') return true;
      if (w && sus(w) && o.id !== S.player && solo !== 'arrest' && (handsUp(w) || w.stun) && !busy(w.id, 'arrest')) { o.plan.unshift({ k: 'arrest', id: w.id, auto: 1 }); o.path = null; o.act = 'arrest'; return false; }
      if (w) { o.wait++;
        const going = w.mv || (off(w) && w.plan[0] && w.plan[0].k === 'move' && !w.stun);
        if (last && o.plan[0].must && off(w) && w.id !== S.player && able(w) && !w.mv && o.wait > 1) { o.act = 'pass'; wants.push({ e: o, to: n, quiet, push: 1 }); return false; }
        if (passable(w) && o.wait > (going ? 6 : 1)) {
          if (last && CHOKE[I(to)] < 2 && !(o.plan[0].must && o.wait < 40)) { o.wait = 0; return true; }
          for (let i = 1; i < Math.min(5, o.path.length); i++) { const q = o.path[i], b = whoAt(q, o), dq = doorAt[I(q)]; if (dq >= 0 && !S.doors[dq].open) break; if (!b) { o.act = 'pass'; wants.push({ e: o, to: q, quiet, via: o.path.slice(0, i) }); return false; } if (!passable(b)) break; }
          if (o.wait > (o.plan[0].must ? 40 : 6) && far(S, o, to) < 4) { o.wait = 0; return true; } }
      } else o.wait = 0;
      o.act = w ? 'queue' : quiet ? 'quiet' : 'walk'; wants.push({ e: o, to: n, quiet }); return false;
    }
    // Step off a doorway or stairs before settling
    function stepClear(o, z, wants, quiet) {
      if (o.mv || !CHOKE[I(o)]) return false; const F = field(S, o, 'o'), on = doorAt[I(o)]; let b = null;
      for (const t of on >= 0 ? SIDES[on].flatMap(p => ZT[zone(p)]) : ZT[z] || []) { const d = F.D[I(t)] + (CHOKE[I(t)] ? 30 : 0) + (on >= 0 && zone(t) !== z ? 4 : 0); if (d < (on >= 0 ? 80 : 40) && (on >= 0 || !CHOKE[I(t)]) && !whoAt(t, o) && (!b || d < b[0])) b = [d, t]; }
      if (!b) return false; walkTo(o, b[1], quiet, wants); return true;
    }
    const reach = (z, o, p) => { const q = zone(p); return !q || q === z || q === zone(o); };
    // Standing guard: look wherever the team sees least. What no one can cover from here gets a glance during the turn.
    function watch(o) {
      const z = zone(o); if (!z || z === 'Outside') return false; if (o.home && (T + o.n) % 5 && T > 1) return true;
      const v = inSight(S, o), mates = S.officers.filter(q => q !== o && able(q)).map(q => ({ ...at(q), ...(q.home || { fx: q.fx, fy: q.fy }) }));
      const list = v.map(p => { const up = S.suspects.some(q => !out(q) && handsUp(q) && same(q, p)); return [p, (up ? 8 : worth(S, z, p)), mates.some(q => sees(S, q, p))]; });
      const best = (keep, only) => { let b = null; for (const d of [...(keep ? [keep] : []), ...DIRS]) { let g = d === keep ? .5 : 0; for (const [p, w, c] of list) if (M.inCone({ ...at(o), ...d }, p)) g += only ? (only(p, c) ? w : 0) : c ? w * .1 : w; if (!b || g > b.g + 1e-9) b = { g, fx: d.fx, fy: d.fy }; } return b; };
      const h = best(o.home || { fx: o.fx, fy: o.fy }); o.home = { fx: h.fx, fy: h.fy }; o.fx = h.fx; o.fy = h.fy;
      const from = 8 + o.n % 4 * 8; if (T >= from && T < from + 8) { const g = best(null, (p, c) => !c && !M.inCone({ ...at(o), ...o.home }, p)); if (g.g >= 2) { o.fx = g.fx; o.fy = g.fy; } }
      return true;
    }
    // Clear one room: arrest whoever has given up, watch whoever has not, look everywhere, then see to the wounded and the hostages
    function sweep(o, st, wants) {
      const W0 = S.sweeps[st.g], z = W0.zone, team = S.officers.filter(q => able(q) && q.plan[0] && q.plan[0].k === 'sweep' && q.plan[0].g === st.g);
      if (o.track) { o.act = 'cover'; return; }
      const job = (id, k) => { o.plan.unshift({ k, id, auto: 1, quiet: st.quiet }); o.path = null; };
      if (zone(o) === z && doorAt[I(o)] < 0 && CHOKE[I(o)] && !st.off && !o.mv) { st.off = 1; if (stepClear(o, z, wants, st.quiet)) { st.off = 0; return; } }
      const up = S.suspects.filter(s => !out(s) && (handsUp(s) || s.stun > 6) && reach(z, o, s) && (preview || squadSees(S, s)));
      for (const s of up) { if (busy(s.id, 'arrest')) continue; const l = team.filter(q => !q.track).sort((a, b) => far(S, a, s) - far(S, b, s) || a.n - b.n); if (l[0] !== o) continue;
        st.alone = S.officers.filter(q => able(q) && sees(S, q, s)).length < 2 && !s.stun ? (st.alone || 0) + 1 : 99; if (st.alone > 10) { st.alone = 0; job(s.id, 'arrest'); o.act = 'arrest'; return; } face(o, s); o.act = 'cover'; return; }
      const guard = up.find(s => clearLine(S, o, s) && !S.officers.some(q => q !== o && q.n < o.n && able(q) && q.plan[0] && ['sweep', 'cover'].includes(q.plan[0].k) && clearLine(S, q, s)));
      if (guard && !o.mv && team.length > 1) { face(o, guard); o.act = 'cover'; return; }
      if (o.mv) { o.act = 'search'; return; }
      const unseen = i => !W0.seen[i], F = field(S, o, 'o');
      if (st.to === undefined || !unseen(st.to)) { const others = team.filter(q => q !== o && q.plan[0].to !== undefined && unseen(q.plan[0].to)).map(q => P(q.plan[0].to)); let b = null; delete st.to;
        for (const t of ZT[z]) { const i = I(t); if (!unseen(i) || F.D[i] >= 1e9) continue; const c = F.D[i] / 5 + (others.some(u => dist(u, t) < 3.5) ? 6 : 0) + (doorAt[i] >= 0 ? 3 : 0); if (!b || c < b[0]) b = [c, i]; } if (b) st.to = b[1]; }
      if (st.to !== undefined) { const t = P(st.to); o.look = clearLine(S, o, t) ? t : null; if (o.look) face(o, t); const arrived = walkTo(o, t, st.quiet, wants); if (o.act === 'walk') o.act = 'search'; if (arrived) { st.jam = (st.jam || 0) + 1; if (st.jam > 6) { W0.seen[st.to] = 1; st.jam = 0; } } return; }
      const mineOf = list => list.find(s => { const l = team.filter(q => !q.mv || q === o).sort((a, b) => far(S, a, s) - far(S, b, s) || a.n - b.n); return l[0] === o; });
      const seenBy = s => preview || S.known[s.id], body = mineOf(S.suspects.filter(s => s.hp <= 0 && !s.checked && reach(z, o, s) && seenBy(s) && !busy(s.id, 'check'))); if (body) { job(body.id, 'check'); return; }
      const c = mineOf(S.civs.filter(c => !civOut(c) && zone(c) === z && !c.goal && seenBy(c) && !busy(c.id, 'secure'))); if (c) { job(c.id, 'secure'); return; }
      if (!team.some(q => q.mv) && !S.officers.some(q => q.g === o.g && q.plan[0] && ['arrest', 'check', 'secure'].includes(q.plan[0].k)) && !up.length) { if (!W0.done) { W0.done = 1; say('clear', o, z + ' clear'); for (const el of ['blue', 'green']) if (S.officers.some(q => q.el === el && q.g === st.g)) S.task[el] = z + ' clear';
          const here = team.filter(q => zone(q) === z || !zone(q)); W0.posts = coverage(S, z, here, S.officers.filter(q => able(q) && !here.includes(q)), t => { const w = whoAt(t, null); return !w || here.includes(w); }); }
        o.plan[0] = { k: 'guard', ...(W0.posts[o.id] ? { post: W0.posts[o.id].i } : {}) }; }
      o.look = null; o.act = 'cover'; watch(o);
    }
    const report = (o, text) => { if (!o.g) return; for (const el of ['blue', 'green']) if (S.officers.some(q => q.el === el && q.g === o.g)) S.task[el] = text; };
    function officer(o, wants, shots) {
      o.act = 'hold'; if (o.cd) o.cd--; if (o.shout) o.shout--; if (o.mv || o.track || !o.plan[0] || !['guard', 'follow', 'sweep'].includes(o.plan[0].k)) o.home = null;
      if (o.hp <= 0) { o.act = 'down'; return; } if (o.stun) { o.stun--; o.act = 'stunned'; o.track = 0; return; }
      let engaged = false;
      if (!preview) {
        const seen = S.suspects.filter(s => !out(s) && sees(S, o, s)), live = seen.filter(s => !handsUp(s)).sort((a, b) => danger(b) - danger(a) || dist(o, a) - dist(o, b) || a.n - b.n);
        if (seen.some(s => !o['m' + s.id])) { for (const s of seen) o['m' + s.id] = 1; if (o.stop && !o.halt) { o.halt = true; say('stop', o, name(o) + ' stops: contact'); } }
        for (const s of S.suspects) if (!seen.includes(s)) o['m' + s.id] = 0;
        const t = live[0];
        if (t) {
          if (o.tgt !== t.id) { o.tgt = t.id; o.track = 0; } o.track++; face(o, t);
          const line = tilesTo(o, t).slice(0, -1), clear = !line.some(c => { const b = whoAt(c, o); return b && b !== t; }), may = o.mode === 'aggressive' ? !t.stun || t.mode === 'fight' : danger(t) && (t.aim >= 2 || t.mode === 'threat');
          if (o.mode === 'justified' && !o.shout && !t.stun && !danger(t)) { o.shout = R.shoutEvery; say('shout', o, 'Police! Drop it!'); noise(o, R.noise.shout, 'a shout'); for (const s of live) { s.challenged = 1; if (['calm', 'wary'].includes(s.mode)) contact(s, o); } }
          if (may) { engaged = true; if (clear && !o.cd && o.track >= (o.mode === 'aggressive' ? R.reactAggressive : R.react)) { o.cd = WEAPON[o.weapon].rate; shots.push([o, t]); } }
        } else { o.track = 0; o.tgt = null;
          const c = !o.shout && S.civs.find(c => !civOut(c) && !c.comply && !c.stun && sees(S, o, c)); if (c) { o.shout = R.shoutEvery + 4; say('shout', o, 'Police! Get down!'); noise(o, R.noise.shout, 'a shout'); told(c); } }
      }
      if (o.halt && !o.mv) { o.act = 'stopped'; return; }
      // The camera stays under the door while its holder waits or listens there, and comes out for anything else
      if (o.cam && (!near(o, DOORS[o.cam[0]]) || (o.plan.length && !['camera', 'wait', 'guard'].includes(o.plan[0].k) && !(o.plan[0].k === 'listen' && o.plan[0].d === o.cam[0])))) o.cam = null;
      for (let guard = 0; guard < 12; guard++) {
        const st = o.plan[0];
        if (!st) { if (o.id !== S.player && !engaged && !o.track) { const s = S.suspects.find(q => !out(q) && handsUp(q) && sees(S, o, q)); if (s) face(o, s); } if (o.cam) o.act = 'camera'; else if (engaged) o.act = 'engage'; return; }
        const next = () => { o.plan.shift(); o.path = null; o.wait = 0; }, run = (n, act) => { o.act = act; st.t = (st.t || 0) + 1; return st.t >= n; };
        if (st.k === 'move') { if (o.track && o.id !== S.player && st.careful && !CHOKE[I(o)]) { o.act = 'cover'; if (!o.mv) return; } if (walkTo(o, st.to, st.quiet, wants)) { next(); continue; } return; }
        if (o.mv) { o.act = 'walk'; return; } if (engaged) { o.act = 'engage'; return; }
        if (st.k === 'hold') { st.w = (st.w || 0) + 1; if (codeReady(st.code, st) || (st.code !== 'M' && st.w > R.holdPatience)) { S.fire = S.fire || {}; S.fire[st.code] = 1; } o.act = 'code'; return; }
        if (st.k === 'wait') { if (run(st.n, 'wait')) next(); return; }
        if (st.k === 'face') { o.look = st.to; face(o, st.to); if (run(2, 'face')) { if (o.id === S.player || o.plan.length > 1) next(); else { o.act = 'cover'; if (stepClear(o, zone(o), wants)) return; } } return; }
        if (st.k === 'ahead') { o.look = null; next(); continue; }
        if (st.k === 'mark') { S.marks++; say('mark', o, 'Go, go, go!'); next(); continue; }
        if (st.k === 'until') {
          const ok = st.bang ? S.bangs[st.bang] : S.doors[st.d].open;
          if (!ok && !S.flying.length && !S.officers.some(q => q.hp > 0 && q.plan.some(x => st.bang ? x.k === 'flash' && x.g === st.bang : ['open', 'kick', 'charge', 'blow'].includes(x.k) && x.d === st.d)) && (st.gone = (st.gone || 0) + 1) > 8) { next(); continue; }
          if (ok) { if (run(st.n, 'wait')) { next(); continue; } } else o.act = 'code'; return;
        }
        if (st.k === 'guard') { o.look = null; o.act = 'cover'; if (o.track) return;
          if (st.post !== undefined) { st.t = (st.t || 0) + 1; if (st.t > 80 || walkTo(o, P(st.post), true, wants)) delete st.post; else return; }
          if (stepClear(o, zone(o), wants) || watch(o)) return;
          const up = S.suspects.find(q => !out(q) && handsUp(q) && sees(S, o, q)); if (up) { face(o, up); return; }
          const ds = (ZD[zone(o)] || []).filter(d => DOORS[d].f === o.f && !S.doors[d].wedged && clearLine(S, o, DOORS[d])); if (ds.length) face(o, DOORS[ds[o.n % ds.length]]); return; }
        if (st.k === 'follow') {
          const L = S.officers.find(q => q.id === S.player); if (!L || L === o || L.hp <= 0) { o.act = 'cover'; return; }
          const rank = S.officers.filter(q => q.id !== S.player && q.hp > 0 && q.plan[0] && q.plan[0].k === 'follow').indexOf(o) + 1, to = L.mv && !L.mv.done ? at(L.mv) : at(L), p = path(S, o, to);
          if (p && p.length > 1 + rank / 2) { walkTo(o, to, !!(o.low || (L.mv && L.plan[0] && L.plan[0].quiet)), wants); o.wait = Math.min(o.wait, 7); if (!['walk', 'quiet', 'pass', 'open', 'pick', 'disarm'].includes(o.act)) o.act = 'follow'; }
          else { o.act = 'follow'; if (!L.mv && CHOKE[I(o)] === 2) stepClear(o, zone(L) || zone(o), wants); else if (!o.track && !L.mv && zone(o) === zone(L) && watch(o)); else if (!o.track && p) { const back = [[-1, 0], [0, 1], [0, -1], [1, 1]][rank % 4], c = L.fx, s = L.fy; if (rank === 1) face(o, { x: o.x + c, y: o.y + s }); else face(o, { x: o.x + c * back[0] - s * back[1], y: o.y + s * back[0] + c * back[1] }); } } return;
        }
        if (st.k === 'cover') { const s = S.suspects.find(q => q.id === st.id); if (!s || out(s) || !busy(s.id, 'arrest')) { next(); continue; } if (clearLine(S, o, s)) { face(o, s); o.act = 'cover'; } else walkTo(o, S.known[s.id] ? at(S.known[s.id]) : at(s), st.quiet, wants); return; }
        if (st.k === 'sweep') { sweep(o, st, wants); return; }
        if (st.k === 'flash') { if (!o.flash) { next(); continue; } const far = dist(o, st.to) > R.throwMax;
          // Wait three seconds for a line, in case a colleague opens a door, then keep the flashbang and get on with the rest
          if (far || !clearLine(S, o, st.to)) { o.act = 'nosight'; if ((st.t2 = (st.t2 || 0) + 1) > 30) { say('cant', o, (far ? 'Too far to throw' : 'No clear line for') + ' the flashbang, keeping it'); next(); } return; } face(o, st.to); if (run(R.throwT, 'flash')) { o.flash--; S.flying.push({ ...at(st.to), of: o.f, ox: o.x, oy: o.y, t: 0, g: st.g }); next(); } return; }
        if (['arrest', 'check', 'secure'].includes(st.k)) {
          const s = (st.k === 'secure' ? S.civs : S.suspects).find(q => q.id === st.id), k = S.known[st.id];
          if (!s || (st.k === 'arrest' ? out(s) : st.k === 'check' ? s.hp > 0 || s.checked : civOut(s))) { if (s && st.k === 'arrest' && s.hp <= 0 && !s.checked) { st.k = 'check'; st.t = 0; continue; } next(); continue; }
          if (st.auto && st.k === 'arrest' && !handsUp(s) && !s.stun && (st.no = (st.no || 0) + 1) > 6) { next(); continue; }
          const goal = preview || squadSees(S, s) || !k ? s : k;                            // walk to where they were last seen, not where they are
          if (!near(o, goal) || !clearLine(S, o, goal) || goal !== s) {
            if (goal !== s && near(o, goal)) { say('lost', o, name(s) + ' is no longer there'); next(); continue; }
            const F = field(S, o, 'o'); let b = null; for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) { const p = { f: goal.f, x: goal.x + dx, y: goal.y + dy }; if ((!dx && !dy) || M.solid(p.f, p.x, p.y) || los(p, goal) !== 0 && !clearLine(S, p, goal) || whoAt(p, o)) continue; const d = F.D[I(p)] + (CHOKE[I(p)] ? 4 : 0); if (d < 1e9 && (!b || d < b[0])) b = [d, p]; }
            if (!b) { o.act = 'queue'; if (++st.no2 > 40) next(); st.no2 = st.no2 || 1; return; } walkTo(o, b[1], st.quiet, wants); return; }
          face(o, s);
          if (st.k === 'arrest' && !handsUp(s) && !s.stun && !preview) { o.act = 'wait'; return; }
          if (st.k === 'secure' && s.goal) { o.act = 'wait'; return; }
          if (run(R[st.k], st.k)) {
            if (st.k === 'arrest') { s.mode = 'cuffed'; s.stun = 0; s.mv = null; if (!preview) { S.stats.arrests++; say('cuff', s, name(s) + ' is under arrest'); shaken(s); } }
            else if (st.k === 'check') { s.checked = 1; if (!preview) say('cuff', s, name(s) + ' is checked and secured'); }
            else { s.mode = 'secured'; s.stun = 0; s.goal = null; if (!preview) { say('safe', s, name(s) + ' is secured'); const q = S.suspects.filter(q => !out(q)).sort((a, b) => far(S, s, a, 'n') - far(S, s, b, 'n'))[0]; if (q && roll(S, s.id, 'info') < 80) { S.heard.push({ ...at(q), told: 1 }); say('info', s, '"I think one of them is in ' + place(q) + '"'); } } }
            next(); } return;
        }
        // Door work
        const D = S.doors[st.d]; if (!D || D.arch || !near(o, D) || (D.open && !['listen', 'wedge', 'knock'].includes(st.k))) { next(); continue; }
        face(o, D);
        if (st.k === 'knock') { if (run(R.knock, 'knock')) { say('knock', o, 'Knock, knock'); draw(o); next(); } return; }
        if (st.k === 'wedge') { if (whoAt(D, null) || !o.wedge) { if (!o.wedge) { next(); continue; } o.act = 'wait'; return; } if (run(R.wedge, 'wedge')) { o.wedge--; D.open = false; D.wedged = true; say('door', D, 'Door wedged shut', true, o); report(o, 'Door wedged, holding'); next(); } return; }
        if (st.k === 'camera') { if (!o.camera) { next(); continue; } if (run(R.camera, 'camera')) { o.cam = [st.d, 1 - sideOf(S, o, st.d)]; report(o, 'Watching under the door'); D.knowLock = D.knowTrap = true; say('scout', D, D.trapped ? 'Camera in: the door is trapped' : D.locked ? 'Camera in: the door is locked' : 'Camera in: door is unlocked, no trap', true, o);
            for (const s of preview ? [] : S.suspects) if (s.mode === 'calm' && s.f === D.f && dist(s, D) < 5 && sees(S, s, SIDES[st.d][o.cam[1]]) && roll(S, s.id, 'cam') < 25) { s.mode = 'wary'; s.from = at(o); s.think = 6; say('alert', s, name(s) + ' notices the camera'); } next(); } return; }
        if (st.k === 'listen') { if (run(R.listen, 'listen')) { if (!preview) { const z = zone(SIDES[st.d][1 - sideOf(S, o, st.d)]), F = field(S, o, 'n'); let any = 0;
              for (const s of [...S.suspects, ...S.civs]) if (!out(s) && s.mode !== 'secured' && (zone(s) === z || F.D[I(s)] / 5 < 9) && zone(s) !== zone(o)) { any++; const j = roll(S, s.id, 'ear'), l = ZT[zone(s)] ? ZT[zone(s)].filter(t => dist(t, s) < 1.6) : [at(s)]; S.heard.push({ ...l[j * l.length / 100 | 0], calm: s.mode === 'calm' });
                if (s.ambush === st.d) { const f = frame(st.d, 1 - sideOf(S, o, st.d)); say('scout', SIDES[st.d][1 - sideOf(S, o, st.d)], (s.lured ? 'That shout came from' : 'Slow breathing') + ' right beside the door', true, o); } }
              report(o, S.officers.some(q => q.g === o.g && q.cam) ? 'Listened, camera still in' : 'Listened, holding'); say('scout', o, any ? 'Hears ' + any + (any > 1 ? ' people' : ' person') : 'Hears nothing'); } next(); } return; }
        if (st.k === 'open') { if (openWork(o, st, D)) next(); return; }
        if (st.k === 'kick') { if (run(R.kick, 'kick')) { noise(D, R.noise.kick, 'a kick at the door'); if (D.locked && !preview && roll(S, o.id, 'kick') >= R.kickLocked) { D.knowLock = true; st.t = 0; say('door', D, 'The lock holds. Kicking again', true, o); } else { openDoor(D, o, 'kick'); next(); } } return; }
        if (st.k === 'charge') { if (!o.charge) { next(); continue; } if (run(R.charge, 'charge')) { o.charge--; D.charge = true; say('door', D, 'Charge set', true, o); next(); } return; }
        if (st.k === 'blow') { if (!D.charge) { next(); continue; } if (run(R.blow, 'blow')) { const s = sideOf(S, o, st.d); openDoor(D, o, 'charge'); noise(D, R.noise.blast, 'an explosion'); flashAt(SIDES[st.d][1 - s], 3.2, 26, 0, 'Breach');
              if (!preview) for (const e of people()) if (e.hp > 0) { if (SIDES[st.d].some(p => same(e, p))) { hurt(e, 1, o); e.stun = Math.max(e.stun, 22); } } next(); } return; }
        next();
      }
    }

    // ---- Suspects: an intention chosen as the turn starts, and reactions during it
    function contact(s, o) { if (['contact', 'fight', 'threat'].includes(s.mode) || handsUp(s)) return; const ready = s.mode === 'wary'; s.mode = 'contact'; s.goal = null; s.timer = (s.drawn >= S.turn ? 12 : s.ambush !== undefined && s.ambush !== null ? 2 : ready ? 4 : 8) + roll(S, s.id, 'react') % 6; s.ambush = null; if (o) { face(s, o); s.from = at(o); } }
    const mates = s => S.suspects.filter(q => q !== s && (out(q) || q.mode === 'up') && q.f === s.f && dist(q, s) < 12).length;
    function decide(s, seen) {
      const pressure = Math.min(4, seen.length) * 8 + (s.drawn >= S.turn ? 15 : 0) + (s.challenged ? 10 : 0) + (s.flashed ? 28 : 0) + (s.hp < s.max ? 15 : 0) + mates(s) * 12, chance = Math.max(4, Math.min(90, R.nerve + pressure - s.morale)), r = roll(S, s.id, 'nerve');
      const c = !s.flashed && S.civs.find(c => !civOut(c) && c.f === s.f && dist(c, s) < 3.3 && clearLine(S, s, c)); s.flashed = 0; s.challenged = 0;
      if (r < chance) { if (s.morale > 45 && roll(S, s.id, 'fake') < 25) { s.mode = 'fake'; s.timer = 15 + roll(S, s.id, 'fakewait') % 20; } else s.mode = 'up'; s.mv = s.mv && s.mv.done ? s.mv : null; s.aim = 0; s.goal = null; say('up', s, name(s) + ' raises their hands', squadSees(S, s)); }
      else if (c && roll(S, s.id, 'threat') < (s.leader ? 70 : 35)) { s.mode = 'threat'; s.held = c.id; s.timer = 40 + roll(S, s.id, 'threatwait') % 30; say('threat', s, name(s) + ' turns the gun on a hostage', squadSees(S, s)); }
      else if (r < chance + (100 - chance) * 0.3) { s.timer = 9 + roll(S, s.id, 'dither') % 7; say('dither', s, name(s) + ' hesitates, gun in hand', squadSees(S, s)); }
      else { s.mode = 'fight'; s.aim = 0; say('aim', s, name(s) + ' takes aim', squadSees(S, s)); }
    }
    const inHouse = z => z && z !== 'Outside';
    function intend(s) {
      const r = roll(S, s.id, 'plan'), z = zone(s) || s.home, here = ZT[z].filter(t => !CHOKE[I(t)]);
      if (s.drawn >= S.turn && s.goal) return;
      if (typeof s.ambush === 'number' && !s.goal) {
        if (!s.lured && S.quiet < 3 && roll(S, s.id, 'lure') < 30) { s.lured = 1; const p = here.slice().sort((a, b) => dist(b, s) - dist(a, s))[0]; S.heard.push({ ...p, lure: 1 }); say('lure', p, pick(S, s.id, 'line', ['"Help! I\'m hurt!"', '"OK, I give up! Come in!"', '"Please, don\'t leave us!"', 'Something crashes'])); say('alert', s, name(s) + ' is baiting you from a corner of ' + place(s), false); }
        else if (roll(S, s.id, 'tire') < 12) s.ambush = null; return; }
      if (s.mode === 'calm') {
        if (S.turn > 6 && r >= 94) { s.mode = 'wary'; say('alert', s, name(s) + ' grows restless', squadSees(S, s)); return; }
        if (r < 45 || (s.leader && r < 75)) { const d = pick(S, s.id, 'look', [[0, 1], [1, 0], [-1, 0], [0, -1], [-1, 1], [1, 1]]); s.fx = d[0]; s.fy = d[1]; }
        else if (r < 78 || s.leader || S.turn < 3) s.goal = pick(S, s.id, 'go', here);
        else { const d = pick(S, s.id, 'door', ZD[z]), q = zone(SIDES[d].find(p => zone(p) !== z)); if (inHouse(q)) s.goal = pick(S, s.id, 'room', ZT[q].filter(t => !CHOKE[I(t)])); }
        return; }
      // Wary: wait beside the door the noise came from, take cover facing it, or go looking
      const src = s.from || SIDES[ZD[z][0]][0], F = field(S, src, 'n'), into = ZD[z].map(d => [Math.min(...SIDES[d].map(p => F.D[I(p)])), d]).sort((a, b) => a[0] - b[0]).map(q => q[1]), d = into[0], i = SIDES[d].findIndex(p => zone(p) === z), inside = SIDES[d][i], by = l => l.slice().sort((a, b) => dist(s, a) - dist(s, b)).slice(0, 4);
      s.watch = at(DOORS[d]);
      const corner = here.filter(t => t.f === inside.f && dist(t, inside) < 3.4 && los(SIDES[d][1 - i], t) < 0 && los(inside, t) >= 0), sees = here.filter(t => t.f === inside.f && lineIf(t, DOORS[d], [d])), cover = sees.filter(t => tilesTo(DOORS[d], t).slice(0, -1).some(c => near(c, t) && 'sc'.includes(M.cell(c.f, c.x, c.y))));
      if (r < 45 && corner.length) { s.goal = pick(S, s.id, 'corner', by(corner)); s.ambush = d; say('move', s, name(s) + ' slips into a corner beside the door in ' + place(s), squadSees(S, s)); }
      else if (r < 72 && (cover.length || sees.length)) s.goal = pick(S, s.id, 'cover', by(cover.length ? cover : sees));
      else if (r < 90 && !s.leader && s.from && s.morale > 50) { const G = field(S, s, 's'), l = TILES.filter(t => inHouse(zone(t)) && !CHOKE[I(t)] && dist(t, s.from) < 5 && G.D[I(t)] < 160); if (l.length) { s.goal = pick(S, s.id, 'hunt', l); say('move', s, name(s) + ' goes looking for the noise', squadSees(S, s)); } }
      else s.goal = null;
    }
    // Suspects and civilians walk the same way; a wedged door has to be forced
    function stroll(e, wants) {
      if (e.mv) return false; if (same(e, e.goal)) { e.goal = null; return true; }
      const p = path(S, e, e.goal, 's'), n = p && p[0]; if (!n) { e.goal = null; return true; }
      const d = doorAt[I(n)], D = S.doors[d];
      if (d >= 0 && !D.open) { face(e, D); e.work = (e.work || 0) + 1;
        if (D.wedged) { if (civ(e)) { e.goal = null; return true; } if (e.work === 5) { say('force', D, 'Someone is forcing the wedged door'); noise(D, R.noise.force, 'a door being forced'); } if (e.work > R.force) { e.work = 0; openDoor(D, e, 'force'); } return false; }
        if (e.work > 7) { e.work = 0; openDoor(D, e, 'open'); } return false; }
      const w = whoAt(n, e); if (w && !off(w)) { e.wait = (e.wait || 0) + 1; if (e.wait > 4) { e.wait = 0; for (let i = 1; i < Math.min(4, p.length); i++) { const dq = doorAt[I(p[i])]; if (dq >= 0 && !S.doors[dq].open) break; if (!whoAt(p[i], e)) { wants.push({ e, to: p[i], via: p.slice(0, i) }); return false; } } e.goal = null; } return false; }
      if (w && off(w) && civ(e)) { e.goal = null; return true; }
      wants.push({ e, to: n }); return false;
    }
    // Told to get out of a doorway: step to the nearest clear tile
    function aside(e, wants) { if (!CHOKE[I(e)] || e.mv || !S.officers.some(o => able(o) && sees(S, o, e))) return false; let b = null; const F = field(S, e, 's');
      for (const t of TILES) { const d = F.D[I(t)]; if (CHOKE[I(t)] || d > 24 || whoAt(t, e) || (b && d >= b[0])) continue; const p = path(S, e, t, 's'); if (p.some(q => { const k = doorAt[I(q)], w = whoAt(q, e); return (k >= 0 && !S.doors[k].open) || (w && sus(w) && !handsUp(w)); })) continue; b = [d, p]; }
      if (!b) return false; wants.push({ e, to: b[1].at(-1), via: b[1].length > 1 ? b[1].slice(0, -1) : null }); return true; }
    function told(c) { c.calls++; const r = roll(S, c.id, 'told'); if (r < 45 + c.calls * 15 - c.nerve / 5) { c.comply = 1; c.goal = null; say('comply', c, name(c) + ' gets down'); } else if (r > 88) bolt(c); else if (c.calls === 1) say('refuse', c, name(c) + ' is too scared to move'); }
    function civilian(c, wants) {
      if (civOut(c)) return; if (c.stun) { c.stun--; return; }
      if (c.goal) { if (stroll(c, wants)) say('panic', c, name(c) + ' stops running', squadSees(S, c)); return; }
      if (c.comply) { if (aside(c, wants)) return; c.unseen = squadSees(S, c) ? 0 : c.unseen + 1; if (c.unseen > 70) { c.unseen = 0; if (roll(S, c.id, 'wander') < 15) bolt(c); } }
    }
    function suspect(s, wants, shots) {
      if (out(s)) return; if (s.cd) s.cd--; if (s.stun) { s.stun--; if (!s.stun && !handsUp(s)) { s.mode = 'contact'; s.timer = 3 + roll(S, s.id, 'recover') % 5; } return; }
      const seen = S.officers.filter(o => o.hp > 0 && sees(S, s, o)).sort((a, b) => dist(s, a) - dist(s, b) || a.n - b.n);
      if (handsUp(s) && aside(s, wants)) return;
      if (s.mode === 'up') { const w = S.officers.some(o => able(o) && sees(S, o, s)); s.unseen = w ? 0 : s.unseen + 1; if (s.unseen > 35) { s.unseen = 0; if (roll(S, s.id, 'relapse') < 30) { s.mode = 'wary'; s.think = 1; s.morale += 8; say('alert', s, name(s) + ' was left unwatched and picks the gun back up', false); } } return; }
      if (s.mode === 'fake') { const eyes = S.officers.filter(o => able(o) && sees(S, o, s)).length; if (eyes >= 2) { s.pinned = (s.pinned || 0) + 1; if (s.pinned > 20) { s.mode = 'up'; say('up', s, name(s) + ' drops the hidden gun: two officers had them covered'); } } else if (--s.timer <= 0 && seen.length) { s.mode = 'fight'; s.aim = 1; say('aim', s, name(s) + ' was faking and draws!'); } return; }
      if (s.mode === 'calm' || s.mode === 'wary') {
        if (seen.length) { say('spot', s, name(s) + ' spots ' + name(seen[0]), squadSees(S, s)); contact(s, seen[0]); }
        else { if (s.think && !--s.think) intend(s); const eye = typeof s.ambush === 'number' ? SIDES[s.ambush].find(p => zone(p) === zone(s)) : s.watch;
          if (s.goal) { if (stroll(s, wants) && s.mode === 'wary' && eye) face(s, eye); } else if (s.mode === 'wary' && !s.mv && eye) face(s, eye); return; } }
      if (s.mode === 'contact') { if (seen.length) face(s, seen[0]); if (--s.timer <= 0) { if (seen.length || s.flashed || s.challenged) decide(s, seen); else { s.mode = 'wary'; s.think = 4; } } return; }
      if (s.mode === 'threat') { const c = S.civs.find(q => q.id === s.held); if (!c || civOut(c) || !clearLine(S, s, c)) { s.mode = 'contact'; s.timer = 3; s.held = null; return; } face(s, c); if (!S.officers.some(o => o.hp > 0 && sees(S, o, s))) { s.away = (s.away || 0) + 1; if (s.away > 60) { s.away = 0; s.mode = 'wary'; s.think = 3; s.held = null; } return; }
        if (--s.timer <= 0) { s.held = null; if (roll(S, s.id, 'yield') < 55 + mates(s) * 10 - (s.morale - 50) / 2) { s.mode = 'up'; say('up', s, name(s) + ' lets the hostage go and surrenders'); } else { shots.push([s, c]); s.mode = 'fight'; s.aim = 0; s.cd = 6; } } return; }
      if (s.mode === 'fight') { if (!seen.length) { s.aim = Math.max(0, s.aim - 1); s.lost = (s.lost || 0) + 1; if (s.lost > 15) { s.lost = 0; s.mode = 'wary'; s.think = 4; } return; } s.lost = 0; face(s, seen[0]); s.aim++; if (s.aim >= R.suspectAim && !s.cd) { s.cd = WEAPON[s.weapon].rate; shots.push([s, seen[0]]); } }
    }

    // The squad hears people it cannot see moving nearby. Only a rough position, and not in the written log.
    function steps(e) {
      if (preview || T - (e.step || -99) < 9 && e.stepT === S.turn || squadSees(S, e)) return; const F = field(S, e, 'n'); if (!S.officers.some(o => able(o) && F.D[I(o)] / 5 < 7)) return;
      e.step = T; e.stepT = S.turn; const near2 = (ZT[zone(e)] || []).filter(t => dist(t, e) < 1.6), p = near2[roll(S, e.id, 'steps') * near2.length / 100 | 0] || at(e); ev.push({ t: T, turn: S.turn, type: 'steps', ...at(p), seen: true });
    }

    // ---- Movement: everyone at once
    function move(wants) {
      const halted = new Set();
      for (const a of wants) for (const b of wants) if (off(a.e) && sus(b.e) && !handsUp(b.e) && (same(a.to, b.to) || (holds(b.e, a.to) && holds(a.e, b.to)))) { halted.add(a.e.id); halted.add(b.e.id); if (a.e.met !== S.turn) { a.e.met = S.turn; say('meet', a.to, name(a.e) + ' and ' + name(b.e) + ' come face to face'); } face(a.e, b.e); contact(b.e, a.e); }
      for (const w of wants) { const e = w.e; if (halted.has(e.id) || e.mv || e.hp <= 0) continue;
        const occ = whoAt(w.to, e); let swap = occ && occ.id[0] === e.id[0] && wants.find(v => v.e === occ && same(v.to, e) && !occ.mv);
        if (occ && !swap && (w.push || e.id === S.player) && off(occ) && able(occ) && !occ.mv && !occ.path?.length) { swap = { e: occ, to: at(e) }; occ.path = null; }
        if (occ && !swap) { if (sus(e) && off(occ) && !handsUp(e)) contact(e, occ); continue; }
        for (const v of swap ? [w, swap] : [w]) { const m = v.e, diag = v.to.x !== m.x && v.to.y !== m.y, slow = ARMOUR[m.armour].slow ? R.heavy : 0;
          m.mv = { ...at(v.to), of: m.f, ox: m.x, oy: m.y, t: 0, n: (v.quiet ? (diag ? R.quietDiag : R.quiet) : (diag ? R.walkDiag : R.walk)) + slow }; if (v.via && v.via.length) { m.mv.via = v.via; m.mv.n = (v.via.length + 1) * ((v.quiet ? R.quiet : R.walk) + slow) + 2; }
          if (m.look && !m.track) { const dx = m.look.x - v.to.x, dy = m.look.y - v.to.y; if (dx || dy) { m.fx = dx; m.fy = dy; } } else if (!m.track) { m.fx = v.to.x - m.x; m.fy = v.to.y - m.y; }
          if (m.path) m.path.splice(0, v.via ? v.via.length + 1 : 1); m.wait = 0; if (off(m) && !v.quiet) noise(m, R.noise.walk, 'footsteps'); if (!off(m)) steps(m); } }
    }
    function advance(e) { const m = e.mv; if (!m) return; if (e.hp <= 0) { e.mv = null; return; } if (e.stun && !m.done) { e.mv = null; return; } m.t++; if (!m.done && m.t * 2 >= m.n) { m.done = true; e.f = m.f; e.x = m.x; e.y = m.y; } if (m.t >= m.n) e.mv = null; }
    const spot = e => { const m = e.mv; if (!m) return { f: e.f, x: e.x, y: e.y }; const pts = [{ x: m.ox, y: m.oy }, ...(m.via || []), m], k = m.t / m.n * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)), a = pts[i], b = pts[i + 1]; return { f: e.f, x: a.x + (b.x - a.x) * (k - i), y: a.y + (b.y - a.y) * (k - i) }; };
    function snap() {
      const eyes = visible(S);
      for (const g in S.sweeps) { const w = S.sweeps[g]; if (!w.done) for (const t of ZT[w.zone]) if (eyes[I(t)]) w.seen[I(t)] = 1; }
      for (const d of S.doors) if (d.seen !== d.open && (eyes[I(d)] || S.officers.some(o => o.hp > 0 && near(o, d)))) d.seen = d.open;
      const show = (e, l) => { const vis = !!eyes[I(e)]; if (!preview) { if (vis) S.known[e.id] = { ...at(e), turn: S.turn, look: l }; else { const k = S.known[e.id]; if (k && !k.gone && eyes[I(k)] && !['down', 'cuffed', 'secured'].includes(k.look)) k.gone = 1; } } const k = S.known[e.id]; return { id: e.id, n: e.n, ...spot(e), fx: e.fx, fy: e.fy, look: l, vis, last: k && !k.gone ? { ...k } : null }; };
      frames.push({ ev, vis: eyes, doors: S.doors.map(d => d.seen ? 1 : d.charge ? 2 : d.wedged ? 3 : 0), fly: S.flying.map(f => ({ ...f })), heard: S.heard.slice(),
        officers: S.officers.map(o => ({ id: o.id, ...spot(o), fx: o.fx, fy: o.fy, hp: o.hp, max: o.max, act: o.act, stun: o.stun, track: o.track })), suspects: S.suspects.map(s => show(s, look(s))), civs: S.civs.map(c => show(c, look(c))) });
      ev = [];
    }

    if (!preview) { for (const c of S.civs) c.jump = 0; for (const s of S.suspects) if (!out(s) && !s.stun && (s.mode === 'calm' || s.mode === 'wary')) intend(s); }
    snap();
    for (T = 1; T <= R.turnTicks; T++) {
      const wants = [], shots = [], hits = []; S.fire = null;
      for (const o of S.officers) officer(o, wants, shots);
      if (S.fire) for (const o of S.officers) if (o.plan[0] && o.plan[0].k === 'hold' && S.fire[o.plan[0].code]) o.plan.shift();
      if (!preview) { for (const s of S.suspects) suspect(s, wants, shots); for (const c of S.civs) civilian(c, wants); }
      move(wants); people().forEach(advance);
      for (const [a, b] of shots) shoot(a, b, hits); for (const [b, n, a] of hits) hurt(b, n, a);      // all shots in a tick are fired before any land
      for (const f of S.flying) if (++f.t >= R.fuse) flashAt(f, R.flashRadius, R.flashSuspect, R.flashOfficer, 'Flashbang', f.g);
      S.flying = S.flying.filter(f => f.t < R.fuse); snap();
      if (!preview && (S.suspects.every(secured) || S.officers.every(o => o.hp <= 0))) break;
    }
    delete S.fire;
    if (!preview) {
      // The result is checked when the turn ends, and failure wins
      if (S.officers.every(o => o.hp <= 0)) { S.over = 'lost'; S.why = 'All officers are down'; } else if (S.civs.every(c => c.hp <= 0)) { S.over = 'lost'; S.why = 'All hostages are dead'; } else if (S.suspects.every(secured)) S.over = 'won';
      const me = S.officers.find(o => o.id === S.player);
      if (!S.over && me.hp <= 0) { const nx = S.officers.filter(o => o.hp > 0).sort((a, b) => dist(a, me) - dist(b, me) || a.n - b.n)[0]; S.player = nx.id; nx.el = 'lead'; nx.plan = []; nx.look = null; say('takeover', nx, 'You are down. You now lead as officer ' + nx.n); }
      S.quiet = log.some(e => e.seen && ['shot', 'up', 'aim', 'cuff', 'spot', 'alert', 'threat', 'dither'].includes(e.type)) ? 0 : S.quiet + 1;
      if (!S.over && S.quiet && S.quiet % 6 === 0) { const s = S.suspects.find(s => !secured(s)); if (s) { S.radio = s.f; say('radio', me, 'Radio: someone is still at large ' + (s.f ? 'upstairs' : 'on the ground floor')); } }
      for (const g in S.sweeps) if (!S.officers.some(o => o.plan.some(s => s.k === 'sweep' && s.g === g))) delete S.sweeps[g];
      S.turn++;
    }
    return { state: S, frames, log };
  }
  const look = s => s.id[0] === 'c' ? (s.hp <= 0 ? 'down' : s.mode === 'secured' ? 'secured' : s.goal ? 'panic' : s.comply ? 'comply' : 'scared')
    : s.hp <= 0 ? (s.checked ? 'checked' : 'down') : s.mode === 'cuffed' ? 'cuffed' : s.stun ? 'stunned' : s.mode === 'threat' ? 'threat' : s.mode === 'fight' ? 'aim' : s.mode === 'up' ? 'up' : s.mode === 'fake' ? 'fake' : 'armed';

  // What the squad's plan does if nothing goes wrong, built only from what the player knows
  function previewTurn(state, orders) {
    const S = JSON.parse(JSON.stringify(state)), K = id => { const k = S.known[id]; return k && !k.gone ? k : null; }, base = (s, k) => ({ id: s.id, n: s.n, f: k.f, x: k.x, y: k.y, fx: 0, fy: 1, armour: 'none', weapon: 'pistol', stun: 0, morale: 50 });
    S.suspects = S.suspects.filter(s => K(s.id)).map(s => { const k = K(s.id); return { ...base(s, k), hp: ['down', 'checked'].includes(k.look) ? 0 : 2, checked: k.look === 'checked' ? 1 : 0, mode: k.look === 'cuffed' ? 'cuffed' : ['up', 'fake', 'stunned'].includes(k.look) ? 'up' : 'calm' }; });
    S.civs = S.civs.filter(c => K(c.id)).map(c => { const k = K(c.id); return { ...base(c, k), hp: k.look === 'down' ? 0 : 2, mode: k.look === 'secured' ? 'secured' : 'scared', comply: 1, calls: 0, nerve: 0 }; });
    for (const d of S.doors) { d.open = d.seen; if (!d.knowTrap) d.trapped = false; if (!d.knowLock) d.locked = false; }
    return resolveTurn(S, orders, true);
  }
  function score(S) {
    const st = S.stats, dead = S.civs.filter(c => c.hp <= 0).length, down = S.officers.filter(o => o.hp <= 0).length, hurt = S.officers.filter(o => o.hp > 0 && o.hp < o.max).length;
    const rows = [['Suspects arrested', st.arrests, 0], ['Suspects shot, justified', st.killsOk, -6], ['Suspects shot, not justified', st.killsBad, -25], ['Unjustified shots', st.bad, -4], ['Hostages secured', S.civs.filter(c => c.mode === 'secured' && c.hp > 0).length, 0], ['Hostages killed', dead, -25], ['Officers wounded', hurt, -4], ['Officers down', down, -12]];
    const total = S.over === 'lost' ? 0 : Math.max(0, rows.reduce((a, r) => a + r[1] * r[2], 100));
    return { rows, total, grade: S.over === 'lost' ? 'F' : total >= 95 ? 'A' : total >= 80 ? 'B' : total >= 60 ? 'C' : 'D' };
  }
  return { RULES, ARMOUR, WEAPON, KITS, DEFAULT_KITS, COMMANDS, ENTRY, M, DOORS, SIDES, TILES, I, P, zone, ZT, ZD, CHOKE, newMission, resolveTurn, previewTurn, cannot, squadSees, sees, clearLine, los, path, far, dist, near, same, look, secured, out, civOut, score, sideOf, posts, beats };
})(typeof House !== 'undefined' ? House : require('../maps/house/house.js'));
if (typeof module !== 'undefined') module.exports = Engine;

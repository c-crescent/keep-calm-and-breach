const E = require('./engine.js'), assert = require('assert');
const D = E.DOOR, P = (x, y) => ({ x, y });
const ord = (S, plans, mode = 'justified', stop = false) => Object.fromEntries(S.officers.map(o => [o.id, { plan: plans ? plans[o.n] || [] : o.plan, mode, stop }]));
const breach = () => ({
  1: [{ k: 'move', to: P(4, 8) }, { k: 'hold', code: 'A' }, { k: 'open' }],
  2: [{ k: 'move', to: P(4, 9) }, { k: 'hold', code: 'A' }, { k: 'wait', n: 25 }, { k: 'move', to: P(4, 6) }],
  3: [{ k: 'move', to: P(3, 9) }, { k: 'hold', code: 'A' }, { k: 'wait', n: 30 }, { k: 'move', to: P(4, 5) }],
  4: [{ k: 'move', to: P(6, 8) }, { k: 'hold', code: 'A' }, { k: 'flash', to: P(3, 5) }],
  5: [{ k: 'move', to: P(6, 9) }, { k: 'hold', code: 'A' }, { k: 'wait', n: 28 }, { k: 'move', to: P(6, 6) }] });
const spread = S => { Object.assign(S.officers[3], { x: 8, y: 9, fx: -1 }); Object.assign(S.officers[4], { x: 9, y: 9, fx: -1 }); return S; };
const clean = S => { S.door.locked = S.door.trapped = false; return S; };
// node engine.test.js        everything
// node engine.test.js 0..3   one quarter of the tests, to run side by side;  balance or commands = one report
const part = process.argv[2]; let n = 0, seq = 0;
const test = (name, f) => { if (part && seq++ % 4 != part) return; f(); n++; console.log('ok', name); };

test('same orders give the same result, also through a JSON save', () => { for (let s = 0; s < 60; s++) {
  const S = E.newMission(s), a = E.resolveTurn(S, ord(S, breach())), b = E.resolveTurn(JSON.parse(JSON.stringify(S)), ord(S, breach()));
  assert.deepStrictEqual(JSON.stringify(a), JSON.stringify(b)); } });
test('resolveTurn does not change its input', () => { const S = E.newMission(3), j = JSON.stringify(S); E.resolveTurn(S, ord(S, breach())); assert.equal(JSON.stringify(S), j); });
test('sight is symmetric', () => { const S = E.newMission(1); for (const open of [true, false]) { S.door.open = open; for (let i = 0; i < 168; i++) for (let j = 0; j < 168; j++) { const a = P(i % 14, i / 14 | 0), b = P(j % 14, j / 14 | 0); if (E.wall(a.x, a.y) || E.wall(b.x, b.y)) continue; if (a.x === 5 && a.y === 7 || b.x === 5 && b.y === 7) continue; assert.equal(!!E.sight(S, a, b), !!E.sight(S, b, a), JSON.stringify([a, b])); } } });
test('closed door hides the room', () => { const S = E.newMission(1); assert(!S.suspects.some(s => E.squadSees(S, s))); });
test('preview does not depend on hidden suspects, lock or trap', () => { for (let s = 0; s < 40; s++) { const A = E.newMission(s), B = E.newMission(s); B.suspects.forEach(q => { q.x = 1; q.y = 1; }); B.door.locked = !A.door.locked; B.door.trapped = !A.door.trapped; assert.equal(JSON.stringify(E.previewTurn(A, ord(A, breach())).frames), JSON.stringify(E.previewTurn(B, ord(B, breach())).frames)); } });
test('go-code releases everyone on the same tick', () => { const S = spread(clean(E.newMission(2))), f = E.previewTurn(S, ord(S, breach())).frames; const last = f[0].officers.map((_, i) => f.reduce((m, r, t) => r.officers[i].act === 'code' ? t : m, 0)); assert(new Set(last).size === 1, last.join()); });
test('one person per tile, never in walls, over many random games', () => {
  let ends = { won: 0, lost: 0 }, long = 0;
  for (let s = 0; s < 200; s++) { let S = E.newMission(s);
    for (let t = 0; t < 14 && !S.over; t++) {
      const plans = t === 0 ? breach() : Object.fromEntries(S.officers.map(o => { const u = S.suspects.find(q => E.squadSees(S, q) && ['up', 'fake', 'stunned'].includes(E.look(q))); return [o.n, u && o.n < 3 ? [{ k: 'arrest', id: u.id }] : [{ k: 'move', to: [P(4, 5), P(6, 4), P(8, 4), P(10, 5), P(2, 3), P(8, 1)][(o.n * 7 + t * 5 + s) % 6] }]]; }));
      const r = E.resolveTurn(S, ord(S, plans, s % 2 ? 'aggressive' : 'justified')); S = r.state;
      const live = [...S.officers, ...S.suspects].filter(e => e.hp > 0 && e.mode !== 'cuffed'), at = live.map(e => e.x + ',' + e.y);
      assert.equal(new Set(at).size, at.length, 'overlap seed ' + s + ' turn ' + t); live.forEach(e => assert(!E.solid(e.x, e.y)));
      if (!(s % 2)) { assert.equal(S.stats.bad, 0, 'justified officers fired without cause'); assert(!r.log.some(e => e.type === 'stray')); }
    }
    if (S.over) ends[S.over]++; else long++; }
  console.log('   ', ends, 'unfinished', long); });
test('stop on contact halts the plan', () => { let hit = 0; for (let s = 0; s < 60; s++) { const S = spread(clean(E.newMission(s))); const r = E.resolveTurn(S, ord(S, breach(), 'justified', true)); if (r.log.some(e => e.type === 'stop')) hit++; } assert(hit > 5); });
test('camera shows the room and reveals lock and trap', () => { let seen = 0; for (let s = 0; s < 40; s++) { const S = E.newMission(s), r = E.resolveTurn(S, ord(S, { 1: [{ k: 'move', to: P(4, 8), quiet: true }, { k: 'camera' }] })); if (r.state.door.open) continue; assert(r.state.door.knowTrap && r.state.door.knowLock); seen += Object.keys(r.state.known).length; } assert(seen > 20, seen); });
test('charge opens a locked door and catches an officer standing in front', () => { const S = spread(E.newMission(5)); S.door.locked = true; const r = E.resolveTurn(S, ord(S, { 1: [{ k: 'move', to: P(4, 8) }, { k: 'charge' }, { k: 'blow' }], 4: [{ k: 'move', to: P(5, 9) }] })); assert(r.state.door.open); assert(r.log.some(e => e.type === 'stun')); });
test('no diagonals when the rule is off', () => { const S = E.newMission(1, { diagonals: false }); const p = E.path(S, P(2, 9), P(8, 8)); let q = P(2, 9); for (const c of p) { assert(c.x === q.x || c.y === q.y); q = c; } });

test('doorway sight widens as an officer steps through, and corners stay hidden', () => {
  const S = clean(E.newMission(1)); S.door.open = true; S.officers.forEach(o => { o.x = 12; o.y = 10; o.fx = 1; o.fy = 0; });
  const o = S.officers[0], room = () => E.visibleTiles(S).filter((v, i) => v && i / 14 < 7 && !E.wall(i % 14, i / 14 | 0)).length, corner = () => [2, 3, 7, 8].filter(x => E.squadSees(S, P(x, 6))).length;
  const at = (x, y, fx = 0, fy = -1) => { o.x = x; o.y = y; o.fx = fx; o.fy = fy; return [room(), corner()]; };
  const back = at(5, 10), front = at(5, 8), door = at(5, 7), left = at(5, 6, -1, 0); console.log('    tiles, corners:', back, front, door, left);
  assert(back[0] < front[0] && front[0] < door[0]); assert(!back[1] && !front[1] && !door[1]); assert(left[1] === 2); });
test('ambushes, suspect lures and drawn-out suspects all happen', () => { const c = { corner: 0, lure: 0, bait: 0, out: 0, clue: 0 };
  for (let s = 0; s < 200; s++) { let S = E.newMission(s); for (let t = 0; t < 4 && !S.over; t++) { const r = E.resolveTurn(S, ord(S, { 1: t ? s % 2 ? [{ k: 'listen' }] : [] : [{ k: 'move', to: P(4, 8) }, { k: 'knock' }] })); S = r.state;
    c.corner += r.log.some(e => /slips/.test(e.text)); c.lure += r.log.some(e => e.type === 'lure'); c.bait += r.log.some(e => /bait and/.test(e.text)); c.clue += r.log.some(e => /beside the door, on/.test(e.text)); c.out += r.log.some(e => e.type === 'spot'); } }
  console.log('   ', JSON.stringify(c)); assert(Object.values(c).every(v => v > 15)); });
test('eyes stay on a tile while moving', () => { const S = clean(E.newMission(1)); S.suspects.forEach(s => s.mode = 'cuffed'); S.suspects[0].mode = 'up'; S.suspects[0].x = 12; S.suspects[0].y = 1; const r = E.resolveTurn(S, ord(S, { 1: [{ k: 'face', to: P(12, 9) }, { k: 'move', to: P(1, 9) }] })); assert(r.state.officers[0].fx > 0); });

const lead = (S, plan, cmd, mode = 'justified') => { const o = Object.fromEntries(S.officers.map(f => [f.id, { mode }])); o[S.player] = { plan: plan || [], mode }; o.cmd = cmd ? { blue: { ...cmd, g: 1 }, green: { ...cmd, g: 1 } } : {}; return o; };
test('the team follows the player', () => { const S = E.newMission(1); let r = E.resolveTurn(S, lead(S, [{ k: 'move', to: P(11, 9) }])); r = E.resolveTurn(r.state, lead(r.state, [])); const [me, ...team] = r.state.officers; team.forEach(o => assert(E.dist(o, me) < 4.6, 'officer ' + o.n + ' ' + E.dist(o, me))); });
test('waiting for the mark: nobody opens the door until the player says so', () => { let S = clean(E.newMission(1)); let r = E.resolveTurn(S, lead(S, [], { k: 'open', mark: 1 })); r = E.resolveTurn(r.state, lead(r.state, [])); if (r.state.suspects.every(s => s.y < 7)) assert(!r.state.door.open); r = E.resolveTurn(r.state, lead(r.state, [{ k: 'mark' }])); assert(r.state.door.open); });
test('commands work with the player in any corridor tile, and per element', () => { for (const k of ['stack', 'open', 'bang', 'kick', 'blow', 'camera', 'listen', 'draw']) for (const [x, y] of [[4, 8], [6, 8], [5, 8], [3, 9]]) for (const el of ['blue', 'green', 'both']) {
  let S = clean(E.newMission(x + y)); S.suspects.forEach(s => { s.mode = 'cuffed'; }); S.suspects[0].mode = 'up'; S.suspects[0].x = 12; S.suspects[0].y = 1;
  for (let t = 0; t < 4 && !S.over; t++) { const o = lead(S, t ? [] : [{ k: 'move', to: P(x, y) }]); if (!t) o.cmd = el === 'both' ? { blue: { k, g: 1 }, green: { k, g: 1 } } : { [el]: { k, g: 1 } }; S = E.resolveTurn(S, o).state; }
  if (['open', 'bang', 'kick', 'blow'].includes(k)) { assert(S.door.open, [k, x, y, el] + ' door'); if (x !== 5) assert(S.over === 'won' || S.officers.filter(o => o.y < 7).length >= (el === 'both' ? 3 : 2), [k, x, y, el] + ' ' + S.officers.map(o => o.x + '/' + o.y + ':' + JSON.stringify(o.plan[0]))); } } });
test('the player takes over another officer when down, or the mission ends', () => { for (const ifDown of ['next', 'end']) { const S = E.newMission(1, { ifDown }); S.officers[0].hp = 0; const r = E.resolveTurn(S, lead(S, [])); if (ifDown === 'end') assert.equal(r.state.over, 'lost'); else { assert.notEqual(r.state.player, 'o1'); assert(!r.state.over); } } });
test('preview of a command does not depend on hidden suspects', () => { for (let s = 0; s < 20; s++) { const A = E.newMission(s), B = E.newMission(s); B.suspects.forEach(q => { q.x = 1; q.y = 1; }); B.door.locked = !A.door.locked; assert.equal(JSON.stringify(E.previewTurn(A, lead(A, [], { k: 'bang' })).frames), JSON.stringify(E.previewTurn(B, lead(B, [], { k: 'bang' })).frames)); } });

const sc={
 'player walks in, team follows':[{p:[{k:'move',to:P(4,8)},{k:'open'},{k:'move',to:P(9,4)}]},{},{},{p:[{k:'move',to:P(2,3)}]},{}],
 'player walks in then back out':[{p:[{k:'move',to:P(4,8)},{k:'open'},{k:'move',to:P(5,5)}]},{},{p:[{k:'move',to:P(9,9)}]},{},{}],
 'player blocks front, team clears':[{p:[{k:'move',to:P(5,8)}],c:'open'},{},{},{}],
 'player at side, team clears':[{p:[{k:'move',to:P(4,8)}],c:'open'},{},{},{}],
 'player at side, bang':[{p:[{k:'move',to:P(6,8)}],c:'bang'},{},{},{}],
 'player leads through while team clears':[{p:[{k:'move',to:P(4,8)}],c:'open'},{p:[{k:'move',to:P(8,3)}]},{},{}],
 'kick':[{c:'kick'},{},{},{}],
 'blow':[{c:'blow'},{},{},{}],
 'player stops in doorway, team follows':[{p:[{k:'move',to:P(4,8)},{k:'open'},{k:'move',to:P(5,7)}]},{},{c:'clear'},{},{}],
 'player stops just inside, team clears':[{p:[{k:'move',to:P(4,8)},{k:'open'},{k:'move',to:P(5,6)}]},{},{c:'clear'},{},{}],
 'team moves to far hall':[{c:'move',to:P(12,9)},{},{},{c:'move',to:P(1,9)},{},{}],
 'cleared then follow out':[{c:'open'},{},{},{},{c:'follow',p:[{k:'move',to:P(11,10)}]},{},{},{}],
 'stack then clear':[{c:'stack'},{},{c:'open'},{},{},{}],
 'blue clears, green follows':[{b:'open',p:[{k:'move',to:P(4,8)}]},{},{p:[{k:'move',to:P(8,2)}]},{},{}],
 'stack from inside':[{c:'open'},{},{},{},{c:'stack'},{},{}],
 'move into room':[{p:[{k:'move',to:P(4,8)},{k:'open'}]},{c:'move',to:P(9,3)},{},{},{}],
};
test('nobody is stuck in the hall or by the door, with no suspects about', () => { for (const [n, turns] of Object.entries(sc)) { let S = clean(E.newMission(4)); const run = {};
  const lone = () => S.suspects.forEach((s, i) => Object.assign(s, i ? { mode: 'cuffed' } : { mode: 'calm', stun: 1e6, x: 12, y: 1, mv: null })); lone();
  turns.forEach((t, ti) => { if (S.over) return; const o = lead(S, t.p || S.officers[0].plan), c = k => ({ k, to: t.to, g: 1 }); o.cmd = t.c ? { blue: c(t.c), green: c(t.c) } : t.b ? { blue: c(t.b) } : {};
    const r = E.resolveTurn(S, o); r.frames.forEach((f, i) => f.officers.forEach(q => { run[q.id] = ['queue', 'shut'].includes(q.act) ? (run[q.id] || 0) + 1 : 0; assert(run[q.id] < 20, n + ': ' + q.id + ' waits 2 s, turn ' + (ti + 1) + '.' + i + ' at ' + [q.x, q.y]); })); S = r.state; lone(); }); } });
test('someone giving up in the doorway does not block it', () => { let slow = 0; for (const y of [6, 7, 8]) for (const look of ['up', 'fake', 'stunned']) for (const who of ['team', 'player', 'both']) for (const [px, py] of [[4, 8], [3, 10], [6, 9]]) {
  let S = clean(E.newMission(4)); S.door.open = true; S.officers[0].x = px; S.officers[0].y = py; if (S.officers.some(o => o.n > 1 && o.x === px && o.y === py)) continue;
  S.suspects.forEach((s, i) => Object.assign(s, i ? { x: 12, y: 1, mode: 'calm', stun: 1e6 } : { x: 5, y, mode: look === 'stunned' ? 'wary' : look, stun: look === 'stunned' ? 30 : 0, morale: 0, timer: 99 }));
  let done = 0; for (let t = 0; t < 4 && !done; t++) { const r = E.resolveTurn(S, lead(S, who === 'team' ? [] : t ? S.officers.find(o => o.id === S.player).plan : [{ k: 'move', to: P(4, 3) }], !t && who !== 'player' ? { k: 'clear' } : null)); S = r.state; S.suspects[1].stun = 1e6;
    const f = r.frames.findIndex(f => f.officers.filter(o => o.hp > 0 && o.y < 6.5).length >= (who === 'player' ? 1 : 2)); if (f >= 0) done = t * 50 + f; }
  const n = [y, look, who, px, py].join(' '); if (process.env.SHOW) console.log('    ' + n + ': ' + done / 10 + ' s'); if (!done || done > 90) { slow++; if (!process.env.SHOW) assert.fail(n + ': two officers inside after ' + (done ? done / 10 + ' s' : 'never')); } } if (process.env.SHOW) console.log('slow', slow); });
test('nobody is stuck during real missions either', () => { let worst = 0; for (let s = 0; s < 90; s++) { let S = E.newMission(s); const run = {}; const k = ['open', 'bang', 'kick', 'blow', 'draw', 'stack'][s % 6];
  for (let t = 0; t < 12 && !S.over; t++) { const r = E.resolveTurn(S, lead(S, t ? S.officers[0].plan : [{ k: 'move', to: [P(4, 8), P(5, 8), P(3, 10), P(6, 9)][s % 4] }], t === 0 ? { k } : t === 3 && k.length !== 4 ? { k: 'open' } : null));
    r.frames.forEach((f, i) => f.officers.forEach(q => { run[q.id] = ['queue', 'shut'].includes(q.act) ? (run[q.id] || 0) + 1 : 0; if (run[q.id] > worst) worst = run[q.id]; assert(run[q.id] < 40, 'seed ' + s + ' turn ' + (t + 1) + '.' + i + ' ' + q.id + ' at ' + [q.x, q.y] + ' ' + JSON.stringify(r.state.suspects.map(z => [z.x, z.y, z.mode]))); })); S = r.state; } } console.log('    longest wait', worst / 10, 's'); });

// Commands report: one command, then only pressing Go
if (!part || part === 'commands') for (const k of ['open', 'bang', 'kick', 'blow', 'draw+open', 'camera+bang']) for (const mode of ['justified', 'aggressive']) {
  if (mode === 'aggressive' && k !== 'bang') continue; const c = { won: 0, lost: 0, turns: 0, arrests: 0, shot: 0, hurt: 0, down: 0 }, N = 120, open = [];
  for (let s = 0; s < N; s++) { let S = E.newMission(s), t = 0; const seq = k.split('+'); for (; t < 16 && !S.over; t++) S = E.resolveTurn(S, lead(S, t ? [] : [{ k: 'move', to: P(3, 10) }], t === 0 ? { k: seq[0] } : t === 3 && seq[1] ? { k: seq[1] } : null, mode)).state;
    if (S.over) c[S.over]++; else open.push(s); c.turns += t; c.arrests += S.stats.arrests; c.shot += S.stats.killsOk + S.stats.killsBad; c.hurt += S.officers.filter(o => o.hp === 1).length; c.down += S.officers.filter(o => o.hp <= 0).length; }
  console.log((k + ' ' + mode).padEnd(24), Object.entries(c).map(([a, v]) => a + ' ' + (v / N).toFixed(2)).join('  '), 'unfinished', open.slice(0, 8).join()); }

// Balance report: the same breach under different approaches
if (!part || part === 'balance') for (const [label, mode, plan] of [['flash + justified', 'justified', breach], ['flash + aggressive', 'aggressive', breach], ['no flash, justified', 'justified', () => { const b = breach(); b[4].pop(); return b; }]]) {
  const c = { up: 0, arrest: 0, sdown: 0, hurt: 0, down: 0, bad: 0, meet: 0 }; const N = 250;
  for (let s = 0; s < N; s++) { const S = spread(clean(E.newMission(s))); let r = E.resolveTurn(S, ord(S, plan(), mode)); r = E.resolveTurn(r.state, ord(r.state, { 2: [{ k: 'move', to: P(3, 4) }], 3: [{ k: 'move', to: P(6, 4) }], 5: [{ k: 'move', to: P(8, 6) }], 1: [{ k: 'move', to: P(5, 6) }] }, mode)); const X = r.state;
    c.up += X.suspects.filter(q => E.look(q) === 'up' || E.look(q) === 'fake').length; c.sdown += X.suspects.filter(q => q.hp <= 0).length; c.hurt += X.officers.filter(o => o.hp === 1).length; c.down += X.officers.filter(o => o.hp <= 0).length; c.bad += X.stats.bad; }
  console.log(label.padEnd(22), 'per mission after 2 turns:', Object.entries(c).filter(e => e[1]).map(([k, v]) => k + ' ' + (v / N).toFixed(2)).join('  ')); }
console.log(n + ' tests passed');

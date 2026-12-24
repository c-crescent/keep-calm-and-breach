// node game/engine.test.js            all checks
// node game/engine.test.js balance [missions] [open-justified]    how often a simple room-by-room plan wins, for each way of entering
const E = require('./engine.js'), assert = require('assert'), D = E.DOORS;
const id = name => D.find(d => d.name === name).id;
const orders = (S, plan, cmd, mode = 'justified') => { const o = {}; for (const f of S.officers) o[f.id] = { mode }; o[S.player].plan = plan || S.officers.find(f => f.id === S.player).plan; o.cmd = cmd ? cmd.blue || cmd.green ? cmd : { blue: { ...cmd, g: 1 }, green: { ...cmd, g: 1 } } : {}; return o; };
const calm = S => { S.suspects.forEach((s, i) => Object.assign(s, i ? { mode: 'cuffed' } : { mode: 'calm', stun: 1e6 })); S.doors.forEach(d => { d.locked = d.trapped = false; }); return S; };
let n = 0; const test = (name, f) => { f(); n++; console.log('ok', name); };

// A plain player: send the whole team into each room in turn, follow behind, go back for anything missed
const ROUTE = [['Front door', 'Hall'], ['Hall to living room', 'Living room'], ['Living room arch', 'Dining room'], ['Dining room to kitchen', 'Kitchen'], ['Cupboard under the stairs', 'Cupboard'], ['Kitchen to utility', 'Utility'], ['Study to utility', 'Study'], ['Garage to study', 'Garage'],
  [null, 'Landing'], ['Landing to small bedroom', 'Small bedroom'], ['Small bedroom to back passage', 'Back passage'], ['Back passage to spare bedroom', 'Spare bedroom'], ['Landing to bathroom', 'Bathroom'], ['Main bedroom to bathroom', 'Main bedroom'], ['Landing to teen bedroom', 'Teen bedroom'], ['Landing to box room', 'Box room']];
function play(seed, k, mode, max = 160, watch) {
  let S = E.newMission(seed), step = -1, wait = 0, laps = 0;
  for (let t = 0; t < max && !S.over; t++) {
    let cmd = null; const team = S.officers.filter(o => o.hp > 0 && o.id !== S.player), idle = team.every(o => !o.plan.length || ['guard', 'follow'].includes(o.plan[0].k)); wait++;
    if (idle || wait > 14) { step++; wait = 0; if (step >= ROUTE.length) { step = 0; laps++; } const [door, z] = ROUTE[step]; if (!door) cmd = { k: 'sweep', zone: z }; else { const d = S.doors[id(door)], flash = team.some(o => o.flash), kk = k === 'camera' ? 'open' : k; cmd = { k: d.open ? (kk === 'bang' && flash ? 'bangin' : 'clear') : kk === 'bang' && !flash ? 'open' : kk === 'blow' && !team.some(o => o.charge) ? 'kick' : kk, d: d.id }; } }
    const r = E.resolveTurn(S, orders(S, t ? null : [], cmd, mode)); if (watch) watch(r, S, t); S = r.state;
  }
  return S;
}
if (process.argv[2] === 'balance') {
  const N = +process.argv[3] || 40; for (const [k, mode] of [['open', 'justified'], ['bang', 'justified'], ['kick', 'justified'], ['bang', 'aggressive']].filter(([k, mode]) => !process.argv[4] || process.argv[4] === k + '-' + mode)) {
    const c = { won: 0, lost: 0, stuck: 0, turns: 0, arrested: 0, shot: 0, 'officers down': 0, 'hostages dead': 0, score: 0 };
    for (let s = 0; s < N; s++) { const S = play(s, k, mode); c[S.over || 'stuck']++; c.turns += S.turn; c.arrested += S.stats.arrests; c.shot += S.stats.killsOk + S.stats.killsBad; c['officers down'] += S.officers.filter(o => o.hp <= 0).length; c['hostages dead'] += S.civs.filter(o => o.hp <= 0).length; c.score += E.score(S).total; }
    console.log((k + ', ' + mode).padEnd(20), Object.entries(c).map(([a, v]) => a + ' ' + (v / N).toFixed(2)).join('  ')); }
  process.exit();
}

test('sight and its door rules are mutual', () => { for (let i = 0; i < E.TILES.length; i += 3) for (const b of E.TILES) { const a = E.TILES[i], m = E.M.sight(a, b, () => true); assert.equal(E.los(a, b) >= 0, !!m); assert.equal(E.los(a, b), E.los(b, a)); } });
test('same orders give the same result, also through a save, and the input is untouched', () => { for (let s = 0; s < 12; s++) { let S = E.newMission(s); for (let t = 0; t < 6; t++) { const o = orders(S, [], t % 3 ? null : { k: 'open', d: t ? 3 : 0 }), j = JSON.stringify(S), a = E.resolveTurn(S, o), b = E.resolveTurn(JSON.parse(j), JSON.parse(JSON.stringify(o))); assert.equal(JSON.stringify(S), j); assert.equal(JSON.stringify(a), JSON.stringify(b)); S = a.state; } } });
test('the preview never depends on what the player does not know', () => { for (let s = 0; s < 20; s++) { const A = E.newMission(s), B = E.newMission(s); B.suspects.forEach((q, i) => { Object.assign(q, { f: 1, x: 3 + i, y: 3 }); }); B.civs.forEach(c => { c.x = 9; c.y = 3; c.f = 0; }); B.doors.forEach(d => { if (!d.arch) { d.locked = !d.locked; d.trapped = !d.trapped; } }); B.doors[5].open = true; for (const k of ['open', 'bang', 'blow', 'camera']) assert.equal(JSON.stringify(E.previewTurn(A, orders(A, [], { k, d: 0 })).frames), JSON.stringify(E.previewTurn(B, orders(B, [], { k, d: 0 })).frames)); } });
test('every mission has 5 or 6 suspects, about as often each, within what the briefing says', () => { const c = {}; for (let s = 0; s < 2000; s++) { const S = E.newMission(s * 7919), k = S.suspects.length; c[k] = (c[k] || 0) + 1; assert.equal(new Set([...S.suspects, ...S.civs].map(E.I)).size, k + S.civs.length); } console.log('   ', JSON.stringify(c)); assert.deepEqual(Object.keys(c), ['5', '6']); assert(c[5] > 850 && c[6] > 850); });
test('every door order works on every door, from both sides, with nobody about', () => {
  for (const d of D) for (const i of [0, 1]) for (const k of d.kind === 'arch' ? ['stack', 'clear', 'bangin'] : ['stack', 'open', 'bang', 'kick', 'blow', 'camera', 'listen', 'draw', 'wedge']) {
    let S = calm(E.newMission(5)); const from = E.SIDES[d.id][i], near = E.TILES.filter(t => E.zone(t) === E.zone(from) && t.f === from.f).sort((a, b) => E.dist(a, from) - E.dist(b, from)); S.suspects[0].f = E.zone(from) === 'Outside' || from.f === 0 ? 1 : 0; Object.assign(S.suspects[0], S.suspects[0].f ? { x: 15, y: 15 } : { x: 15, y: 8 }); if (E.zone(from) === 'Box room' || E.zone(from) === 'Cupboard') continue; if (near.length < 7) continue;
    S.civs.forEach(c => { c.mode = 'secured'; }); S.officers.forEach((o, q) => { const t = near[Math.min(near.length - 1, 1 + q)]; Object.assign(o, { f: t.f, x: t.x, y: t.y }); }); const far = E.zone(E.SIDES[d.id][1 - i]); if (far === 'Outside') continue; if (E.zone(S.suspects[0]) === far) Object.assign(S.suspects[0], { f: 1 - S.suspects[0].f, ...(S.suspects[0].f ? { x: 15, y: 8 } : { x: 15, y: 15 }) });
    const label = d.name + ' ' + k + ' from ' + E.zone(from); let r; for (let t = 0; t < 5; t++) { r = E.resolveTurn(S, orders(S, [], t ? null : { k, d: d.id })); S = r.state; S.suspects[0].stun = 1e6; }
    if (['open', 'bang', 'kick', 'blow', 'clear', 'bangin'].includes(k)) { assert(S.doors[d.id].open, label + ': still shut'); assert.equal(S.task.blue, far + ' clear', label + ': ' + S.task.blue + ' ' + S.officers.map(o => [o.x, o.y, o.act, o.plan[0] && o.plan[0].k])); }
    if (k === 'wedge') assert(S.doors[d.id].wedged, label); if (k === 'camera') assert(S.doors[d.id].knowTrap, label);
    for (const o of S.officers.slice(1)) assert(E.CHOKE[E.I(o)] < 2 || o.mv, label + ': officer ' + o.n + ' stopped in a doorway');
  } });
test('listening, holding and stacking up leave the camera under the door', () => {
  const S0 = calm(E.newMission(3)), G = k => ({ k, d: 0, g: 1 }), turn = (S, cmd, plan) => E.resolveTurn(S, { ...orders(S, plan || []), cmd: cmd || {} }).state, cams = S => S.officers.filter(o => o.cam && o.cam[0] === 0), run = (S, cmd, plan) => { S = turn(S, cmd, plan); for (let t = 0; t < 2; t++) S = turn(S); return S; };
  const heard = (S, cmd, plan) => { let n = 0; for (let t = 0; t < 3; t++) { const r = E.resolveTurn(S, { ...orders(S, t ? null : plan || []), cmd: t ? {} : cmd || {} }); n += r.log.filter(e => /^Hears/.test(e.text)).length; S = r.state; } return [S, n]; };
  const team = k => ({ blue: G(k), green: G(k) }), S1 = run(S0, team('camera')); assert.equal(cams(S1).length, 1);
  for (const k of ['listen', 'stack', 'hold']) { const [S, n] = heard(S1, team(k)); assert.equal(cams(S).length, 1, 'team ' + k); assert.equal(n, k === 'listen' ? 1 : 0); assert.equal(cams(S)[0].id, cams(S1)[0].id); }
  const both = { ...G('listen'), also: 'camera' }, [S2, n2] = heard(S0, { blue: both, green: both }); assert.equal(cams(S2).length, 1); assert.equal(n2, 1);                    // both given while time is stopped
  const g = run(S0, { green: G('camera') }); for (const el of ['green', 'blue']) { const [S, n] = heard(g, { [el]: G('listen') }); assert.equal(cams(S).length, 1, el); assert.equal(n, 1, el); }
  const one = JSON.parse(JSON.stringify(g)); one.officers.find(o => o.el === 'green' && !o.cam).hp = 0; const [S3, n3] = heard(one, { green: G('listen') }); assert.equal(cams(S3).length, 1); assert.equal(n3, 1);         // alone: does both
  const me = S0.officers[0], at = E.posts(S0, 0, E.sideOf(S0, me, 0)).find(t => E.near(t, D[0])), [S4, n4] = heard(S0, {}, [{ k: 'move', to: at }, { k: 'camera', d: 0 }, { k: 'listen', d: 0 }]); assert(S4.officers[0].cam); assert.equal(n4, 1);
  const [S5, n5] = heard(S4, {}, [{ k: 'listen', d: 0 }]); assert(S5.officers[0].cam); assert.equal(n5, 1); assert(!run(S4, {}, [{ k: 'move', to: { f: 0, x: 8, y: 18 } }]).officers[0].cam); assert.equal(cams(run(S1, team('open'))).length, 0);
});
test('after a clear, the team between them watch nearly all of the room', () => { let sum = 0, n = 0, low = 1;
  for (const els of [['green'], ['blue', 'green']]) for (const d of D) for (const i of [0, 1]) {
    const from = E.SIDES[d.id][i], to = E.zone(E.SIDES[d.id][1 - i]), S0 = calm(E.newMission(5)), away = E.ZT[from.f ? 'Garage' : 'Teen bedroom'].at(-1), near = E.TILES.filter(t => E.zone(t) === E.zone(from) && t.f === from.f).sort((a, b) => E.dist(a, from) - E.dist(b, from)); if (to === 'Outside' || near.length < 7) continue;
    S0.suspects.forEach(s => Object.assign(s, { f: away.f, x: away.x, y: away.y })); S0.civs.forEach(c => Object.assign(c, { mode: 'secured', f: away.f, x: away.x, y: away.y })); S0.officers.forEach((o, q) => Object.assign(o, { f: near[q + 1].f, x: near[q + 1].x, y: near[q + 1].y }));
    let S = S0; for (let t = 0; t < 7; t++) { const cmd = t ? {} : Object.fromEntries(els.map(e => [e, { k: d.kind === 'arch' ? 'clear' : 'open', d: d.id, g: 1 }])), r = E.resolveTurn(S, { ...orders(S, []), cmd }); S = r.state; if (t === 6) { const room = E.ZT[to].filter(p => p.f === from.f), c = room.filter(p => r.frames.at(-1).vis[E.I(p)]).length / room.length; sum += c; n++; low = Math.min(low, c); assert(c > .75, d.name + ' into ' + to + ': ' + c); } } }
  console.log('    average ' + Math.round(100 * sum / n) + '%, lowest ' + Math.round(100 * low) + '%'); assert(sum / n > .95); });
test('crouching is set for each pair, and changes orders already under way', () => { const S0 = calm(E.newMission(5)), go = (S, cmd, low) => { const o = { ...orders(S, []), cmd }; for (const f of S.officers) if (f.el !== 'lead') o[f.id].quiet = !!low[f.el]; return E.resolveTurn(S, o); };
  const acts = (r, el) => new Set(r.frames.flatMap(f => f.officers.filter(q => S0.officers.find(o => o.id === q.id).el === el).map(q => q.act))), all = (k, x) => ({ blue: { k, ...x, g: 1 }, green: { k, ...x, g: 1 } }), to = { f: 0, x: 4, y: 17 };
  const r = go(S0, all('move', { to }), { blue: 1 }); assert(acts(r, 'blue').has('quiet') && !acts(r, 'blue').has('walk')); assert(acts(r, 'green').has('walk') && !acts(r, 'green').has('quiet'));
  const r2 = go(E.resolveTurn(S0, { ...orders(S0, []), cmd: all('move', { to: { f: 0, x: 1, y: 6 } }) }).state, {}, { green: 1 }); assert(acts(r2, 'green').has('quiet')); assert(!acts(r2, 'blue').has('quiet')); });
test('the team follows through doors and up the stairs', () => { const S0 = calm(E.newMission(2)); S0.suspects[0].f = 0; Object.assign(S0.suspects[0], { x: 15, y: 8 }); S0.civs.forEach(c => { c.mode = 'secured'; }); let S = S0; for (const to of [{ f: 0, x: 13, y: 13 }, { f: 1, x: 12, y: 10 }, { f: 1, x: 5, y: 12 }, { f: 1, x: 15, y: 12 }, { f: 0, x: 5, y: 11 }]) { for (let t = 0; t < 7; t++) S = E.resolveTurn(S, orders(S, t ? null : [{ k: 'move', to }])).state; const me = S.officers[0]; assert(E.same(me, to)); for (const o of S.officers) assert(o.f === me.f && E.far(S, o, me) < 6, 'officer ' + o.n + ' left behind at ' + [o.f, o.x, o.y]); } });
test('one person per tile, nobody in walls, nobody stuck, justified officers never fire without cause', () => { const ends = { won: 0, lost: 0, none: 0 }; let worst = 0;
  for (let s = 100; s < 130; s++) { const run = {}; const S = play(s, ['open', 'bang', 'kick', 'blow'][s % 4], 'justified', 120, (r, S0, t) => {
    const live = [...r.state.officers, ...r.state.suspects, ...r.state.civs].filter(e => e.hp > 0 && e.mode !== 'cuffed' && e.mode !== 'secured'), keys = live.map(E.I); assert.equal(new Set(keys).size, keys.length, 'overlap, seed ' + s + ' turn ' + t); live.forEach(e => assert(!E.M.solid(e.f, e.x, e.y)));
    assert.equal(r.state.stats.bad, 0); assert(!r.log.some(e => e.type === 'stray' && /from Officer/.test(e.text)));
    r.frames.forEach((f, i) => f.officers.forEach(q => { run[q.id] = q.act === 'queue' ? (run[q.id] || 0) + 1 : 0; worst = Math.max(worst, run[q.id]); assert(run[q.id] < 60, `seed ${s} turn ${t + 1}.${i}: ${q.id} waits at ${[q.f, q.x, q.y]}`); })); }); ends[S.over || 'none']++; }
  console.log('   ', JSON.stringify(ends), 'longest wait', worst / 10, 's'); assert(ends.none < 3); });
test('threats, wedges being forced, lures, panic and the radio all happen', () => { const c = { threat: 0, lure: 0, panic: 0, comply: 0, radio: 0, info: 0, move: 0 }; for (let s = 0; s < 30; s++) play(s, 'open', 'justified', 60, r => { for (const e of r.log) if (e.type in c) c[e.type]++; });
  const S = calm(E.newMission(3)); const w = S.suspects[0]; Object.assign(w, { stun: 0, mode: 'calm', f: 0, x: 4, y: 14, goal: { f: 0, x: 12, y: 14 } }); S.doors[3].wedged = true; S.doors[5].wedged = true; let q = S, forced = 0; for (let t = 0; t < 4; t++) { const r = E.resolveTurn(q, orders(q, [])); q = r.state; forced += r.log.some(e => e.type === 'force'); if (!q.suspects[0].goal) q.suspects[0].goal = { f: 0, x: 12, y: 14 }; } c.force = forced; console.log('   ', JSON.stringify(c)); assert(Object.values(c).every(v => v > 0)); });
console.log(n + ' checks passed');

const M = require('./house.js'), assert = require('assert');
const key = p => p.f + ',' + p.x + ',' + p.y, open = () => true, shut = d => d.kind === 'arch';
function reach(from, skip = () => false) { const D = { [key(from)]: 0 }, q = [from]; while (q.length) { const p = q.shift(); for (const [t] of M.steps(p)) if (!(key(t) in D) && !skip(t)) { D[key(t)] = D[key(p)] + 1; q.push(t); } } return D; }
const start = { f: 0, x: 14, y: 18 }, all = []; M.each(p => all.push(p));
if (process.argv[2] === 'show') for (const g of M.grid) console.log(g.map((r, y) => String(y).padStart(2) + ' ' + r.join('')).join('\n') + '\n');

const R = reach(start); for (const p of all) assert(key(p) in R, 'cannot reach ' + key(p) + ' ' + M.room(p));
for (const p of all) for (const [t] of M.steps(p)) assert(M.steps(t).some(([q]) => key(q) === key(p)), 'one-way step ' + key(p));
for (const o of M.FURNITURE) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) assert('sc'.includes(M.cell(o.f, x, y)) && M.ROOMS.some(([f, , a, b, w, h]) => f === o.f && x >= a && x < a + w && y >= b && y < b + h), 'furniture outside a room ' + JSON.stringify(o));
for (const d of M.DOORS) { const s = M.sides(d); assert(s.every(p => !M.solid(p.f, p.x, p.y)), 'blocked door ' + d.name); assert(M.room(s[0]) !== M.room(s[1]), 'door inside one room ' + d.name); }
const sp = M.SPAWNS, people = [...sp.leader, ...sp.suspects, ...sp.civilians]; assert.equal(new Set(people.map(String)).size, people.length, 'two spawns on one tile');
for (const [f, x, y] of [...people, ...sp.squad.flatMap(s => s.at)]) assert('.,'.includes(M.cell(f, x, y)), 'bad spawn ' + [f, x, y]);
const outs = all.filter(p => M.room(p) === 'Outside');
let n = 0; for (const a of all) for (const b of all) { if (key(a) >= key(b)) continue; const s = !!M.sight(a, b, open); assert.equal(s, !!M.sight(b, a, open), 'sight not mutual ' + key(a) + ' ' + key(b)); if (s && a.f !== b.f) n++; }
console.log('ok: every tile reachable, doors clear, spawns valid, sight mutual.', n, 'pairs of tiles see each other between floors');

console.log('\nBlind tiles within 3 m, from the tile before the door (each way):');
for (const d of M.DOORS) { const [a, b] = M.sides(d); console.log(d.name.padEnd(32), [[a, b], [b, a]].map(([p, q]) => (M.room(q) + ' ' + M.blind(d, p).length).padEnd(20)).join(' ')); }
console.log('\nWays into each room:'); for (const r of [...new Set(M.ROOMS.map(q => q[1]))]) { const t = all.filter(p => M.room(p) === r); let k = M.DOORS.filter(d => M.sides(d).some(p => M.room(p) === r)).length + M.STAIRS.filter(s => t.some(p => M.steps(p).some(([q]) => M.cell(q.f, q.x, q.y) === '/' && s.x.includes(q.x)))).length; console.log(r.padEnd(16), k, 'ways,', t.length, 'm2'); }
let best = [0]; for (const a of all) for (const b of all) if (M.room(a) !== 'Outside' && M.room(b) !== 'Outside') { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d > best[0] && M.sight(a, b, open)) best = [d, a, b]; } console.log('\nLongest line indoors with every door open', best[0].toFixed(1), JSON.stringify(best.slice(1)));
for (const d of M.DOORS.filter(d => d.kind === 'outside')) { const [p] = M.sides(d).filter(p => M.room(p) === 'Outside'); const o = q => q === d || q.kind === 'arch'; console.log(d.name, 'just opened: seen by', sp.suspects.concat(sp.leader).filter(([f, x, y]) => M.sight(p, { f, x, y }, o)).length, 'of', sp.suspects.length + sp.leader.length, 'suspect spawns;', 'steps to the leader spawns', sp.leader.map(l => reach(p)[l]).join('/')); }

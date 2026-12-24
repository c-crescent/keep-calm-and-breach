/* Turn engine. Pure and deterministic: resolveTurn(state, orders) -> { state, frames, log }.
   - State and orders are plain JSON, so a save is JSON.stringify(state).
   - Orders hold the player's own steps plus one command per element (orders.cmd). The other
     officers turn a command into steps themselves, and react on their own while it runs.
   - Every random roll is a hash of (seed, turn, who, what, count). The same orders
     from the same state always give the same result, whatever was reloaded in between. */
const Engine = (() => {
  // ---- Rules. Everything still open to change sits here; the page can override the first five.
  const RULES = {
    turnTicks: 50,        // 10 ticks = 1 second
    diagonals: true,      // allowed, slower, never past a wall corner
    softCover: 15,        // hit chance lost when the target is behind a sofa
    hardCover: 40,        // ... behind a cabinet
    view: 'team',         // 'team': you see what any officer sees; 'you': only your own officer's view
    ifDown: 'next',       // 'next': you take over another officer; 'end': the mission is lost
    justifiedOnlyStray: false, // stray shots only ever come from aggressive officers
    walk: 5, walkDiag: 7, quiet: 8, quietDiag: 11,   // ticks per tile (a tile is about 1 m)
    knock: 10, open: 10, pick: 40, disarm: 30, kick: 8, kickLocked: 75,
    camera: 20, listen: 25, charge: 20, blow: 3, throwT: 5, fuse: 10, arrest: 15,
    flashRadius: 3.6, flashSuspect: 30, flashOfficer: 18,
    officerReact: 4, justifiedReact: 4, officerCadence: 5,
    suspectAim: 6, suspectCadence: 7, shoutEvery: 13,
    holdPatience: 40,     // a team waiting to go together leaves without a straggler after this long
    noise: { walk: 3.5, shout: 9, big: 40, open: 0, pick: 1.5 },
  };

  // # wall, D door, s sofa (soft cover), c cabinet (hard cover), . floor
  const MAP = [
    '##############',
    '#............#',
    '#..ss.....c..#',
    '#.........c..#',
    '#............#',
    '#......ss....#',
    '#............#',
    '#####D########',
    '#............#',
    '#............#',
    '#............#',
    '##############'];
  const W = MAP[0].length, H = MAP.length;
  const DOOR = { x: 5, y: 7 };
  const SPAWNS = [[2, 1], [5, 3], [9, 2], [11, 3], [9, 5], [2, 5], [11, 6], [7, 4]];
  const cell = (x, y) => (MAP[y] && MAP[y][x]) || '#';
  const wall = (x, y) => cell(x, y) === '#';
  const solid = (x, y) => '#sc'.includes(cell(x, y));
  const inRoom = (x, y) => y < DOOR.y;

  // ---- Random
  function hash(...parts) {
    let h = 2166136261;
    for (const c of parts.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
    return h >>> 0;
  }
  function roll(S, who, what) {            // 0..99
    const k = who + ':' + what;
    S.rolls[k] = (S.rolls[k] || 0) + 1;
    return hash(S.seed, S.turn, k, S.rolls[k]) % 100;
  }
  const pick = (S, who, what, list) => list[Math.floor(roll(S, who, what) * list.length / 100)];

  // ---- Geometry
  const dist = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  const near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;
  // Tiles crossed from a to b, or null when a wall or closed door is in the way. Symmetric.
  function sight(S, a, b) {
    const stop = (x, y) => wall(x, y) || (!S.door.open && x === DOOR.x && y === DOOR.y);
    const nx = Math.abs(b.x - a.x), ny = Math.abs(b.y - a.y), sx = Math.sign(b.x - a.x), sy = Math.sign(b.y - a.y);
    let x = a.x, y = a.y, ix = 0, iy = 0; const out = [];
    while (ix < nx || iy < ny) {
      const c = (1 + 2 * ix) * ny - (1 + 2 * iy) * nx;
      if (c === 0) { if (stop(x + sx, y) && stop(x, y + sy)) return null; x += sx; y += sy; ix++; iy++; }
      else if (c < 0) { x += sx; ix++; } else { y += sy; iy++; }
      if ((ix < nx || iy < ny) && stop(x, y)) return null;
      out.push({ x, y });
    }
    return out;
  }
  // 120 degree cone, plus anyone within arm's reach
  function inCone(e, p) {
    const dx = p.x - e.x, dy = p.y - e.y;
    if (dx * dx + dy * dy <= 2) return true;
    const dot = dx * e.fx + dy * e.fy;
    return dot > 0 && 4 * dot * dot >= (dx * dx + dy * dy) * (e.fx * e.fx + e.fy * e.fy);
  }
  const sees = (S, e, p) => inCone(e, p) && !!sight(S, e, p);
  const camEye = { x: DOOR.x, y: DOOR.y - 1, fx: 0, fy: -1 };
  const camSees = (S, p) => inRoom(p.x, p.y) && (4 * (camEye.y - p.y) ** 2 >= (p.x - camEye.x) ** 2 + (p.y - camEye.y) ** 2 || dist(camEye, p) < 1.1) && !!sight(S, camEye, p);
  const able = o => o.hp > 0 && !o.stun;
  const eyesOn = (S, o, p) => able(o) && (sees(S, o, p) || (o.cam && camSees(S, p)));
  const squadSees = (S, p) => S.officers.some(o => eyesOn(S, o, p));                          // radioed to you either way
  const youSee = (S, p) => S.rules.view === 'team' ? squadSees(S, p) : S.officers.some(o => o.id === S.player && eyesOn(S, o, p));
  function visibleTiles(S) {
    const out = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out.push(youSee(S, { x, y }));
    return out;
  }
  // Cheapest path; deterministic tie-breaks. `avoid` holds "x,y" tiles to route round.
  function path(S, a, b, avoid) {
    const key = (x, y) => y * W + x, D = new Array(W * H).fill(1e9), P = [], open = [[0, a.x, a.y]];
    D[key(a.x, a.y)] = 0;
    while (open.length) {
      let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i;
      const [d, x, y] = open.splice(m, 1)[0];
      if (x === b.x && y === b.y) break;
      if (d > D[key(x, y)]) continue;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]]) {
        const nx = x + dx, ny = y + dy, diag = dx && dy;
        if (solid(nx, ny) || (diag && (!S.rules.diagonals || solid(nx, y) || solid(x, ny)))) continue;
        if (avoid && avoid.has(nx + ',' + ny)) continue;
        const nd = d + (diag ? 7 : 5);
        if (nd < D[key(nx, ny)]) { D[key(nx, ny)] = nd; P[key(nx, ny)] = key(x, y); open.push([nd, nx, ny]); }
      }
    }
    if (D[key(b.x, b.y)] === 1e9) return null;
    const out = []; let k = key(b.x, b.y);
    while (k !== key(a.x, a.y)) { out.unshift({ x: k % W, y: Math.floor(k / W) }); k = P[k]; }
    return out;
  }

  // ---- New mission
  function newMission(seed, rules) {
    const S = { v: 1, seed, turn: 1, rules: { ...RULES, ...rules }, rolls: {}, over: null, flying: [], heard: [], known: {}, player: 'o1', marks: 0, bangs: 0, searched: [], task: { blue: 'Following you', green: 'Following you' },
      door: { ...DOOR, open: false, charge: false, knowLock: false, knowTrap: false },
      stats: { shots: 0, bad: 0, arrests: 0, killsOk: 0, killsBad: 0 } };
    const r = n => hash(seed, 'setup', n) % 100;
    S.door.locked = r('lock') < 30; S.door.trapped = r('trap') < 18;
    S.officers = [[1, 'lead', 3, 9], [2, 'blue', 2, 9], [3, 'blue', 2, 10], [4, 'green', 1, 9], [5, 'green', 1, 10]]
      .map(([n, el, x, y]) => ({ id: 'o' + n, n, el, x, y, fx: 1, fy: 0, hp: 2, mode: 'justified', stop: false, flash: 1, stun: 0, cam: false, look: null, plan: n === 1 ? [] : [{ k: 'follow' }], act: 'hold', track: 0, cd: 0, shout: 0 }));
    const spots = SPAWNS.slice();
    S.suspects = [1, 2].map(n => {
      const [x, y] = spots.splice(r('spot' + n) % spots.length, 1)[0];
      const [fx, fy] = [[0, 1], [1, 0], [-1, 0], [0, -1]][r('face' + n) % 4];
      return { id: 's' + n, n, x, y, fx, fy, hp: 2, morale: 42 + r('morale' + n) * 45 / 100 | 0, mode: 'calm', stun: 0, flashed: 0, timer: 0, aim: 0, cd: 0, goal: null, think: 0, unseen: 0 };
    });
    return S;
  }

  const out = s => s.hp <= 0 || s.mode === 'cuffed';
  const handsUp = s => s.mode === 'up' || s.mode === 'fake';
  const danger = s => !out(s) && !s.stun && s.mode === 'fight';

  const floorTiles = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (!solid(x, y) && !(x === DOOR.x && y === DOOR.y)) floorTiles.push({ x, y });
  const roomTiles = floorTiles.filter(t => inRoom(t.x, t.y));

  // ---- Commands: { k, to, id, quiet, mark, g }. Both elements share one command when g matches.
  const COMMANDS = { stack: 'Stack up', open: 'Open and clear', bang: 'Open, bang and clear', kick: 'Kick and clear', blow: 'Blow the door and clear', clear: 'Move in and clear', bangin: 'Bang and clear', camera: 'Check under the door', listen: 'Listen at the door', draw: 'Knock and wait in ambush',
    move: 'Move here', look: 'Cover this spot', flash: 'Flashbang here', arrest: 'Arrest', follow: 'Follow you', hold: 'Hold position' };
  const DOING = { stack: 'Stacking up', follow: 'Following you', hold: 'Holding position', camera: 'Checking under the door', listen: 'Listening at the door', draw: 'Waiting beside the door', move: 'Moving', look: 'Covering', flash: 'Throwing a flashbang', arrest: 'Arresting' };
  function compile(S, orders) {
    const cmd = orders.cmd || {}, me = S.officers.find(o => o.id === S.player), live = el => S.officers.filter(o => o.el === el && o.id !== S.player && o.hp > 0);
    const jobs = [];
    if (cmd.blue && cmd.green && cmd.blue.g === cmd.green.g) jobs.push([cmd.blue, ['blue', 'green']]);
    else for (const el of ['blue', 'green']) if (cmd[el]) jobs.push([cmd[el], [el]]);
    let mine = { x: me.x, y: me.y }; for (const s of me.plan) if (s.k === 'move') mine = s.to;
    const used = new Set([mine.x + ',' + mine.y]);
    for (const [c, els] of jobs) {
      const men = els.flatMap(live); if (!men.length) continue;
      for (const el of els) S.task[el] = DOING[c.k] || COMMANDS[c.k];
      const q = !!c.quiet, set = (o, plan) => { o.plan = plan; o.look = null; o.path = null; }, key = p => p.x + ',' + p.y;
      const by = p => men.slice().sort((a, b) => dist(a, p) - dist(b, p) || a.n - b.n);
      const take = list => { const t = list.find(p => !used.has(key(p)) && !solid(p.x, p.y)); if (t) used.add(key(t)); return t || list[0]; };
      if (c.k === 'follow') { men.forEach(o => set(o, [{ k: 'follow' }])); continue; }
      if (c.k === 'hold') { men.forEach(o => set(o, [])); continue; }
      if (c.k === 'look') { men.forEach(o => set(o, [{ k: 'face', to: c.to }])); continue; }
      if (c.k === 'move') { const near2 = floorTiles.concat([{ ...DOOR }]).map(t => [t, path({ rules: S.rules }, c.to, t)]).filter(t => t[1] && t[1].length < 4).sort((a, b) => a[1].length - b[1].length).map(t => t[0]);
        by(c.to).forEach(o => set(o, [{ k: 'move', to: take(near2), quiet: q }])); continue; }
      if (c.k === 'flash') { const o = by(c.to).find(o => o.flash); if (o) set(o, [{ k: 'flash', to: c.to }, ...o.plan.filter(s => s.k !== 'flash')]); continue; }
      if (c.k === 'arrest') { const l = by(S.known[c.id] || DOOR); set(l[0], [{ k: 'arrest', id: c.id, quiet: q }]); if (l[1]) set(l[1], [{ k: 'cover', id: c.id, quiet: q }]); continue; }
      // Everything else happens at the door. Blue takes the left of it, green the right.
      const inside = men.every(o => inRoom(o.x, o.y)), dy = inside ? -1 : 1;
      if (c.k === 'clear' || c.k === 'open' || c.k === 'bang' || c.k === 'kick' || c.k === 'blow' || c.k === 'bangin') { S.searched = []; S.again = 0; S.clear = 0; if (inside) { men.forEach(o => set(o, [{ k: 'sweep', quiet: q }])); continue; } }
      const lane = sx => [[1, 1], [2, 1], [1, 2], [2, 2], [3, 1]].map(([x, y]) => ({ x: DOOR.x + sx * x, y: DOOR.y + dy * y }));
      const post = {}; men.forEach(o => { let sx = o.el === 'blue' ? -1 : 1; const first = p => used.has(key(lane(p)[0])); if (els.length === 1 && o === men[0] && first(sx) && !first(-sx)) sx = -sx; if (els.length === 1 && o !== men[0]) sx = post.sx; post.sx = sx; post[o.id] = take(lane(sx)); });
      const go = o => ({ k: 'move', to: post[o.id], quiet: q });
      const worker = men.find(o => near(post[o.id], DOOR));             // may be nobody if you hold the only spot
      const w = worker || men[0], wGo = worker ? [go(w)] : [go(w), { k: 'move', to: { x: DOOR.x, y: DOOR.y + dy }, quiet: q }];
      if (c.k === 'stack') { men.forEach(o => set(o, [go(o), { k: 'face', to: DOOR }])); continue; }
      if (c.k === 'camera' || c.k === 'listen') { if (els.length > 1 || men.length > 1) men.forEach(o => o !== w && set(o, [go(o), { k: 'face', to: DOOR }])); set(w, [...wGo, { k: c.k }]); continue; }
      const code = { k: 'hold', code: els.join('') }, mark = c.mark ? [{ k: 'hold', code: 'M', base: S.marks }] : [];
      if (c.k === 'draw') { men.forEach(o => set(o, [go(o), code, ...(o === w ? [{ k: 'knock' }] : []), { k: 'sweep', guard: { x: DOOR.x, y: DOOR.y } }])); continue; }
      const open = S.door.open ? [] : { open: [{ k: 'open' }], bang: [{ k: 'open' }], kick: [{ k: 'kick' }], blow: [{ k: 'charge' }], clear: [{ k: 'open' }], bangin: [{ k: 'open' }] }[c.k];
      let thrower = null, aim = null;
      if (c.k === 'bang' || c.k === 'bangin') {
        thrower = men.filter(o => o !== w).concat(w).find(o => o.flash && near(post[o.id], DOOR)) || men.find(o => o.flash);
        if (thrower) { const from = near(post[thrower.id], DOOR) ? post[thrower.id] : { x: DOOR.x, y: DOOR.y + dy }; const known = Object.values(S.known).filter(k => !['down', 'cuffed'].includes(k.look) && inRoom(k.x, k.y)), goal = known.length ? { x: known.reduce((a, k) => a + k.x, 0) / known.length, y: known.reduce((a, k) => a + k.y, 0) / known.length } : { x: 6, y: 3 };
          for (const t of roomTiles) if (sight({ door: { open: true } }, from, t) && dist(t, DOOR) >= 2.2) { const d = dist(t, goal); if (!aim || d < aim[0]) aim = [d, t]; }
          aim = aim && aim[1]; if (from.x === DOOR.x) thrower.front = 1; else delete thrower.front; }
      }
      // Entry order: free hands first. Each takes a corner or a deep half, alternating sides.
      const first = o => o === w ? 1 : o === thrower ? 2 : 0, order = men.slice().sort((a, b) => first(a) - first(b) || b.n - a.n);
      const beats = [[{ x: 1, y: 6 }, { x: 3, y: 5 }], [{ x: 12, y: 6 }, { x: 7, y: 6 }], [{ x: 1, y: 1 }, { x: 4, y: 4 }], [{ x: 12, y: 2 }, { x: 6, y: 4 }]];
      order.forEach((o, i) => {
        const [corner, spot] = beats[i], p = o === w ? [...wGo] : [go(o)];
        p.push(code);
        if (c.k === 'blow' && o === w && !S.door.open) p.push(...open, ...mark, { k: 'blow' }); else p.push(...mark, ...(o === w ? open : []));
        if (o === thrower && aim) { if (o.front) p.push({ k: 'until', ev: 'open', n: 1 }, { k: 'move', to: { x: DOOR.x, y: DOOR.y + dy } }); p.push({ k: 'flash', to: aim }); if (o.front) p.push(go(o)); }
        p.push(thrower && aim ? { k: 'until', ev: 'bang', base: S.bangs, n: 1 + i * 6 } : { k: 'until', ev: 'open', n: 1 + i * 6 });
        p.push({ k: 'move', to: { x: DOOR.x, y: DOOR.y - 1 } }, { k: 'face', to: corner }, { k: 'move', to: spot, careful: 1 }, { k: 'ahead' }, { k: 'sweep' });
        set(o, p);
      });
    }
  }

  // ---- One turn
  function resolveTurn(state, orders, preview) {
    const S = JSON.parse(JSON.stringify(state)), R = S.rules, D = S.door;
    const frames = [], log = [];
    S.rolls = {}; S.heard = [];
    for (const o of S.officers) {
      const ord = orders[o.id]; o.halt = false; o.path = null; o.wait = 0;
      if (ord) { if (ord.plan) { o.plan = JSON.parse(JSON.stringify(ord.plan)); o.look = o.plan.length ? o.look : null; } o.mode = ord.mode; o.stop = !!ord.stop; }
    }
    compile(S, orders);
    let T = 0, ev = [];
    const say = (type, p, text, seen = true) => { const e = { t: T, turn: S.turn, type, x: p.x, y: p.y, text, seen }; ev.push(e); log.push(e); };
    const people = () => [...S.officers, ...S.suspects];
    const blocks = e => e.hp > 0 && e.mode !== 'cuffed';
    const holds = (e, x, y) => blocks(e) && ((e.x === x && e.y === y) || (e.mv && !e.mv.done && e.mv.x === x && e.mv.y === y));
    const whoAt = (x, y, me) => people().find(e => e !== me && holds(e, x, y));
    const name = e => e.id[0] === 'o' ? 'Officer ' + e.n + (e.id === S.player ? ' (you)' : '') : 'Suspect ' + 'AB'[e.n - 1];
    const face = (e, p) => { if (p.x !== e.x || p.y !== e.y) { e.fx = p.x - e.x; e.fy = p.y - e.y; } };

    // ---- Sound reaches suspects; walls halve the distance of small noises
    function noise(p, radius, why) {
      if (!radius || preview) return;
      for (const s of S.suspects) {
        if (out(s) || s.stun || s.mode !== 'calm') continue;
        const muffled = radius < 20 && !D.open && !inRoom(p.x, p.y) ? 1.4 : 1;
        if (dist(s, p) * muffled <= radius) {
          s.mode = 'wary'; s.goal = null; s.think = 5 + roll(S, s.id, 'startle') % 6; face(s, DOOR);
          say('alert', s, name(s) + ' heard ' + why, squadSees(S, s));
        }
      }
    }
    // Officers lure: whoever takes the bait comes to look, the rest get ready
    function draw(o) {
      if (preview) return;
      const list = S.suspects.filter(s => !out(s) && !s.stun && (s.mode === 'calm' || s.mode === 'wary') && dist(s, o) < 14).sort((a, b) => dist(a, DOOR) - dist(b, DOOR) || a.n - b.n);
      let taken = false;
      for (const s of list) {
        s.think = 0;
        if (!taken && roll(S, s.id, 'bait') < (s.mode === 'calm' ? 75 : 30)) { taken = true; s.goal = { ...DOOR }; s.drawn = S.turn + 1; s.ambush = false; say('alert', s, name(s) + ' takes the bait and comes to look', squadSees(S, s)); }
        else if (s.mode === 'calm') { s.mode = 'wary'; s.think = 6; say('alert', s, name(s) + ' hears the knock and does not trust it', squadSees(S, s)); }
      }
    }
    function openDoor(by, how) {
      if (D.open) return;
      const bang = D.trapped && how !== 'charge' && !(how === 'open' && D.knowTrap) && by.id[0] === 'o';
      D.open = true; D.charge = false; D.knowLock = D.knowTrap = true;
      if (bang && !preview) {
        say('blast', D, 'The door was trapped'); noise(D, R.noise.big, 'the trap go off');
        for (const o of S.officers) if (o.hp > 0 && near(o, D)) { hurt(o, null); o.stun = Math.max(o.stun, 20); }
      }
      D.trapped = false;
      say('door', D, how === 'charge' ? 'The charge blows the door in' : how === 'kick' ? 'Door kicked in' : 'Door opens');
    }
    function flashAt(p, radius, sus, off, label) {
      S.bangs++; say('flash', p, label); noise(p, R.noise.big, 'a flashbang');
      if (preview) return;
      for (const e of people()) {
        if (e.hp <= 0 || dist(e, p) > radius || !sight(S, p, e)) continue;
        const len = e.id[0] === 'o' ? off : sus; if (!len) continue;
        e.stun = Math.max(e.stun, len); e.aim = 0; e.track = 0;
        if (e.id[0] === 's') { e.flashed = 1; if (!handsUp(e) && e.mode !== 'cuffed') e.mode = 'wary'; e.timer = 0; }
        else say('stun', e, name(e) + ' is caught by the flash');
      }
    }
    function hurt(e, by) {
      if (e.hp <= 0) return; e.hp--;
      if (e.id[0] === 'o') say('hit', e, name(e) + (e.hp ? ' is hit but still up' : ' is down'));
      else {
        say('hit', e, name(e) + (e.hp ? ' is hit' : ' is down'), squadSees(S, e));
        if (!e.hp) { if (e.lastBad) S.stats.killsBad++; else S.stats.killsOk++; e.mv = null; shaken(e); }
        else { e.morale -= 20; if (by) face(e, by); if (e.mode === 'fight') { e.mode = 'contact'; e.timer = 3; } }
      }
      if (e.hp <= 0) { e.mv = null; e.cam = false; }
    }
    function shaken(who) { for (const s of S.suspects) if (s !== who && !out(s)) s.morale -= 18; }

    function shoot(a, b, hits) {
      const line = sight(S, a, b); if (!line) return;
      let p = 92 - 5 * dist(a, b);
      if (a.mv) p -= 18; if (b.mv) p -= 10;
      let cover = 0;
      for (const c of line) if (near(c, b)) { const k = cell(c.x, c.y); if (k === 's') cover = Math.max(cover, R.softCover); if (k === 'c') cover = Math.max(cover, R.hardCover); }
      p = Math.max(8, Math.min(95, p - cover));
      const hit = roll(S, a.id, 'shot') < p, off = a.id[0] === 'o';
      const shot = { type: 'shot', t: T, turn: S.turn, x: a.x, y: a.y, tx: b.x, ty: b.y, hit, off, seen: off || squadSees(S, a) || S.officers.includes(b) };
      if (off) {
        S.stats.shots++; b.lastBad = !danger(b);
        if (b.lastBad) { S.stats.bad++; }
        shot.text = name(a) + ' fires at ' + name(b) + (b.lastBad ? ', who was not a threat' : '') + (hit ? '' : ' and misses') + (cover ? ' (cover)' : '');
      } else shot.text = name(b) + ' is fired on by ' + name(a) + (hit ? '' : ', who misses') + (cover ? ' (cover)' : '');
      ev.push(shot); log.push(shot);
      if (hit) hits.push([b, a]);
      else if (off && (a.mode === 'aggressive' || R.justifiedOnlyStray)) {   // only aggressive officers throw stray shots
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy);
        const risk = people().find(e => e !== a && e !== b && e.hp > 0 && (e.x - a.x) * dx + (e.y - a.y) * dy > len
          && Math.abs((e.x - a.x) * dy - (e.y - a.y) * dx) / len < 1.1 && sight(S, a, e));
        if (risk && roll(S, a.id, 'stray') < 35) { say('stray', risk, 'Stray shot from ' + name(a) + ' hits ' + name(risk)); if (risk.id[0] === 's') risk.lastBad = !danger(risk); hits.push([risk, a]); }
      }
      if (!off && b.hp > 0 && !b.stun && !b.track) face(b, a);
      noise(a, R.noise.big, 'gunfire');
    }

    // ---- Officers
    const codeReady = (c, st) => c === 'M' ? S.marks > st.base : S.officers.every(o => o.hp <= 0 || !o.plan.some(s => s.k === 'hold' && s.code === c) || (o.plan[0].k === 'hold' && o.plan[0].code === c && !o.mv && !o.stun && !o.halt));
    function openWork(o, st) {
      const need = R.open + (D.locked && !preview ? R.pick - R.open : 0) + (D.trapped && D.knowTrap ? R.disarm : 0);
      st.d = (st.d || 0) + 1;
      if (D.locked && !D.knowLock && !preview && st.d >= 6) { D.knowLock = true; say('door', D, 'Locked. Picking it quietly'); }
      o.act = D.trapped && D.knowTrap ? 'disarm' : D.locked && D.knowLock ? 'pick' : 'open';
      if (st.d >= need) { openDoor(o, 'open'); return true; } return false;
    }
    const atChoke = o => o.x === DOOR.x && Math.abs(o.y - DOOR.y) <= 1;   // the doorway and the tile either side of it
    const passable = e => e.id[0] === 'o' || handsUp(e) || e.stun > 0;      // officers can edge past colleagues and anyone who is no threat
    function walkTo(o, to, quiet, wants) {     // returns true when there
      if (o.mv) { o.act = quiet ? 'quiet' : 'walk'; return false; }
      if (o.x === to.x && o.y === to.y) return true;
      if (!o.path || !o.path.length || !near(o, o.path[0]) || o.pathTo !== to.x + ',' + to.y) { o.path = path(S, o, to); o.pathTo = to.x + ',' + to.y; }
      if (!o.path) return true;
      const n = o.path[0];
      if (!D.open && n.x === D.x && n.y === D.y) {   // a closed door on the way: open it, quietly
        face(o, D); if (o.plan[0].k === 'move' || o.plan[0].k === 'arrest') openWork(o, o.plan[0]); else o.act = 'shut'; return false;
      }
      const w = whoAt(n.x, n.y, o);
      if (w && w.id[0] === 's' && n.x === to.x && n.y === to.y && to.x !== DOOR.x && handsUp(w) && o.plan[0].k === 'move') return true;   // a suspect gave up on my spot
      if (w && w.id[0] === 's' && o.id !== S.player && o.plan[0].k !== 'arrest' && (handsUp(w) || w.stun)
        && !S.officers.some(q => q.hp > 0 && q.plan[0] && q.plan[0].k === 'arrest' && q.plan[0].id === w.id)) { o.plan.unshift({ k: 'arrest', id: w.id, auto: 1 }); o.path = null; o.act = 'arrest'; return false; }   // someone who gave up is in the way
      if (w) {
        o.wait++;
        const going = w.mv || (w.id[0] === 'o' && w.plan[0] && w.plan[0].k === 'move' && !w.stun);
        if (passable(w) && o.wait > (going ? 6 : 1)) {
          if (n.x === to.x && n.y === to.y && (w.id[0] === 'o' || to.x !== DOOR.x)) { o.wait = 0; return true; }              // someone has my spot: beside it will do
          for (let i = 1; i < Math.min(4, o.path.length); i++) {                       // squeeze past colleagues to the first free tile beyond
            const q = o.path[i], b = whoAt(q.x, q.y, o);
            if (!D.open && q.x === D.x && q.y === D.y) break;
            if (!b) { o.act = 'pass'; wants.push({ e: o, x: q.x, y: q.y, quiet, via: o.path.slice(0, i) }); return false; }
            if (!passable(b)) break;
          }
          if (o.wait > 6 && dist(o, to) < 3) { o.wait = 0; return true; }              // packed solid and close enough
        }
      } else o.wait = 0;
      o.act = w ? 'queue' : quiet ? 'quiet' : 'walk';
      wants.push({ e: o, x: n.x, y: n.y, quiet });
      return false;
    }
    // Clearing a room: arrest whoever has given up, watch whoever has not, search what nobody has seen yet
    function sweep(o, st, wants) {
      if (atChoke(o) && inRoom(o.x, o.y - 1) && !o.mv) {      // never stand in the way: step into the room first
        const t = roomTiles.filter(t => !atChoke(t) && !whoAt(t.x, t.y, o)).sort((a, b) => dist(a, o) - dist(b, o) || (o.n % 2 ? a.x - b.x : b.x - a.x))[0];
        if (t && !st.guard) { walkTo(o, t, st.quiet, wants); return; }
      }
      if (o.track) { o.act = 'cover'; return; }
      const done = S.suspects.filter(s => !out(s) && (handsUp(s) || s.stun > 6) && (preview || squadSees(S, s)));
      for (const s of done) {
        if (S.officers.some(q => q.hp > 0 && q.plan[0] && q.plan[0].k === 'arrest' && q.plan[0].id === s.id)) continue;
        const team = S.officers.filter(q => able(q) && q.plan[0] && q.plan[0].k === 'sweep' && !q.track).sort((a, b) => dist(a, s) - dist(b, s) || a.n - b.n);
        if (team[0] !== o) continue;
        st.alone = S.officers.filter(q => able(q) && sees(S, q, s)).length < 2 && !s.stun ? (st.alone || 0) + 1 : 99;
        if (st.alone > 10) { st.alone = 0; o.plan.unshift({ k: 'arrest', id: s.id, auto: 1 }); o.path = null; o.act = 'arrest'; return; }
        face(o, s); o.act = 'cover'; return;
      }
      const mine = done.filter(s => sight(S, o, s)).find(s => !S.officers.some(q => q !== o && q.n < o.n && able(q) && q.plan[0] && q.plan[0].k === 'sweep' && sight(S, q, s)));
      if (mine && !o.mv) { face(o, mine); o.act = 'cover'; return; }         // the second pair of eyes stays put
      if (o.mv) { o.act = 'search'; return; }
      if (st.guard) { o.act = 'cover'; face(o, st.guard); return; }
      const unseen = p => !S.searched[p.y * W + p.x];
      if (!st.to || !unseen(st.to)) {
        const others = S.officers.filter(q => q !== o && q.plan[0] && q.plan[0].k === 'sweep' && q.plan[0].to).map(q => q.plan[0].to);
        let best = null; st.to = null;
        for (const t of S.again ? floorTiles : roomTiles) if (unseen(t)) { const p = path(S, o, t); if (!p) continue; const c = p.length + (others.some(u => dist(u, t) < 3.5) ? 6 : 0); if (!best || c < best[0]) best = [c, t]; }
        if (best) st.to = best[1];
      }
      if (st.to) { o.look = sight(S, o, st.to) ? st.to : null; if (o.look) face(o, st.to); walkTo(o, st.to, st.quiet, wants); if (o.act === 'walk') o.act = 'search'; return; }
      if (!S.clear) { S.clear = 1; say('clear', o, 'Clear!'); }
      o.look = null; o.act = 'cover';
      st.idle = (st.idle || 0) + 1; if (st.idle > 25 && !preview) { st.idle = 0; S.searched = []; S.again = 1; S.clear = 0; }
    }
    function officer(o, wants, shots) {
      o.act = 'hold';
      if (o.cd) o.cd--; if (o.shout) o.shout--;
      if (o.hp <= 0) { o.act = 'down'; return; }
      if (o.stun) { o.stun--; o.act = 'stunned'; o.track = 0; return; }
      // React by toggle
      let engaged = false;
      if (!preview) {
        const seen = S.suspects.filter(s => !out(s) && sees(S, o, s));
        const live = seen.filter(s => !handsUp(s)).sort((a, b) => danger(b) - danger(a) || dist(o, a) - dist(o, b) || a.n - b.n);
        if (seen.some(s => !o['m' + s.id])) { for (const s of seen) o['m' + s.id] = 1; if (o.stop && !o.halt) { o.halt = true; say('stop', o, name(o) + ' stops: contact'); } }
        for (const s of S.suspects) if (!seen.includes(s)) o['m' + s.id] = 0;
        const t = live[0];
        if (t) {
          if (o.tgt !== t.id) { o.tgt = t.id; o.track = 0; }
          o.track++; face(o, t);
          const clear = !sight(S, o, t).slice(0, -1).some(c => S.officers.some(f => f !== o && f.hp > 0 && f.x === c.x && f.y === c.y));
          const may = o.mode === 'aggressive' ? !t.stun || t.mode === 'fight' : danger(t) && t.aim >= 2;
          if (o.mode === 'justified' && !o.shout && !t.stun && !danger(t)) {
            o.shout = R.shoutEvery; say('shout', o, 'Police! Drop it!'); noise(o, R.noise.shout, 'a shout');
            for (const s of live) { s.challenged = 1; if (s.mode === 'calm' || s.mode === 'wary') contact(s, o); }
          }
          if (may) { engaged = true; if (clear && !o.cd && o.track >= (o.mode === 'aggressive' ? R.officerReact : R.justifiedReact)) { o.cd = R.officerCadence; shots.push([o, t]); } }
        } else { o.track = 0; o.tgt = null; }
      }
      if (o.halt && !o.mv) { o.act = 'stopped'; return; }
      if (o.plan.length && o.cam && o.plan[0].k !== 'camera') o.cam = false;
      // Work through the plan; a step that cannot happen yet simply waits
      for (let guard = 0; guard < 12; guard++) {
        const st = o.plan[0];
        if (!st) { if (o.id !== S.player && !engaged && !o.track) { const s = S.suspects.find(q => !out(q) && handsUp(q) && sees(S, o, q)); if (s) face(o, s); } if (o.cam) o.act = 'camera'; else if (engaged) o.act = 'engage'; return; }
        const next = () => { o.plan.shift(); o.path = null; o.wait = 0; };
        if (st.k === 'move') { if (o.track && o.id !== S.player && st.careful && !atChoke(o)) { o.act = 'cover'; if (!o.mv) return; } if (walkTo(o, st.to, st.quiet, wants)) { next(); continue; } return; }
        if (o.mv) { o.act = 'walk'; return; }
        if (engaged) { o.act = 'engage'; return; }
        const run = (n, act) => { o.act = act; st.t = (st.t || 0) + 1; return st.t >= n; };
        if (st.k === 'hold') { st.w = (st.w || 0) + 1; if (codeReady(st.code, st) || (st.code !== 'M' && st.code.length > 1 && st.w > R.holdPatience)) { S.fire = S.fire || {}; S.fire[st.code] = 1; } o.act = 'code'; return; }
        if (st.k === 'wait') { if (run(st.n, 'wait')) next(); return; }
        if (st.k === 'face') { o.look = st.to; face(o, st.to); if (run(2, 'face')) next(); return; }   // eyes stay on that tile while moving
        if (st.k === 'mark') { S.marks++; say('mark', o, 'Go, go, go!'); next(); continue; }
        if (st.k === 'until') {                 // wait for the door to open or the flashbang to go off
          const doers = st.ev === 'open' ? ['open', 'kick', 'charge', 'blow'] : ['flash'];   // carry on if whoever was to do it no longer can
          if (!(st.ev === 'open' ? D.open : S.bangs > st.base) && !S.flying.length && !S.officers.some(q => q.hp > 0 && q.plan.some(x => doers.includes(x.k))) && (st.gone = (st.gone || 0) + 1) > 8) { next(); continue; }
          if (st.ev === 'open' ? D.open : S.bangs > st.base) { if (run(st.n, 'wait')) { next(); continue; } } else o.act = 'code';
          return;
        }
        if (st.k === 'follow') {
          const L = S.officers.find(q => q.id === S.player); if (!L || L === o || L.hp <= 0) { o.act = 'cover'; return; }
          const rank = S.officers.filter(q => q.id !== S.player && q.hp > 0 && q.plan[0] && q.plan[0].k === 'follow').indexOf(o) + 1;
          const at = L.mv && !L.mv.done ? { x: L.mv.x, y: L.mv.y } : L, p = path(S, o, at);
          if (p && p.length > 1 + rank / 2) { walkTo(o, at, !!(L.mv && L.plan[0] && L.plan[0].quiet), wants); o.wait = Math.min(o.wait, 7); if (o.act !== 'walk' && o.act !== 'quiet') o.act = 'follow'; }
          else { o.act = 'follow'; if (!o.track && rank > 1 && p && p.length) face(o, { x: o.x + L.fx, y: o.y + L.fy }); }
          return;
        }
        if (st.k === 'cover') {
          const s = S.suspects.find(q => q.id === st.id); if (!s || out(s)) { next(); continue; }
          if (sight(S, o, s)) { face(o, s); o.act = 'cover'; } else walkTo(o, S.known[s.id] || s, st.quiet, wants);
          return;
        }
        if (st.k === 'sweep') { sweep(o, st, wants); return; }
        if (st.k === 'ahead') { o.look = null; next(); continue; }
        if (st.k === 'knock') { if (run(R.knock, 'knock')) { say('knock', o, 'Knock, knock'); draw(o); next(); } return; }
        if (st.k === 'flash') {
          if (!o.flash) { next(); continue; }
          if (!sight(S, o, st.to) || dist(o, st.to) > 9) { o.act = 'nosight'; return; }
          face(o, st.to);
          if (run(R.throwT, 'flash')) { o.flash--; S.flying.push({ x: st.to.x, y: st.to.y, ox: o.x, oy: o.y, t: 0 }); next(); }
          return;
        }
        if (st.k === 'arrest') {
          const s = S.suspects.find(q => q.id === st.id);
          if (!s || out(s)) { next(); continue; }
          if (st.auto && !handsUp(s) && !s.stun && (st.no = (st.no || 0) + 1) > 6) { next(); continue; }
          if (!near(o, s) || !sight(S, o, s)) {
            const closer = o.id !== S.player && S.officers.find(q => q !== o && q.id !== S.player && able(q) && near(q, s) && sight(S, q, s) && q.plan[0] && ['sweep', 'cover'].includes(q.plan[0].k));
            if (closer) { closer.plan.unshift({ ...st, auto: 1, t: 0 }); closer.path = null; next(); o.act = 'cover'; return; }   // a colleague is already beside them
            const spots = []; for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) { const p = { x: s.x + dx, y: s.y + dy }; if ((dx || dy) && !solid(p.x, p.y) && !whoAt(p.x, p.y, o)) { const q = path(S, o, p); if (q) spots.push([q.length, p]); } }
            spots.sort((a, b) => a[0] - b[0]); if (!spots.length) { o.act = 'queue'; return; }
            walkTo(o, spots[0][1], st.quiet, wants); return;
          }
          face(o, s);
          if (!handsUp(s) && !s.stun && !preview) { o.act = 'wait'; return; }
          if (run(R.arrest, 'arrest')) { if (preview) s.mode = 'cuffed'; else { s.mode = 'cuffed'; s.stun = 0; s.mv = null; S.stats.arrests++; say('cuff', s, name(s) + ' is under arrest'); shaken(s); } next(); }
          return;
        }
        // Door work
        if (!near(o, D) || (D.open && st.k !== 'listen')) { next(); continue; }
        face(o, D);
        if (st.k === 'camera') { if (run(R.camera, 'camera')) { o.cam = true; D.knowLock = D.knowTrap = true; if (!st.said) { st.said = 1; say('scout', D, D.trapped ? 'Camera in: the door is trapped' : D.locked ? 'Camera in: the door is locked' : 'Camera in: door is unlocked, no trap'); } 
            for (const s of preview ? [] : S.suspects) if (s.mode === 'calm' && dist(s, D) < 5 && inCone(s, D) && roll(S, s.id, 'cam') < 25) { s.mode = 'wary'; s.think = 6; say('alert', s, name(s) + ' notices the camera'); }
            next(); } return; }
        if (st.k === 'listen') { if (run(R.listen, 'listen')) {
            if (!preview) { let any = 0;
              for (const s of S.suspects) if (!out(s) && s.ambush) say('scout', { x: s.x, y: DOOR.y }, (s.lured ? 'That shout came from' : 'Slow breathing') + ' beside the door, on the ' + (s.x < DOOR.x ? 'left' : 'right')); for (const s of S.suspects) if (!out(s)) { any = 1; const j = roll(S, s.id, 'ear'); S.heard.push({ x: Math.max(1, Math.min(W - 2, s.x + j % 3 - 1)), y: Math.max(1, Math.min(DOOR.y - 1, s.y + (j / 3 | 0) % 3 - 1)), calm: s.mode === 'calm' }); }
              say('scout', o, any ? 'Hears ' + S.heard.length + ' voice' + (S.heard.length > 1 ? 's, ' : ', ') + (S.heard.every(h => h.calm) ? 'relaxed' : 'on edge') : 'Hears nothing'); } next(); } return; }
        if (st.k === 'open') {
          if (openWork(o, st)) next(); return;
        }
        if (st.k === 'kick') { if (run(R.kick, 'kick')) { noise(D, R.noise.big, 'a kick at the door');
            if (D.locked && !preview && roll(S, o.id, 'kick') >= R.kickLocked) { D.knowLock = true; st.t = 0; say('door', D, 'The lock holds. Kicking again'); } else { openDoor(o, 'kick'); next(); } } return; }
        if (st.k === 'charge') { if (run(R.charge, 'charge')) { D.charge = true; say('door', D, 'Charge set'); next(); } return; }
        if (st.k === 'blow') { if (!D.charge) { next(); continue; } if (run(R.blow, 'blow')) { const c = { x: D.x, y: D.y }; openDoor(o, 'charge'); flashAt(c, 3.2, 26, 0, 'Breach'); if (!preview) for (const f of S.officers) if (f.hp > 0 && f.x === D.x && f.y - D.y <= 2) { f.stun = 22; say('stun', f, name(f) + ' stood too close to the charge'); } next(); } return; }
        next();
      }
    }

    // ---- Suspects: an intention chosen as the turn starts, and reactions during it
    function contact(s, o) {
      if (s.mode === 'contact' || s.mode === 'fight' || handsUp(s)) return;
      const ready = s.mode === 'wary';
      s.mode = 'contact'; s.goal = null; s.timer = (s.drawn >= S.turn ? 12 : s.ambush ? 2 : ready ? 4 : 8) + roll(S, s.id, 'react') % 6; s.ambush = false; if (o) face(s, o);
    }
    function decide(s, seen) {
      const pressure = seen.length * 9 + (s.drawn >= S.turn ? 18 : 0) + (s.challenged ? 10 : 0) + (s.flashed ? 28 : 0) + (s.hp < 2 ? 15 : 0) + S.suspects.filter(q => q !== s && (out(q) || q.mode === 'up')).length * 15;
      const chance = Math.max(4, Math.min(92, 68 + pressure - s.morale)), r = roll(S, s.id, 'nerve');
      s.flashed = 0; s.challenged = 0;
      if (r < chance) {
        if (s.morale > 45 && roll(S, s.id, 'fake') < 25) { s.mode = 'fake'; s.timer = 15 + roll(S, s.id, 'fakewait') % 20; }
        else s.mode = 'up';
        s.mv = s.mv && s.mv.done ? s.mv : null; s.aim = 0; s.goal = null;
        say('up', s, name(s) + ' raises their hands', squadSees(S, s));
      } else if (r < chance + (100 - chance) * 0.35) { s.timer = 9 + roll(S, s.id, 'dither') % 7; say('dither', s, name(s) + ' hesitates, gun in hand', squadSees(S, s)); }
      else { s.mode = 'fight'; s.aim = 0; say('aim', s, name(s) + ' takes aim', squadSees(S, s)); }
    }
    function intend(s) {
      const r = roll(S, s.id, 'plan');
      if (s.drawn >= S.turn && s.goal) return;            // still walking to the noise
      if (s.ambush && !s.goal) {                           // already waiting in a corner: sit tight, maybe bait
        if (!s.lured && roll(S, s.id, 'lure') < 45) {
          s.lured = 1; const far = { x: s.x < DOOR.x ? 10 : 2, y: 4 };
          S.heard.push({ ...far, calm: false, lure: 1 }); say('lure', far, pick(S, s.id, 'line', ['"Help! I\'m hurt!"', '"OK, I give up! Come in!"', 'Something crashes']));
          say('alert', s, name(s) + ' is baiting you from the corner', false);
        }
        return;
      }
      if (s.mode === 'calm') {
        if (S.turn > 4 && r >= 92) { s.mode = 'wary'; say('alert', s, name(s) + ' grows restless', squadSees(S, s)); return; }
        if (r < 40) { const d = pick(S, s.id, 'look', [[0, 1], [1, 0], [-1, 0], [0, -1], [-1, 1], [1, 1]]); s.fx = d[0]; s.fy = d[1]; }
        else if (r < 84 || S.turn < 2) s.goal = pick(S, s.id, 'go', roomTiles);
        else { s.goal = { x: pick(S, s.id, 'out', [3, 7, 9]), y: 9 }; say('move', s, name(s) + ' heads for the door', squadSees(S, s)); }
      } else if (s.mode === 'wary') {
        const seesDoor = roomTiles.filter(t => sight({ door: { open: true } }, t, DOOR));
        const cover = seesDoor.filter(t => sight({ door: { open: true } }, DOOR, t).slice(0, -1).some(c => near(c, t) && 'sc'.includes(cell(c.x, c.y))));
        const corner = roomTiles.filter(t => t.y === DOOR.y - 1 && Math.abs(t.x - DOOR.x) >= 2 && Math.abs(t.x - DOOR.x) <= 3);   // out of sight from the doorway
        const by = list => list.slice().sort((a, b) => dist(s, a) - dist(s, b)).slice(0, 4);
        if (r < 50) { s.goal = pick(S, s.id, 'corner', by(corner)); s.ambush = true; say('move', s, name(s) + ' slips into the corner beside the door', squadSees(S, s)); }
        else if (r < 85) s.goal = pick(S, s.id, 'cover', by(cover)); else s.goal = null;
      }
    }
    const inside = { x: DOOR.x, y: DOOR.y - 1 };
    function suspect(s, wants, shots) {
      if (out(s)) return; if (s.cd) s.cd--;
      if (s.stun) { s.stun--; if (!s.stun && !handsUp(s)) { s.mode = 'contact'; s.timer = 3 + roll(S, s.id, 'recover') % 5; } return; }
      const seen = S.officers.filter(o => o.hp > 0 && sees(S, s, o)).sort((a, b) => dist(s, a) - dist(s, b) || a.n - b.n);
      if (handsUp(s) && atChoke(s) && !s.mv && seen.length) {          // told to get out of the doorway: hands up, step to the nearest clear tile
        let best = null;
        for (const t of floorTiles) if (!atChoke(t) && dist(t, s) < 4 && !whoAt(t.x, t.y, s)) { const p = path(S, s, t); if (p && p.length <= 4 && !p.slice(0, -1).some(q => { const b = whoAt(q.x, q.y, s); return b && b.id[0] !== 'o'; }) && (!best || p.length < best.length)) best = p; }
        if (best && !(best.length > 1 && !D.open && best.some(q => q.x === D.x && q.y === D.y))) { const to = best.at(-1); wants.push({ e: s, x: to.x, y: to.y, via: best.length > 1 ? best.slice(0, -1) : null }); if (!s.aside) { s.aside = 1; say('aside', s, name(s) + ' is told to step out of the doorway', squadSees(S, s)); } return; }
      }
      if (s.mode === 'up') { const w = S.officers.some(o => able(o) && sees(S, o, s)); s.unseen = w ? 0 : s.unseen + 1; if (s.unseen > 35) { s.unseen = 0; if (roll(S, s.id, 'relapse') < 30) { s.mode = 'wary'; s.think = 1; s.morale += 8; say('alert', s, name(s) + ' was left unwatched and picks the gun back up', false); } } return; }
      if (s.mode === 'fake') {
        const eyes = S.officers.filter(o => able(o) && sees(S, o, s)).length;
        if (eyes >= 2) { s.pinned = (s.pinned || 0) + 1; if (s.pinned > 20) { s.mode = 'up'; say('up', s, name(s) + ' drops the hidden gun: two officers had them covered'); } }
        else if (--s.timer <= 0 && seen.length) { s.mode = 'fight'; s.aim = 1; say('aim', s, name(s) + ' was faking and draws!'); }
        return;
      }
      if ((s.mode === 'calm' || s.mode === 'wary')) {
        if (seen.length) { say('spot', s, name(s) + ' spots ' + name(seen[0]), squadSees(S, s)); contact(s, seen[0]); }
        else {
          if (s.think) { if (!--s.think) intend(s); }
          if (s.goal) {
            if (!s.mv) {
              if (s.x === s.goal.x && s.y === s.goal.y) { s.goal = null; if (s.mode === 'wary') face(s, s.ambush ? inside : DOOR); }
              else {
                const p = path(S, s, s.goal), n = p && p[0];
                if (!n) s.goal = null;
                else if (!D.open && n.x === D.x && n.y === D.y) { face(s, D); s.work = (s.work || 0) + 1; if (s.work > 7) { s.work = 0; D.trapped = false; openDoor(s, 'open'); } }
                else wants.push({ e: s, x: n.x, y: n.y });
              }
            }
          } else if (s.mode === 'wary' && !s.mv) face(s, s.ambush ? inside : DOOR);
          return;
        }
      }
      if (s.mode === 'contact') { if (seen.length) face(s, seen[0]); if (--s.timer <= 0) { if (seen.length || s.flashed || s.challenged) decide(s, seen); else { s.mode = 'wary'; s.think = 4; } } return; }
      if (s.mode === 'fight') {
        if (!seen.length) { s.aim = Math.max(0, s.aim - 1); s.lost = (s.lost || 0) + 1; if (s.lost > 15) { s.lost = 0; s.mode = 'wary'; s.think = 4; } return; }
        s.lost = 0; face(s, seen[0]); s.aim++;
        if (s.aim >= R.suspectAim && !s.cd) { s.cd = R.suspectCadence; shots.push([s, seen[0]]); }
      }
    }

    // ---- Movement: everyone at once
    function move(wants) {
      const halted = new Set();
      for (const a of wants) for (const b of wants) if (a.e.id[0] === 'o' && b.e.id[0] === 's' && ((a.x === b.x && a.y === b.y) || (holds(b.e, a.x, a.y) && holds(a.e, b.x, b.y))) && !handsUp(b.e)) { halted.add(a.e.id); halted.add(b.e.id); say('meet', a, name(a.e) + ' and ' + name(b.e) + ' come face to face'); face(a.e, b.e); contact(b.e, a.e); }
      for (const w of wants) {
        const e = w.e; if (halted.has(e.id) || e.mv || e.hp <= 0) continue;
        const occ = whoAt(w.x, w.y, e);
        let swap = occ && occ.id[0] === e.id[0] && wants.find(v => v.e === occ && v.x === e.x && v.y === e.y && !occ.mv);
        if (occ && !swap && e.id === S.player && occ.id[0] === 'o' && able(occ) && !occ.mv && !e.mv) { swap = { e: occ, x: e.x, y: e.y }; occ.path = null; }   // your team makes way for you
        if (occ && !swap) { if (occ.id[0] !== e.id[0] && e.id[0] === 's' && !handsUp(e)) contact(e, occ); continue; }
        for (const v of swap ? [w, swap] : [w]) {
          const m = v.e, diag = v.x !== m.x && v.y !== m.y;
          m.mv = { ox: m.x, oy: m.y, x: v.x, y: v.y, t: 0, n: (v.quiet ? (diag ? R.quietDiag : R.quiet) : (diag ? R.walkDiag : R.walk)) };
          if (v.via) { m.mv.via = v.via; m.mv.n = (v.via.length + 1) * (v.quiet ? R.quiet : R.walk) + 2; }
          if (m.look && !m.track) face({ get x() { return v.x; }, get y() { return v.y; }, set fx(n) { m.fx = n; }, set fy(n) { m.fy = n; } }, m.look); else if (!m.track) { m.fx = v.x - m.x; m.fy = v.y - m.y; }
          if (m.path) m.path.splice(0, v.via ? v.via.length + 1 : 1); m.wait = 0;
          if (m.id[0] === 'o' && !v.quiet) noise(m, R.noise.walk, 'footsteps');
        }
      }
    }
    function advance(e) {
      const m = e.mv; if (!m) return;
      if (e.stun || e.hp <= 0) { if (e.hp <= 0) e.mv = null; else if (!m.done) { e.mv = null; } if (!e.mv) return; }
      m.t++; if (!m.done && m.t * 2 >= m.n) { m.done = true; e.x = m.x; e.y = m.y; } if (m.t >= m.n) e.mv = null;
    }
    const spot = e => {
      const m = e.mv; if (!m) return [e.x, e.y];
      const pts = [{ x: m.ox, y: m.oy }, ...(m.via || []), { x: m.x, y: m.y }], at = m.t / m.n * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(at)), a = pts[i], b = pts[i + 1];
      return [a.x + (b.x - a.x) * (at - i), a.y + (b.y - a.y) * (at - i)];
    };
    function snap() {
      const eyes = visibleTiles(S);
      for (let i = 0; i < W * H; i++) if (!S.searched[i]) S.searched[i] = S.rules.view === 'team' ? +eyes[i] : +squadSees(S, { x: i % W, y: i / W | 0 });
      frames.push({
        door: D.open, charge: D.charge, vis: eyes, ev, fly: S.flying.map(f => ({ ...f })), heard: S.heard.slice(),
        officers: S.officers.map(o => { const [x, y] = spot(o); return { id: o.id, x, y, fx: o.fx, fy: o.fy, hp: o.hp, act: o.act, stun: o.stun, track: o.track }; }),
        suspects: S.suspects.map(s => { const [x, y] = spot(s), vis = youSee(S, s); if (!preview && squadSees(S, s)) S.known[s.id] = { x: s.x, y: s.y, turn: S.turn, look: look(s) }; return { id: s.id, n: s.n, x, y, fx: s.fx, fy: s.fy, look: look(s), vis, last: S.known[s.id] }; }),
      });
      ev = [];
    }

    if (!preview) for (const s of S.suspects) if (!out(s) && !s.stun && (s.mode === 'calm' || s.mode === 'wary')) intend(s);
    snap();
    for (T = 1; T <= R.turnTicks; T++) {
      const wants = [], shots = [], hits = [];
      S.fire = null;
      for (const o of S.officers) officer(o, wants, shots);
      if (S.fire) for (const o of S.officers) if (o.plan[0] && o.plan[0].k === 'hold' && S.fire[o.plan[0].code]) o.plan.shift();
      if (!preview) for (const s of S.suspects) suspect(s, wants, shots);
      move(wants); people().forEach(advance);
      for (const [a, b] of shots) shoot(a, b, hits);          // all shots in a tick are fired before any land
      for (const [b, a] of hits) hurt(b, a);
      for (const f of S.flying) if (++f.t >= R.fuse) flashAt(f, R.flashRadius, R.flashSuspect, R.flashOfficer, 'Flashbang');
      S.flying = S.flying.filter(f => f.t < R.fuse);
      snap();
      if (!preview && (S.suspects.every(out) || S.officers.every(o => o.hp <= 0))) break;
    }
    delete S.fire;
    if (!preview) {
      if (S.suspects.every(out)) S.over = 'won'; else if (S.officers.every(o => o.hp <= 0)) S.over = 'lost';
      const me = S.officers.find(o => o.id === S.player);
      if (!S.over && me.hp <= 0) {
        if (R.ifDown === 'end') S.over = 'lost';
        else { const nx = S.officers.filter(o => o.hp > 0).sort((a, b) => dist(a, me) - dist(b, me) || a.n - b.n)[0]; S.player = nx.id; nx.el = 'lead'; nx.plan = []; nx.look = null; say('takeover', nx, 'You are down. You now lead as officer ' + nx.n); }
      }
      S.turn++;
    }
    return { state: S, frames, log };
  }
  const look = s => s.hp <= 0 ? 'down' : s.mode === 'cuffed' ? 'cuffed' : s.stun ? 'stunned' : s.mode === 'fight' ? 'aim' : s.mode === 'up' ? 'up' : s.mode === 'fake' ? 'fake' : 'armed';

  // What the squad's plan does if nothing goes wrong. Built only from what the player knows.
  function previewTurn(state, orders) {
    const S = JSON.parse(JSON.stringify(state));
    S.suspects = S.suspects.filter(s => S.known[s.id]).map(s => ({ id: s.id, n: s.n, x: S.known[s.id].x, y: S.known[s.id].y, fx: 0, fy: 1, hp: S.known[s.id].look === 'down' ? 0 : 2, mode: S.known[s.id].look === 'cuffed' ? 'cuffed' : ['up', 'fake', 'stunned'].includes(S.known[s.id].look) ? 'up' : 'calm', stun: 0 }));
    if (!S.door.knowTrap) S.door.trapped = false; if (!S.door.knowLock) S.door.locked = false;
    return resolveTurn(S, orders, true);
  }
  // The steps each officer would start with, for drawing
  function planned(state, orders) { const S = JSON.parse(JSON.stringify(state)); S.officers.forEach(o => { if (orders[o.id] && orders[o.id].plan) o.plan = orders[o.id].plan; }); compile(S, orders); return Object.fromEntries(S.officers.map(o => [o.id, o.plan.filter(s => s.k === 'flash')])); }
  function score(S) {
    const st = S.stats, down = S.officers.filter(o => o.hp <= 0).length, hurt = S.officers.filter(o => o.hp === 1).length;
    const rows = [['Suspects arrested', st.arrests, 0], ['Suspects shot, justified', st.killsOk, -10], ['Suspects shot, not justified', st.killsBad, -30], ['Unjustified shots', st.bad, -5], ['Officers wounded', hurt, -5], ['Officers down', down, -15]];
    const total = S.over === 'lost' ? 0 : Math.max(0, rows.reduce((a, r) => a + r[1] * r[2], 100));
    return { rows, total, grade: S.over === 'lost' ? 'F' : total >= 95 ? 'A' : total >= 80 ? 'B' : total >= 60 ? 'C' : 'D' };
  }
  return { COMMANDS, planned, youSee, RULES, MAP, W, H, DOOR, cell, solid, wall, inRoom, newMission, resolveTurn, previewTurn, visibleTiles, squadSees, sight, path, dist, near, look, score };
})();
if (typeof module !== 'undefined') module.exports = Engine;

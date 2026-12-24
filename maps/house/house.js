/* The two-storey house, as data, plus the geometry that depends only on the map.
   1 tile = 1 m. f = floor (0 ground, 1 upstairs). Both floors share one grid, so (x, y) upstairs is
   directly above (x, y) downstairs. Anything inside the footprint that is not listed is wall.
   No game rules or people here: this file is safe to edit by hand, then run  node house.test.js */
const House = (() => {
  const W = 26, H = 19, FOOT = { x: 2, y: 2, w: 22, h: 15 };   // house walls included; the rest is garden and drive
  // [floor, name, x, y, w, h]. A room may be made of several rectangles.
  const ROOMS = [
    [0, 'Dining room', 3, 3, 7, 5], [0, 'Kitchen', 11, 3, 8, 4], [0, 'Utility', 20, 3, 3, 2], [0, 'Utility', 20, 5, 1, 2],
    [0, 'Living room', 3, 9, 7, 7], [0, 'Hall', 11, 8, 2, 4], [0, 'Hall', 11, 12, 5, 4], [0, 'Cupboard', 14, 8, 2, 1],
    [0, 'Study', 17, 8, 5, 3], [0, 'Study', 22, 9, 1, 2], [0, 'Garage', 17, 12, 6, 4],
    [1, 'Main bedroom', 3, 3, 7, 6], [1, 'Bathroom', 11, 3, 5, 2], [1, 'Landing', 11, 6, 5, 2], [1, 'Landing', 11, 8, 2, 5], [1, 'Landing', 13, 10, 1, 3], [1, 'Landing', 14, 12, 2, 1],
    [1, 'Small bedroom', 17, 3, 4, 5], [1, 'Back passage', 17, 9, 6, 2], [1, 'Teen bedroom', 3, 10, 7, 6], [1, 'Box room', 11, 14, 5, 2], [1, 'Spare bedroom', 17, 12, 6, 4]];
  // [floor, x, y, name, kind]. kind: door, arch (always open), outside (a way in)
  const DOORS = [
    [0, 14, 16, 'Front door', 'outside'], [0, 14, 2, 'Kitchen back door', 'outside'], [0, 23, 14, 'Garage side door', 'outside'],
    [0, 10, 12, 'Hall to living room', 'door'], [0, 6, 8, 'Living room arch', 'arch'], [0, 10, 5, 'Dining room to kitchen', 'door'], [0, 12, 7, 'Hall to kitchen', 'door'],
    [0, 13, 8, 'Cupboard under the stairs', 'door'], [0, 16, 13, 'Hall to garage', 'door'], [0, 18, 11, 'Garage to study', 'door'], [0, 20, 7, 'Study to utility', 'door'], [0, 19, 4, 'Kitchen to utility', 'door'],
    [1, 10, 7, 'Landing to main bedroom', 'door'], [1, 10, 4, 'Main bedroom to bathroom', 'door'], [1, 13, 5, 'Landing to bathroom', 'door'], [1, 10, 12, 'Landing to teen bedroom', 'door'], [1, 12, 13, 'Landing to box room', 'door'],
    [1, 16, 6, 'Landing to small bedroom', 'door'], [1, 19, 8, 'Small bedroom to back passage', 'door'], [1, 20, 11, 'Back passage to spare bedroom', 'door'], [1, 16, 12, 'Landing to spare bedroom', 'door']]
    .map(([f, x, y, name, kind], id) => ({ id, f, x, y, name, kind }));
  // low = steps on the ground floor, high = steps upstairs. You change floor between low and high.
  // up = direction of travel going up. edge = the y where upstairs begins.
  const STAIRS = [
    { name: 'Main stairs', x: [14, 15], low: [11, 10], high: [9, 8], up: -1 },
    { name: 'Back stairs', x: [22], low: [5, 6], high: [7, 8], up: 1 }];
  // [floor, kind, x, y, w, h]. hard = strong cover, otherwise light cover that can be shot through. Nobody can stand on it.
  const HARD = ['cabinet', 'counter', 'car', 'boxes', 'wardrobe'];
  const FURNITURE = [
    [0, 'table', 5, 4, 3, 2], [0, 'cabinet', 3, 3, 1, 3], [0, 'counter', 16, 3, 3, 1], [0, 'counter', 11, 3, 2, 1], [0, 'counter', 14, 5, 3, 1], [0, 'counter', 20, 3, 1, 1],
    [0, 'sofa', 5, 12, 3, 1], [0, 'cabinet', 3, 10, 1, 3], [0, 'sofa', 8, 10, 1, 1], [0, 'cabinet', 7, 15, 3, 1], [0, 'table', 11, 14, 1, 1],
    [0, 'cabinet', 17, 8, 2, 1], [0, 'table', 21, 10, 2, 1], [0, 'car', 18, 14, 4, 2], [0, 'counter', 21, 12, 2, 1],
    [1, 'bed', 4, 4, 2, 3], [1, 'wardrobe', 7, 8, 2, 1], [1, 'table', 3, 8, 1, 1], [1, 'bath', 14, 3, 2, 1], [1, 'bed', 3, 14, 3, 2], [1, 'wardrobe', 3, 10, 1, 2], [1, 'table', 8, 15, 2, 1],
    [1, 'bed', 17, 3, 1, 2], [1, 'wardrobe', 20, 3, 1, 2], [1, 'boxes', 13, 14, 2, 1], [1, 'bed', 18, 14, 2, 2], [1, 'wardrobe', 22, 12, 1, 2]]
    .map(([f, kind, x, y, w, h]) => ({ f, kind, x, y, w, h, hard: HARD.includes(kind) }));
  // A mission draws from these lists, so positions differ on each attempt. [floor, x, y]
  const SPAWNS = {
    squad: [{ name: 'Front drive', at: [[0, 13, 18], [0, 12, 18], [0, 11, 18], [0, 15, 18], [0, 16, 18]] }, { name: 'Back garden', at: [[0, 14, 0], [0, 13, 0], [0, 12, 0], [0, 15, 0], [0, 16, 0]] }, { name: 'Garage side', at: [[0, 25, 13], [0, 25, 12], [0, 25, 11], [0, 25, 15], [0, 25, 16]] }],
    leader: [[1, 15, 15], [1, 6, 8], [1, 21, 15], [1, 4, 12]],
    count: [5, 6],                     // suspects, leader included. The briefing says 4 to 6, so the player can't be sure.
    suspects: [[0, 4, 14], [0, 8, 9], [0, 8, 7], [0, 4, 7], [0, 17, 5], [0, 12, 4], [0, 12, 10], [0, 17, 15], [0, 22, 13], [0, 21, 8], [0, 19, 10], [1, 11, 7], [1, 12, 11], [1, 15, 6], [1, 19, 10], [1, 18, 7], [1, 7, 13], [1, 8, 5]],
    civilians: [[0, 3, 7], [0, 15, 8], [0, 17, 6], [0, 9, 14], [0, 17, 9], [1, 3, 7], [1, 11, 3], [1, 7, 15], [1, 18, 3], [1, 17, 15], [1, 11, 15], [1, 22, 15]] };

  // ---- Tiles: '#' wall, '.' floor, ',' outside, 'D' door, 'A' arch, '/' stairs, 'o' open stairwell, 's' light cover, 'c' strong cover
  const grid = [0, 1].map(f => Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) =>
    x >= FOOT.x && x < FOOT.x + FOOT.w && y >= FOOT.y && y < FOOT.y + FOOT.h ? '#' : f ? ' ' : ',')));
  const roomOf = {};
  const fill = (f, x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[f][j][i] = c; };
  for (const [f, name, x, y, w, h] of ROOMS) { fill(f, x, y, w, h, '.'); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) roomOf[[f, i, j]] = name; }
  for (const o of FURNITURE) fill(o.f, o.x, o.y, o.w, o.h, o.hard ? 'c' : 's');
  for (const d of DOORS) grid[d.f][d.y][d.x] = d.kind === 'arch' ? 'A' : 'D';
  for (const s of STAIRS) for (const x of s.x) { for (const y of s.low) { grid[0][y][x] = '/'; grid[1][y][x] = 'o'; } for (const y of s.high) grid[1][y][x] = '/'; }
  const cell = (f, x, y) => (grid[f] && grid[f][y] && grid[f][y][x]) || ' ';
  const wall = (f, x, y) => '# '.includes(cell(f, x, y));
  const solid = (f, x, y) => '# osc'.includes(cell(f, x, y));
  const doorAt = (f, x, y) => DOORS.find(d => d.f === f && d.x === x && d.y === y);
  const room = p => roomOf[[p.f, p.x, p.y]] || (cell(p.f, p.x, p.y) === ',' ? 'Outside' : cell(p.f, p.x, p.y) === '/' ? 'Stairs' : null);

  // ---- Sight. open(door) says whether a door is open. Returns the tiles crossed, or null. Symmetric.
  const upstairs = (s, y) => s.up < 0 ? y <= s.high[0] : y >= s.high[0];   // which side of the change of floor a row is on
  function trace(a, b, floorAt, cross, open) {
    const stop = (x, y) => { const f = floorAt(y); if (wall(f, x, y)) return true; const d = cell(f, x, y) === 'D' && doorAt(f, x, y); return !!d && !open(d); };
    const nx = Math.abs(b.x - a.x), ny = Math.abs(b.y - a.y), sx = Math.sign(b.x - a.x), sy = Math.sign(b.y - a.y);
    let x = a.x, y = a.y, ix = 0, iy = 0; const out = [];
    while (ix < nx || iy < ny) {
      const c = (1 + 2 * ix) * ny - (1 + 2 * iy) * nx, px = x, py = y;
      if (c === 0) { if (stop(x + sx, y) && stop(x, y + sy)) return null; x += sx; y += sy; ix++; iy++; }
      else if (c < 0) { x += sx; ix++; } else { y += sy; iy++; }
      if (cross && !cross(px, py, x, y)) return null;
      if ((ix < nx || iy < ny) && stop(x, y)) return null;
      out.push({ f: floorAt(y), x, y });
    }
    return out;
  }
  function sight(a, b, open) {
    if (a.f === b.f) return trace(a, b, () => a.f, null, open);
    const lo = a.f ? b : a, hi = a.f ? a : b;
    for (const s of STAIRS) {        // between floors only along a flight: the line must change floor on its steps
      if (upstairs(s, lo.y) || !upstairs(s, hi.y)) continue;
      const line = trace(a, b, y => +upstairs(s, y), (px, py, x, y) => upstairs(s, py) === upstairs(s, y) || (s.x.includes(px) && s.x.includes(x)), open);
      if (line) return line;
    }
    return null;
  }
  // 120 degrees ahead, plus the tiles beside you. Looking along a flight works the same way, as the grids line up.
  function inCone(e, p) {
    const dx = p.x - e.x, dy = p.y - e.y; if (dx * dx + dy * dy <= 2) return true;
    const dot = dx * e.fx + dy * e.fy; return dot > 0 && 4 * dot * dot >= (dx * dx + dy * dy) * (e.fx * e.fx + e.fy * e.fy);
  }

  // ---- Steps you can take from a tile: [tile, diagonal?]
  function steps(p) {
    const out = [];
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]]) {
      const x = p.x + dx, y = p.y + dy;
      if (!dx) { const s = STAIRS.find(s => s.x.includes(x) && (p.f ? p.y === s.high[0] && dy === -s.up : p.y === s.low.at(-1) && dy === s.up)); if (s) { out.push([{ f: 1 - p.f, x, y }, false]); continue; } }
      if (solid(p.f, x, y)) continue;
      if (dx && dy && (solid(p.f, x, p.y) || solid(p.f, p.x, y))) continue;
      out.push([{ f: p.f, x, y }, !!(dx && dy)]);
    }
    return out;
  }
  const each = f => { for (let k = 0; k < 2; k++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!solid(k, x, y)) f({ f: k, x, y }); };
  // Which way a door runs, and the tile either side of it
  function sides(d) { const v = wall(d.f, d.x - 1, d.y) && wall(d.f, d.x + 1, d.y); return v ? [{ f: d.f, x: d.x, y: d.y - 1 }, { f: d.f, x: d.x, y: d.y + 1 }] : [{ f: d.f, x: d.x - 1, y: d.y }, { f: d.f, x: d.x + 1, y: d.y }]; }
  // Tiles within 3 m past a door that you cannot see from the tile before it: where an ambush waits
  function blind(d, from, open = () => true) {
    const to = sides(d).find(s => s.x !== from.x || s.y !== from.y), r = room(to), out = [];
    each(p => { if (p.f === d.f && room(p) === r && Math.hypot(p.x - d.x, p.y - d.y) <= 3.2 && !sight(from, p, open)) out.push(p); });
    return out;
  }
  return { W, H, FOOT, ROOMS, DOORS, STAIRS, FURNITURE, SPAWNS, grid, cell, wall, solid, doorAt, room, sight, inCone, steps, each, sides, blind };
})();
if (typeof module !== 'undefined') module.exports = House;

/* Works out the grid, sight lines and steps of a map. No game rules or people here. */
import type { DoorInfo, Furniture, MapData, Pose, Stairs, Tile, Watcher } from './types.ts';

export type GameMap = ReturnType<typeof createMap>;
type OpenTest = (door: DoorInfo) => boolean;

export function createMap(data: MapData) {
  const {
    id,
    W,
    H,
    SHELL,
    ROOMS,
    STAIRS,
    SPAWNS,
    CHANGED,
    WINDOWS = [],
    WATCHERS = [],
    WOUNDED,
    VOID = [],
    CARRY = 1,
    GOALS = [],
    BASEMENT = false,
    THIN = false,
    DRILL = false,
    LENDS = [],
    GAS,
  } = data;
  const MUSIC: Tile | null = data.MUSIC ? { f: data.MUSIC[0], x: data.MUSIC[1], y: data.MUSIC[2] } : null;
  const RELEASE: Tile | null = data.RELEASE ? { f: data.RELEASE[0], x: data.RELEASE[1], y: data.RELEASE[2] } : null;
  const DOORS: DoorInfo[] = data.DOORS.map(([f, x, y, name, kind], id) => ({ id, f, x, y, name, kind }));
  const FURNITURE: Furniture[] = data.FURNITURE.map(([f, kind, x, y, w, h]) => ({
    f,
    kind,
    x,
    y,
    w,
    h,
    hard: data.HARD.includes(kind),
    tall: !!data.TALL?.includes(kind),
  }));

  /** Whether a tile lies within the building on this floor, walls included. */
  const inside = (f: number, x: number, y: number) =>
    SHELL.some(([k, a, b, w, h]) => k === f && x >= a && x < a + w && y >= b && y < b + h);

  // ---- Tiles: '#' wall, '.' floor, ',' outside, 'D' door, 'A' arch, '/' stairs, 'o' open stairwell, 's' light cover, 'c' strong cover, 'T' furniture too tall to see over
  const grid: string[][][] = [0, 1].map((f) =>
    Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (inside(f, x, y) ? '#' : f ? ' ' : ','))),
  );
  const roomOf: Record<string, string> = {};
  const fill = (f: number, x: number, y: number, w: number, h: number, c: string) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[f][j][i] = c;
  };
  for (const [f, name, x, y, w, h] of ROOMS) {
    fill(f, x, y, w, h, '.');
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) roomOf[f + ',' + i + ',' + j] = name;
  }
  for (const [x, y, w, h] of VOID) fill(1, x, y, w, h, 'o');
  for (const o of FURNITURE) fill(o.f, o.x, o.y, o.w, o.h, o.tall ? 'T' : o.hard ? 'c' : 's');
  for (const d of DOORS) grid[d.f][d.y][d.x] = d.kind === 'arch' ? 'A' : 'D';
  for (const s of STAIRS)
    for (const x of s.x) {
      for (const y of s.low) {
        grid[0][y][x] = '/';
        grid[1][y][x] = 'o';
      }
      for (const y of s.high) grid[1][y][x] = '/';
    }
  const cell = (f: number, x: number, y: number) => (grid[f] && grid[f][y] && grid[f][y][x]) || ' ';
  /** Whether this spot is an opening in the upper floor. */
  const hole = (x: number, y: number) => VOID.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);
  const wall = (f: number, x: number, y: number) => '# T'.includes(cell(f, x, y));
  const solid = (f: number, x: number, y: number) => '# oscT'.includes(cell(f, x, y));
  const doorAt = (f: number, x: number, y: number) => DOORS.find((d) => d.f === f && d.x === x && d.y === y);
  const room = (p: Tile): string | null =>
    roomOf[p.f + ',' + p.x + ',' + p.y] ||
    (cell(p.f, p.x, p.y) === ',' ? 'Outside' : cell(p.f, p.x, p.y) === '/' ? 'Stairs' : null);

  // ---- Sight. open(door) says whether a door is open. Returns the tiles crossed, or null. Symmetric.
  const upstairs = (s: Stairs, y: number) => (s.up < 0 ? y <= s.high[0] : y >= s.high[0]); // which side of the change of floor a row is on
  function trace(
    a: Tile,
    b: Tile,
    floorAt: (y: number, x: number) => number,
    cross: ((px: number, py: number, x: number, y: number) => boolean) | null,
    open: OpenTest,
    glass: ((f: number, x: number, y: number) => boolean) | null = null,
  ) {
    const stop = (x: number, y: number) => {
      const f = floorAt(y, x);
      if (glass?.(f, x, y)) return false;
      if (wall(f, x, y)) return true;
      const d = cell(f, x, y) === 'D' && doorAt(f, x, y);
      return !!d && !open(d);
    };
    const nx = Math.abs(b.x - a.x),
      ny = Math.abs(b.y - a.y),
      sx = Math.sign(b.x - a.x),
      sy = Math.sign(b.y - a.y);
    let x = a.x,
      y = a.y,
      ix = 0,
      iy = 0;
    const out: Tile[] = [];
    while (ix < nx || iy < ny) {
      const c = (1 + 2 * ix) * ny - (1 + 2 * iy) * nx,
        px = x,
        py = y;
      if (c === 0) {
        if (stop(x + sx, y) && stop(x, y + sy)) return null;
        x += sx;
        y += sy;
        ix++;
        iy++;
      } else if (c < 0) {
        x += sx;
        ix++;
      } else {
        y += sy;
        iy++;
      }
      if (cross && !cross(px, py, x, y)) return null;
      if ((ix < nx || iy < ny) && stop(x, y)) return null;
      out.push({ f: floorAt(y, x), x, y });
    }
    return out;
  }
  function sight(a: Tile, b: Tile, open: OpenTest) {
    if (a.f === b.f) return trace(a, b, () => a.f, null, open);
    const lo = a.f ? b : a,
      hi = a.f ? a : b;
    for (const s of STAIRS) {
      // between floors only along a flight: the line must change floor on its steps
      if (upstairs(s, lo.y) || !upstairs(s, hi.y)) continue;
      const line = trace(
        a,
        b,
        (y) => +upstairs(s, y),
        (px, py, x, y) => upstairs(s, py) === upstairs(s, y) || (s.x.includes(px) && s.x.includes(x)),
        open,
      );
      if (line) return line;
    }
    // From the edge of an opening down to the floor below it, and back up
    if (hole(lo.x, lo.y))
      return trace(
        a,
        b,
        (y, x) => (hole(x, y) ? 0 : 1),
        (_px, _py, x, y) => hole(x, y) || (x === hi.x && y === hi.y),
        open,
      );
    return null;
  }
  /** What a watcher outside sees: through windows, and through doors when they are open. One who covers a stretch out of
      doors sees what lies in it, unless something tall is in the way. */
  const glass = (f: number, x: number, y: number) =>
    (!inside(f, x, y) && cell(f, x, y) !== 'T') || WINDOWS.some(([k, a, b]) => k === f && a === x && b === y);
  function watched(w: Watcher, p: Tile, open: OpenTest) {
    const dx = p.x - w.x,
      dy = p.y - w.y;
    const [ax, ay, aw, ah] = w.area || [],
      covered = w.area ? p.x >= ax! && p.x < ax! + aw! && p.y >= ay! && p.y < ay! + ah! : inside(p.f, p.x, p.y);
    if (!covered || !w.floors.includes(p.f) || dx * dx + dy * dy > w.range * w.range) return null;
    return trace({ f: p.f, x: w.x, y: w.y }, p, () => p.f, null, open, glass);
  }
  // 120 degrees ahead, plus the tiles beside you. Looking along a flight works the same way, as the grids line up.
  function inCone(e: Pose, p: Tile) {
    const dx = p.x - e.x,
      dy = p.y - e.y;
    if (dx * dx + dy * dy <= 2) return true;
    const dot = dx * e.fx + dy * e.fy;
    return dot > 0 && 4 * dot * dot >= (dx * dx + dy * dy) * (e.fx * e.fx + e.fy * e.fy);
  }

  // A flight of stairs is stepped on and off only at its open end, never over the side
  const overSide = (f: number, x: number, y: number, x2: number, y2: number) => {
    const on = cell(f, x, y) === '/';
    if (on === (cell(f, x2, y2) === '/')) return false;
    const [sx, sy, ox, oy] = on ? [x, y, x2, y2] : [x2, y2, x, y],
      s = STAIRS.find((s) => s.x.includes(sx) && (f ? s.high : s.low).includes(sy))!;
    return !s.x.includes(ox) || oy !== (f ? s.high.at(-1)! + s.up : s.low[0] - s.up);
  };

  // ---- Steps you can take from a tile: [tile, diagonal?]
  function steps(p: Tile) {
    const out: [to: Tile, diagonal: boolean][] = [];
    for (const [dx, dy] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
      [1, -1],
      [1, 1],
      [-1, 1],
      [-1, -1],
    ]) {
      const x = p.x + dx,
        y = p.y + dy;
      if (!dx) {
        const s = STAIRS.find(
          (s) => s.x.includes(x) && (p.f ? p.y === s.high[0] && dy === -s.up : p.y === s.low.at(-1) && dy === s.up),
        );
        if (s) {
          out.push([{ f: 1 - p.f, x, y }, false]);
          continue;
        }
      }
      if (solid(p.f, x, y) || overSide(p.f, p.x, p.y, x, y)) continue;
      if (dx && dy && (solid(p.f, x, p.y) || solid(p.f, p.x, y))) continue;
      out.push([{ f: p.f, x, y }, !!(dx && dy)]);
    }
    return out;
  }
  const each = (f: (p: Tile) => void) => {
    for (let k = 0; k < 2; k++)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!solid(k, x, y)) f({ f: k, x, y });
  };
  // Which way a door runs, and the tile either side of it
  function sides(d: Tile) {
    const v = wall(d.f, d.x - 1, d.y) && wall(d.f, d.x + 1, d.y);
    return v
      ? [
          { f: d.f, x: d.x, y: d.y - 1 },
          { f: d.f, x: d.x, y: d.y + 1 },
        ]
      : [
          { f: d.f, x: d.x - 1, y: d.y },
          { f: d.f, x: d.x + 1, y: d.y },
        ];
  }
  // Tiles within 3 m past a door that you cannot see from the tile before it: where an ambush waits
  function blind(d: Tile, from: Tile, open: OpenTest = () => true) {
    const to = sides(d).find((s) => s.x !== from.x || s.y !== from.y)!,
      r = room(to),
      out: Tile[] = [];
    each((p) => {
      if (
        p.f === d.f &&
        room(p) === r &&
        Math.sqrt((p.x - d.x) ** 2 + (p.y - d.y) ** 2) <= 3.2 &&
        !sight(from, p, open)
      )
        out.push(p);
    });
    return out;
  }
  return {
    id,
    W,
    H,
    SHELL,
    inside,
    ROOMS,
    DOORS,
    STAIRS,
    FURNITURE,
    SPAWNS,
    CHANGED,
    WINDOWS,
    WATCHERS,
    WOUNDED,
    GOALS,
    MUSIC,
    RELEASE,
    THIN,
    DRILL,
    LENDS,
    GAS,
    CARRY,
    VOID,
    BASEMENT,
    hole,
    watched,
    grid,
    cell,
    wall,
    solid,
    doorAt,
    room,
    sight,
    inCone,
    steps,
    each,
    sides,
    blind,
  };
}

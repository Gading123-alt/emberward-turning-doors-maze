import { makeRng, shuffled } from './rng.js';

// A chamber is a braided maze: a perfect maze first, then extra walls
// knocked through so the tide and the wardens create choices, not a
// single forced corridor. Keys sit in far dead ends, the EXIT gate in
// the farthest cell from the start.
export const COLS = 21;
export const ROWS = 15;

export function cellKey(x, y) {
  return x + ',' + y;
}

export function buildChamber(seed) {
  const rng = makeRng(seed);
  const walls = new Set();
  const visited = new Set([cellKey(0, 0)]);
  const stack = [[0, 0]];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // Start with every internal wall standing.
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (x + 1 < COLS) walls.add(cellKey(x, y) + '|' + cellKey(x + 1, y));
      if (y + 1 < ROWS) walls.add(cellKey(x, y) + '|' + cellKey(x, y + 1));
    }
  }
  const wallBetween = (ax, ay, bx, by) =>
    ax < bx || (ax === bx && ay < by)
      ? cellKey(ax, ay) + '|' + cellKey(bx, by)
      : cellKey(bx, by) + '|' + cellKey(ax, ay);
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = shuffled(rng, dirs)
      .map(([dx, dy]) => [x + dx, y + dy])
      .filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS
        && !visited.has(cellKey(nx, ny)));
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [nx, ny] = options[0];
    walls.delete(wallBetween(x, y, nx, ny));
    visited.add(cellKey(nx, ny));
    stack.push([nx, ny]);
  }
  // Braid: remove about a fifth of the remaining walls for loops.
  for (const wall of Array.from(walls)) {
    if (rng() < 0.20) walls.delete(wall);
  }
  const open = (ax, ay, bx, by) => !walls.has(wallBetween(ax, ay, bx, by));
  const distance = bfsDistances(open, 0, ROWS - 1);
  let exit = [COLS - 1, 0];
  let best = -1;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = distance.get(cellKey(x, y)) || 0;
      if (d > best) { best = d; exit = [x, y]; }
    }
  }
  const deadEnds = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const degree = dirs.filter(([dx, dy]) => {
        const nx = x + dx, ny = y + dy;
        return nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && open(x, y, nx, ny);
      }).length;
      if (degree === 1 && !(x === 0 && y === ROWS - 1)
          && !(x === exit[0] && y === exit[1])) {
        deadEnds.push([x, y, distance.get(cellKey(x, y)) || 0]);
      }
    }
  }
  deadEnds.sort((a, b) => b[2] - a[2]);
  const keys = [];
  for (const [x, y] of deadEnds) {
    if (keys.length >= 3) break;
    if (keys.every(([kx, ky]) => Math.abs(kx - x) + Math.abs(ky - y) >= 7)) {
      keys.push([x, y]);
    }
  }
  while (keys.length < 3) keys.push([COLS - 2 - keys.length * 5, ROWS - 2]);
  return {
    seed, walls, open, exit, keys,
    start: [0, ROWS - 1],
    wardenSpawns: [[COLS - 1, ROWS - 1], [Math.floor(COLS / 2), 0]],
  };
}

export function bfsDistances(open, sx, sy) {
  const dist = new Map([[cellKey(sx, sy), 0]]);
  const queue = [[sx, sy]];
  while (queue.length) {
    const [x, y] = queue.shift();
    const d = dist.get(cellKey(x, y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (dist.has(cellKey(nx, ny)) || !open(x, y, nx, ny)) continue;
      dist.set(cellKey(nx, ny), d + 1);
      queue.push([nx, ny]);
    }
  }
  return dist;
}

export function findPath(open, sx, sy, tx, ty) {
  const prev = new Map([[cellKey(sx, sy), null]]);
  const queue = [[sx, sy]];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === tx && y === ty) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (prev.has(cellKey(nx, ny)) || !open(x, y, nx, ny)) continue;
      prev.set(cellKey(nx, ny), [x, y]);
      queue.push([nx, ny]);
    }
  }
  if (!prev.has(cellKey(tx, ty))) return [];
  const path = [];
  let at = [tx, ty];
  while (at) {
    path.unshift(at);
    at = prev.get(cellKey(at[0], at[1]));
  }
  return path;
}

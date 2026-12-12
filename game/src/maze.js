// maze.js — chamber generation: a carved maze, braided with loops so a
// closed turning door reroutes you instead of trapping you, keys placed
// at the ends of long detours, and the exit as far from entry as it gets.

import { makeRng, rngInt, shuffle } from './rng.js';

export const DIRS = [
  { name: 'n', dx: 0, dy: -1, opp: 's' },
  { name: 'e', dx: 1, dy: 0, opp: 'w' },
  { name: 's', dx: 0, dy: 1, opp: 'n' },
  { name: 'w', dx: -1, dy: 0, opp: 'e' },
];
export const DIR_BY_NAME = Object.fromEntries(DIRS.map((d) => [d.name, d]));

export function carveMaze(chamber) {
  const { cols, rows } = chamber;
  const rng = makeRng(chamber.seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, seen: false });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows) ? null : cells[y * cols + x];

  // Recursive-backtracker carve, iterative so big chambers never blow a stack.
  const stack = [at(0, rows - 1)];
  stack[0].seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const n = at(cur.x + d.dx, cur.y + d.dy);
      return n && !n.seen;
    });
    if (!options.length) { stack.pop(); continue; }
    const d = options[rngInt(rng, options.length)];
    const nxt = at(cur.x + d.dx, cur.y + d.dy);
    cur.walls[d.name] = false;
    nxt.walls[d.opp] = false;
    nxt.seen = true;
    stack.push(nxt);
  }

  // Braid: knock extra walls so loops exist. A maze with no loops makes a
  // closed door a hard stop; loops make it a routing decision.
  for (const cell of cells) {
    for (const d of DIRS) {
      const n = at(cell.x + d.dx, cell.y + d.dy);
      if (n && cell.walls[d.name] && rng() < chamber.braid) {
        cell.walls[d.name] = false;
        n.walls[d.opp] = false;
      }
    }
  }

  const start = { x: 0, y: rows - 1 };
  const dist = distancesFrom(cells, cols, rows, start, null);
  let exit = start, best = -1;
  for (const cell of cells) {
    const d = dist[cell.y * cols + cell.x];
    if (d > best) { best = d; exit = { x: cell.x, y: cell.y }; }
  }

  // Keys live at far, spread-out cells: greedy max-min distance from the
  // start, the exit and each other, so collecting them bends the route.
  const anchors = [start, exit];
  const keys = [];
  for (let k = 0; k < chamber.keys; k++) {
    let chosen = null, chosenScore = -1;
    for (const cell of shuffle(rng, cells)) {
      if (anchors.some((a) => a.x === cell.x && a.y === cell.y)) continue;
      let nearest = Infinity;
      for (const a of anchors) {
        const dd = distancesFrom(cells, cols, rows, a, null)[cell.y * cols + cell.x];
        if (dd < nearest) nearest = dd;
      }
      const score = nearest + rng() * 4;
      if (score > chosenScore) { chosenScore = score; chosen = { x: cell.x, y: cell.y }; }
    }
    keys.push(chosen);
    anchors.push(chosen);
  }

  // Turning doors replace internal walls that sit on useful shortcuts:
  // a wall whose two sides are far apart by corridor is a door worth timing.
  const doorCandidates = [];
  for (const cell of cells) {
    for (const d of [DIR_BY_NAME.e, DIR_BY_NAME.s]) {
      const n = at(cell.x + d.dx, cell.y + d.dy);
      if (!n || !cell.walls[d.name]) continue;
      const via = Math.abs(dist[cell.y * cols + cell.x] - dist[n.y * cols + n.x]);
      doorCandidates.push({ x: cell.x, y: cell.y, dir: d.name, via: via + rng() * 6 });
    }
  }
  doorCandidates.sort((a, b) => b.via - a.via);
  const doors = [];
  for (const cand of doorCandidates) {
    if (doors.length >= chamber.doors) break;
    if (doors.some((o) => Math.abs(o.x - cand.x) + Math.abs(o.y - cand.y) < 4)) continue;
    doors.push({ x: cand.x, y: cand.y, dir: cand.dir, open: doors.length % 2 === 0,
                 phase: (doors.length % 3) / 3, warn: 0 });
  }

  // Shrines (checkpoints) on the solution path, a third and two thirds out.
  const solution = findPath(cells, cols, rows, start, exit, null) || [start, exit];
  const shrines = [0.34, 0.67].map((f) => solution[Math.floor(solution.length * f)]);

  // Wardens start far from the entry, spread across the chamber.
  const wardenStarts = [];
  const farCells = cells.filter((c) => dist[c.y * cols + c.x] > best * 0.45)
    .sort((a, b) => dist[b.y * cols + b.x] - dist[a.y * cols + a.x]);
  for (const cell of farCells) {
    if (wardenStarts.length >= chamber.wardens) break;
    if (wardenStarts.some((w) => Math.abs(w.x - cell.x) + Math.abs(w.y - cell.y) < 7)) continue;
    wardenStarts.push({ x: cell.x, y: cell.y });
  }

  return { cols, rows, cells, start, exit, keys, doors, shrines, wardenStarts,
           solutionLength: solution.length, rngSeed: chamber.seed };
}

export function doorBetween(maze, x, y, dirName) {
  const d = DIR_BY_NAME[dirName];
  for (const door of maze.doors) {
    if (door.x === x && door.y === y && door.dir === dirName) return door;
    if (door.x === x + d.dx && door.y === y + d.dy && door.dir === d.opp) return door;
  }
  return null;
}

// Can a runner step from (x,y) in direction dirName right now?
export function canStep(maze, x, y, dirName) {
  const d = DIR_BY_NAME[dirName];
  const nx = x + d.dx, ny = y + d.dy;
  if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) return false;
  const door = doorBetween(maze, x, y, dirName);
  if (door) return door.open;
  return !maze.cells[y * maze.cols + x].walls[dirName];
}

export function distancesFrom(cells, cols, rows, from, maze) {
  const dist = new Array(cols * rows).fill(-1);
  const queue = [from];
  dist[from.y * cols + from.x] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const d of DIRS) {
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (dist[ny * cols + nx] !== -1) continue;
      const open = maze ? canStep(maze, cur.x, cur.y, d.name)
                        : !cells[cur.y * cols + cur.x].walls[d.name];
      if (!open) continue;
      dist[ny * cols + nx] = dist[cur.y * cols + cur.x] + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

export function findPath(cells, cols, rows, from, to, maze) {
  if (from.x === to.x && from.y === to.y) return [{ x: from.x, y: from.y }];
  const prev = new Map();
  const seen = new Set([from.y * cols + from.x]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const d of DIRS) {
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const id = ny * cols + nx;
      if (seen.has(id)) continue;
      const open = maze ? canStep(maze, cur.x, cur.y, d.name)
                        : !cells[cur.y * cols + cur.x].walls[d.name];
      if (!open) continue;
      seen.add(id);
      prev.set(id, cur);
      if (nx === to.x && ny === to.y) {
        const path = [{ x: nx, y: ny }];
        let node = cur;
        while (node) { path.push({ x: node.x, y: node.y }); node = prev.get(node.y * cols + node.x); }
        return path.reverse();
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

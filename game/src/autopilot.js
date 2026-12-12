// autopilot.js — the runner that proves the game plays itself: it routes
// to keys then the exit (respecting closed turning doors), used for the
// attract demo behind the title and to stage honest screenshots.

import { findPath } from './maze.js';

export function nextObjective(state) {
  const { maze } = state;
  let best = null, bestPath = null;
  maze.keys.forEach((key, i) => {
    if (state.keysTaken.has(i)) return;
    const path = findPath(maze.cells, maze.cols, maze.rows,
                          { x: state.player.cx, y: state.player.cy }, key, maze);
    if (path && (!bestPath || path.length < bestPath.length)) { best = key; bestPath = path; }
  });
  if (bestPath) return { target: best, path: bestPath, kind: 'key' };
  const exitPath = findPath(maze.cells, maze.cols, maze.rows,
                            { x: state.player.cx, y: state.player.cy }, maze.exit, maze);
  return { target: maze.exit, path: exitPath, kind: 'exit' };
}

// One steering decision: the direction of the next cell on the route, or
// null when every route is shut behind a closed turning door (wait it out).
export function autopilotDirection(state) {
  const { path } = nextObjective(state);
  if (!path || path.length < 2) return null;
  const next = path[1];
  const dx = next.x - state.player.cx, dy = next.y - state.player.cy;
  if (dx === 1) return 'e';
  if (dx === -1) return 'w';
  if (dy === 1) return 's';
  if (dy === -1) return 'n';
  return null;
}

export function routeTo(state, cell) {
  const { maze } = state;
  return findPath(maze.cells, maze.cols, maze.rows,
                  { x: state.player.cx, y: state.player.cy }, cell, maze);
}

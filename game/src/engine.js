// engine.js — maze carving, the step-counting flood, wardens, autopilot.
'use strict';
function carveMaze(cols, rows, rand) {
  const wall = Array.from({ length: rows }, () => Array(cols).fill(true));
  const stack = [[1, 1]];
  wall[1][1] = false;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const opts = dirs.filter(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      return nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && wall[ny][nx];
    });
    if (!opts.length) { stack.pop(); continue; }
    const [dx, dy] = opts[Math.floor(rand() * opts.length)];
    wall[y + dy / 2][x + dx / 2] = false;
    wall[y + dy][x + dx] = false;
    stack.push([x + dx, y + dy]);
  }
  // Knock out extra walls so the flood has loops to argue about.
  for (let i = 0; i < cols * rows / 14; i++) {
    const x = 1 + Math.floor(rand() * (cols - 2));
    const y = 1 + Math.floor(rand() * (rows - 2));
    if (wall[y][x] && ((wall[y][x - 1] !== wall[y][x + 1]) || (wall[y - 1][x] !== wall[y + 1][x]))) wall[y][x] = false;
  }
  return wall;
}
function bfsPath(wall, sx, sy, tx, ty) {
  const rows = wall.length, cols = wall[0].length;
  const prev = new Map([[sy * cols + sx, -1]]);
  const queue = [[sx, sy]];
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    if (x === tx && y === ty) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, id = ny * cols + nx;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || wall[ny][nx] || prev.has(id)) continue;
      prev.set(id, y * cols + x);
      queue.push([nx, ny]);
    }
  }
  if (!prev.has(ty * cols + tx)) return null;
  const path = [];
  let id = ty * cols + tx;
  while (id !== -1) { path.push([id % cols, Math.floor(id / cols)]); id = prev.get(id); }
  return path.reverse();
}
function newRun(seed) {
  const rand = mulberry(seed);
  const { cols, rows } = TUNING;
  const wall = carveMaze(cols, rows, rand);
  const open = [];
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) if (!wall[y][x]) open.push([x, y]);
  const far = open.filter(([x, y]) => x + y > (cols + rows) * 0.85);
  const exit = far[Math.floor(rand() * far.length)] || [cols - 2, rows - 2];
  const shuffled = open.filter(([x, y]) => x + y > 12 && !(x === exit[0] && y === exit[1]))
    .sort(() => rand() - 0.5);
  const keys = [];
  for (const spot of shuffled) {
    if (keys.length >= TUNING.keysNeeded) break;
    if (keys.every(([kx, ky]) => Math.abs(kx - spot[0]) + Math.abs(ky - spot[1]) > 9)) keys.push(spot);
  }
  const wardens = shuffled.slice(6, 6 + TUNING.wardens).map(([x, y]) => ({ x, y, px: x, py: y }));
  return {
    seed, wall, exit, keys, wardens,
    player: { x: 1, y: 1, px: 1, py: 1 }, steps: 0, seconds: 0,
    keysHeld: 0, floodRow: rows, seen: new Set(), trail: [],
    particles: [], over: false, won: false, chamber: 1, taunt: 0,
  };
}
function revealAround(state) {
  const r = TUNING.revealRadius;
  for (let y = state.player.y - r; y <= state.player.y + r; y++)
    for (let x = state.player.x - r; x <= state.player.x + r; x++)
      if (state.wall[y] && state.wall[y][x] !== undefined) state.seen.add(y * TUNING.cols + x);
}
function stepPlayer(state, dx, dy) {
  if (state.over) return 'over';
  const nx = state.player.x + dx, ny = state.player.y + dy;
  if (state.wall[ny] === undefined || state.wall[ny][nx]) return 'bump';
  state.player.px = state.player.x; state.player.py = state.player.y;
  state.player.x = nx; state.player.y = ny;
  state.steps++;
  state.trail.push([nx, ny]);
  if (state.trail.length > 90) state.trail.shift();
  revealAround(state);
  let event = 'move';
  const ki = state.keys.findIndex(([kx, ky]) => kx === nx && ky === ny);
  if (ki >= 0) { state.keys.splice(ki, 1); state.keysHeld++; event = 'key'; burst(state, nx, ny, '#ffd97a', 26); }
  if (state.steps % TUNING.floodEverySteps === 0 && state.floodRow > 5) {
    state.floodRow--; event = event === 'key' ? 'key' : 'flood';
  }
  if (ny >= state.floodRow) { state.seconds += TUNING.floodPenaltySec; event = 'soaked'; burst(state, nx, ny, '#6fd3ff', 18); }
  for (const w of state.wardens) {
    const path = bfsPath(state.wall, w.x, w.y, nx, ny);
    if (path && path.length > 2 && state.steps % 2 === 0) { w.px = w.x; w.py = w.y; w.x = path[1][0]; w.y = path[1][1]; }
    if (w.x === nx && w.y === ny && !w.spent) {
      w.spent = true;
      if (state.keysHeld > 0 && TUNING.wardenStealsKey) { state.keysHeld--; state.keys.push([state.player.px, state.player.py]); }
      state.seconds += 8; event = 'warden'; burst(state, nx, ny, '#ff7a8a', 30);
    }
  }
  state.chamber = Math.min(CHAMBERS.length, 1 + state.keysHeld + (state.floodRow < TUNING.rows / 2 ? 1 : 0));
  if (nx === state.exit[0] && ny === state.exit[1]) {
    if (state.keysHeld >= TUNING.keysNeeded) { state.over = true; state.won = true; event = 'win'; }
    else event = 'locked';
  }
  return event;
}
function burst(state, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, sp = 0.4 + Math.random() * 2.2;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6, life: 1, color });
  }
}
function autopilotStep(state) {
  const targets = state.keysHeld >= TUNING.keysNeeded || !state.keys.length ? [state.exit] : state.keys;
  let best = null;
  for (const [tx, ty] of targets) {
    const path = bfsPath(state.wall, state.player.x, state.player.y, tx, ty);
    if (path && path.length > 1 && (!best || path.length < best.length)) best = path;
  }
  if (!best) return 'stuck';
  return stepPlayer(state, best[1][0] - state.player.x, best[1][1] - state.player.y);
}

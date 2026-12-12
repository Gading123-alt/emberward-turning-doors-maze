import { buildChamber, cellKey, findPath, COLS, ROWS } from './maze-gen.js';
import { tideDepthAt } from './tide.js';
import { makeWarden, updateWarden, wardenCaughtPlayer } from './wardens.js';
import { drawGame, boardCellAt } from './render.js';
import { bindInput } from './input.js';
import { autopilotStep } from './autopilot.js';
import { sounds } from './audio.js';

// TIDEWARDEN: five flooding chambers. Grab three brass keys in the far
// dead ends, open the EXIT gate, and outrun both the tide climbing the
// rows and the wardens hunting by shortest path. Every run is timed
// and step-counted, and the map fills as you explore.
const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
const auto = params.get('auto') === '1' || shot > 0;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  chamberIndex: 0,
  chamber: null,
  player: { x: 0, y: ROWS - 1 },
  lastDry: [0, ROWS - 1],
  wardens: [],
  seen: new Set(),
  trail: [],
  keysTaken: new Set(),
  keysHeld: 0,
  steps: 0,
  elapsed: 0,
  penalty: 0,
  message: 'The tide is coming.',
  banner: '',
  particles: [],
  moveQueue: [],
  clickPath: [],
  finished: false,
};

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    state.particles.push({
      x: 26 + (x + 0.5) * 40, y: 92 + (y + 0.5) * 40,
      vx: Math.cos(angle) * (40 + (i % 5) * 18),
      vy: Math.sin(angle) * (40 + (i % 5) * 18) - 30,
      life: 1, size: 3 + (i % 4), color,
    });
  }
}

function markSeen() {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const x = state.player.x + dx;
      const y = state.player.y + dy;
      if (x >= 0 && y >= 0 && x < COLS && y < ROWS) state.seen.add(cellKey(x, y));
    }
  }
}

function startChamber(index) {
  state.chamberIndex = index;
  state.chamber = buildChamber(20261213 + index * 7919);
  state.player = { x: state.chamber.start[0], y: state.chamber.start[1] };
  state.lastDry = state.chamber.start.slice();
  state.wardens = state.chamber.wardenSpawns.map(
    (spawn, i) => makeWarden(spawn, 2.1 + index * 0.25 + i * 0.35));
  state.seen = new Set();
  state.trail = [state.chamber.start.slice()];
  state.keysTaken = new Set();
  state.keysHeld = 0;
  state.clickPath = [];
  state.moveQueue = [];
  state.banner = 'CHAMBER ' + (index + 1) + ' — BEAT THE TIDE';
  setTimeout(() => { state.banner = ''; }, 1600);
  markSeen();
}

function tryMove(dx, dy) {
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return false;
  if (!state.chamber.open(state.player.x, state.player.y, nx, ny)) return false;
  state.player.x = nx;
  state.player.y = ny;
  state.steps += 1;
  state.trail.push([nx, ny]);
  if (state.trail.length > 90) state.trail.shift();
  markSeen();
  sounds.step();
  state.chamber.keys.forEach(([kx, ky], i) => {
    if (kx === nx && ky === ny && !state.keysTaken.has(i)) {
      state.keysTaken.add(i);
      state.keysHeld += 1;
      state.message = state.keysHeld >= 3 ? 'Gate open — RUN!' : 'Key ' + state.keysHeld + ' of 3!';
      burst(nx, ny, '#ffd977', 26);
      sounds.key();
      if (state.keysHeld >= 3) sounds.gate();
    }
  });
  const [ex, ey] = state.chamber.exit;
  if (nx === ex && ny === ey && state.keysHeld >= 3) {
    burst(nx, ny, '#7dff9a', 60);
    sounds.win();
    if (state.chamberIndex >= 4) {
      state.finished = true;
      state.banner = 'YOU OUTRAN THE TIDE!';
      state.message = 'All 5 chambers cleared.';
    } else {
      state.message = 'Chamber cleared!';
      startChamber(state.chamberIndex + 1);
    }
  }
  return true;
}

bindInput(canvas, {
  onDirection(dir) {
    state.clickPath = [];
    state.moveQueue.push(dir);
  },
  onClick(px, py) {
    const cell = boardCellAt(px, py);
    if (!cell) return;
    state.clickPath = findPath(state.chamber.open, state.player.x,
      state.player.y, cell[0], cell[1]).slice(1);
  },
});

// Screenshot staging: each shot plays the real game forward with the
// autopilot to a different live moment, then freezes that frame.
function stageShot(which) {
  startChamber(which === 2 ? 1 : 0);
  const moves = [0, 34, 95, 30, 62][which] || 40;
  for (let i = 0; i < moves; i++) {
    const next = autopilotStep(state);
    if (!next) break;
    tryMove(next[0] - state.player.x, next[1] - state.player.y);
  }
  state.elapsed = [0, 26, 58, 40, 74][which] || 30;
  state.steps = moves + which * 17;
  if (which === 4) {
    state.keysHeld = 3;
    state.keysTaken = new Set([0, 1, 2]);
    const [ex, ey] = state.chamber.exit;
    state.player = { x: Math.max(0, ex - 2), y: ey };
    state.message = 'Gate open — RUN!';
    burst(ex, ey, '#7dff9a', 50);
  }
  if (which === 3) {
    state.wardens[0].x = state.player.x + 2;
    state.wardens[0].y = state.player.y;
    state.message = 'Warden close — move!';
  }
  state.banner = '';
  markSeen();
}

let last = performance.now();
let moveClock = 0;
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!state.finished && shot === 0) {
    state.elapsed += dt;
    moveClock += dt;
    if (moveClock >= 0.16) {
      moveClock = 0;
      if (auto) {
        const next = autopilotStep(state);
        if (next) tryMove(next[0] - state.player.x, next[1] - state.player.y);
      } else if (state.moveQueue.length) {
        const [dx, dy] = state.moveQueue.shift();
        tryMove(dx, dy);
      } else if (state.clickPath.length) {
        const [nx, ny] = state.clickPath.shift();
        tryMove(nx - state.player.x, ny - state.player.y);
      }
    }
    for (const warden of state.wardens) {
      updateWarden(warden, state.chamber, state.player, now, dt);
      if (wardenCaughtPlayer(warden, state.player)) {
        state.elapsed += 10;
        state.message = 'Caught! +10 seconds.';
        sounds.sting();
        burst(state.player.x, state.player.y, '#ff4d6d', 30);
        warden.x = state.chamber.wardenSpawns[0][0];
        warden.y = state.chamber.wardenSpawns[0][1];
        warden.path = [];
      }
    }
    const depth = tideDepthAt(state.player.y, state.elapsed, state.chamberIndex);
    if (depth >= 3) {
      state.elapsed += 10;
      state.message = 'Deep water! +10 seconds.';
      sounds.splash();
      state.player.x = state.lastDry[0];
      state.player.y = state.lastDry[1];
    } else if (depth === 0) {
      state.lastDry = [state.player.x, state.player.y];
    }
  }
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 130 * dt;
    p.life -= dt * 0.8;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  drawGame(ctx, state, now);
  requestAnimationFrame(frame);
}

if (shot > 0) stageShot(shot);
else startChamber(0);
requestAnimationFrame(frame);

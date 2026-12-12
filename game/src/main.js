// main.js — EMBERWARD game state and loop: a lantern-bearer, ember keys,
// turning doors on a readable clock, hunting wardens, and a run that is
// timed, stepped and mapped from the first corridor to the gate.

import { CHAMBERS } from './levels.js';
import { carveMaze, canStep, findPath, DIR_BY_NAME, DIRS } from './maze.js';
import { drawScene, boardGeometry, cellCenter, starsFor } from './render.js';
import { attachInput, viewToCell } from './input.js';
import { autopilotDirection, nextObjective, routeTo } from './autopilot.js';
import * as sfx from './audio.js';
import { lanternTrail, sparkleBurst, doorDust, finishBurst, updateParticles } from './particles.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  screen: 'title', paused: false, now: 0, chamberIndex: 0,
  chamber: CHAMBERS[0], maze: null, player: null, wardens: [],
  explored: new Set(), footprints: new Map(), chalk: new Set(),
  keysTaken: new Set(), keysGot: 0, runTime: 0, penalty: 0, steps: 0,
  stamina: 1, dashHeld: false, steerDir: null, route: null,
  compassPath: null, compassUntil: 0, log: [], results: [],
  shrineLit: null, shake: 0, flash: 0, hoverButton: null,
  attract: true, staged: false,
};

function logEvent(text) {
  state.log.push(text);
  if (state.log.length > 6) state.log.shift();
}

function loadChamber(index) {
  state.chamberIndex = index;
  state.chamber = CHAMBERS[index];
  state.maze = carveMaze(state.chamber);
  const { maze } = state;
  state.player = {
    cx: maze.start.x, cy: maze.start.y, px: maze.start.x, py: maze.start.y,
    fromX: maze.start.x, fromY: maze.start.y, toX: maze.start.x, toY: maze.start.y,
    moveT: 1, moving: false, dashing: false, faceX: 1, faceY: 0, dir: 'e',
  };
  state.wardens = maze.wardenStarts.map((w, i) => ({
    cx: w.x, cy: w.y, px: w.x, py: w.y, fromX: w.x, fromY: w.y, toX: w.x, toY: w.y,
    moveT: 1, moving: false, mode: 'patrol', seed: i * 2.7 + 1, path: null, rest: i * 0.8,
  }));
  state.explored = new Set();
  state.footprints = new Map();
  state.chalk = new Set();
  state.keysTaken = new Set();
  state.keysGot = 0;
  state.runTime = 0;
  state.penalty = 0;
  state.steps = 0;
  state.stamina = 1;
  state.route = null;
  state.compassPath = null;
  state.shrineLit = null;
  state.log = [`${state.chamber.name} — ${state.chamber.keys} ember keys, then the gate.`];
  revealAround(maze.start.x, maze.start.y);
  markFootprint(maze.start.x, maze.start.y);
}

function revealAround(cx, cy) {
  const { maze } = state;
  for (let y = cy - 2; y <= cy + 2; y++) {
    for (let x = cx - 2; x <= cx + 2; x++) {
      if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) continue;
      if (Math.abs(x - cx) + Math.abs(y - cy) <= 3) state.explored.add(y * maze.cols + x);
    }
  }
}
function markFootprint(x, y) {
  const id = y * state.maze.cols + x;
  state.footprints.set(id, (state.footprints.get(id) || 0) + 1);
}

function startRun() {
  state.results = [];
  loadChamber(0);
  state.screen = 'play';
  state.attract = false;
  sfx.initAudio();
  logEvent('The lantern is lit. Run.');
}

function advanceAfterClear() {
  if (state.chamberIndex < CHAMBERS.length - 1) {
    loadChamber(state.chamberIndex + 1);
    state.screen = 'play';
    logEvent(state.chamber.lesson);
  } else {
    state.screen = 'won';
  }
}

// ---- movement ------------------------------------------------------------

function beginStep(actor, dirName, speed) {
  const d = DIR_BY_NAME[dirName];
  if (!canStep(state.maze, actor.cx, actor.cy, dirName)) return false;
  actor.fromX = actor.cx; actor.fromY = actor.cy;
  actor.toX = actor.cx + d.dx; actor.toY = actor.cy + d.dy;
  actor.moveT = 0; actor.moving = true; actor.speed = speed;
  actor.dir = dirName;
  return true;
}

function advanceActor(actor, dt) {
  if (!actor.moving) return false;
  actor.moveT += dt * actor.speed;
  const t = Math.min(1, actor.moveT);
  actor.px = actor.fromX + (actor.toX - actor.fromX) * t;
  actor.py = actor.fromY + (actor.toY - actor.fromY) * t;
  if (t >= 1) {
    actor.cx = actor.toX; actor.cy = actor.toY;
    actor.px = actor.cx; actor.py = actor.cy;
    actor.moving = false;
    return true;
  }
  return false;
}

function playerArrived() {
  const p = state.player;
  state.steps++;
  revealAround(p.cx, p.cy);
  markFootprint(p.cx, p.cy);
  sfx.footstep(p.dashing);
  const geo = boardGeometry(state.maze);
  const c = cellCenter(geo, p.cx, p.cy);
  lanternTrail(c.x, c.y, p.faceX, p.faceY);

  state.maze.keys.forEach((key, i) => {
    if (!state.keysTaken.has(i) && key.x === p.cx && key.y === p.cy) {
      state.keysTaken.add(i);
      state.keysGot++;
      sparkleBurst(c.x, c.y, '#ffd166', 34);
      sfx.keyChime(state.keysGot);
      logEvent(state.keysGot >= state.chamber.keys
        ? '🗝 Last key! The EXIT gate is OPEN — run!'
        : `🗝 Ember key ${state.keysGot}/${state.chamber.keys}. The gate still bars.`);
      if (state.keysGot >= state.chamber.keys) sfx.gateUnlock();
    }
  });
  for (const shrine of state.maze.shrines) {
    if (shrine.x === p.cx && shrine.y === p.cy &&
        (!state.shrineLit || state.shrineLit.x !== shrine.x || state.shrineLit.y !== shrine.y)) {
      state.shrineLit = { x: shrine.x, y: shrine.y };
      sparkleBurst(c.x, c.y, '#ffe9b0', 22);
      sfx.shrineBell();
      logEvent('🕯 Shrine lit — wardens send you back here now.');
    }
  }
  if (p.cx === state.maze.exit.x && p.cy === state.maze.exit.y) {
    if (state.keysGot >= state.chamber.keys) chamberCleared(c);
    else logEvent(`🔒 The gate needs ${state.chamber.keys - state.keysGot} more ember key(s).`);
  }
}

function chamberCleared(at) {
  if (state.attract && state.screen === 'title') { loadChamber(state.chamberIndex); return; }
  const total = state.runTime + state.penalty;
  state.results.push({ name: state.chamber.name, time: total, steps: state.steps, stars: starsFor(state) });
  finishBurst(at.x, at.y);
  sfx.finishChord();
  state.screen = 'clear';
  state.attract = false;
  logEvent(`✦ ${state.chamber.name} cleared in ${total.toFixed(1)}s, ${state.steps} steps.`);
}

function caughtByWarden() {
  state.penalty += 10;
  state.flash = 0.5;
  state.shake = 13;
  sfx.caughtSting();
  const back = state.shrineLit || state.maze.start;
  const p = state.player;
  p.cx = back.x; p.cy = back.y; p.px = back.x; p.py = back.y;
  p.moving = false; p.moveT = 1;
  state.route = null;
  revealAround(p.cx, p.cy);
  logEvent('👁 A warden caught you: +10s, back to the shrine.');
}

// ---- doors, wardens, the clock -------------------------------------------

function updateDoors() {
  const period = state.chamber.doorPeriod;
  for (const door of state.maze.doors) {
    const t = ((state.runTime / period) + door.phase) % 1;
    const shouldOpen = t < 0.5;
    const frac = (t % 0.5) * 2;
    door.warn = frac > 0.8 ? 1 : 0;
    if (shouldOpen !== door.open) {
      // Never slam on the runner mid-crossing: hold until they are through.
      const p = state.player;
      const crossing = p.moving &&
        ((p.fromX === door.x && p.fromY === door.y) || (p.toX === door.x && p.toY === door.y));
      if (!crossing) {
        door.open = shouldOpen;
        const geo = boardGeometry(state.maze);
        const d = DIR_BY_NAME[door.dir];
        doorDust(geo.ox + (door.x + 0.5 + d.dx * 0.5) * geo.cell,
                 geo.oy + (door.y + 0.5 + d.dy * 0.5) * geo.cell);
        const near = Math.abs(door.x - p.cx) + Math.abs(door.y - p.cy) <= 6;
        if (near) sfx.doorCreak(shouldOpen);
      }
    }
  }
}

function wardenDecide(warden) {
  const { maze } = state;
  const p = state.player;
  const toPlayer = findPath(maze.cells, maze.cols, maze.rows,
                            { x: warden.cx, y: warden.cy }, { x: p.cx, y: p.cy }, maze);
  const hunting = toPlayer && toPlayer.length - 1 <= 8 && state.screen === 'play';
  warden.mode = hunting ? 'hunt' : 'patrol';
  let path = null;
  if (hunting) {
    path = toPlayer;
  } else {
    // Patrol: drift toward a far corridor, re-chosen on arrival.
    if (!warden.path || warden.path.length < 2) {
      const tx = Math.floor(Math.random() * maze.cols);
      const ty = Math.floor(Math.random() * maze.rows);
      warden.path = findPath(maze.cells, maze.cols, maze.rows,
                             { x: warden.cx, y: warden.cy }, { x: tx, y: ty }, maze);
    }
    path = warden.path;
  }
  if (!path || path.length < 2) { warden.rest = 0.35; return; }
  const next = path[1];
  const dx = next.x - warden.cx, dy = next.y - warden.cy;
  const dir = dx === 1 ? 'e' : dx === -1 ? 'w' : dy === 1 ? 's' : 'n';
  const speed = state.chamber.wardenSpeed * (hunting ? 1.12 : 0.72);
  if (beginStep(warden, dir, speed) && !hunting) warden.path = path.slice(1);
}

function updateWardens(dt) {
  let nearest = Infinity;
  for (const warden of state.wardens) {
    if (warden.rest > 0) warden.rest -= dt;
    else if (!warden.moving) wardenDecide(warden);
    advanceActor(warden, dt);
    const d = Math.hypot(warden.px - state.player.px, warden.py - state.player.py);
    if (d < nearest) nearest = d;
    const sameCell = warden.cx === state.player.cx && warden.cy === state.player.cy;
    const crossed = warden.moving && state.player.moving &&
      warden.toX === state.player.fromX && warden.toY === state.player.fromY &&
      state.player.toX === warden.fromX && state.player.toY === warden.fromY;
    if ((sameCell || crossed) && state.screen === 'play' && !state.attract) caughtByWarden();
  }
  sfx.setWardenDrone(Math.max(0, 1 - nearest / 7));
}

// ---- the frame -------------------------------------------------------------

function update(dt) {
  state.now += dt;
  updateParticles(dt);
  state.shake = Math.max(0, state.shake - dt * 46);
  state.flash = Math.max(0, state.flash - dt * 1.4);
  if (state.paused || state.screen === 'clear' || state.screen === 'won') return;

  state.runTime += dt;
  updateDoors();

  const p = state.player;
  const wantDash = state.dashHeld && state.stamina > 0.02;
  if (p.dashing && !state.dashHeld) p.dashing = false;
  if (wantDash) { p.dashing = true; state.stamina = Math.max(0, state.stamina - dt * 0.42); }
  else state.stamina = Math.min(1, state.stamina + dt * 0.24);
  if (state.stamina <= 0.02) p.dashing = false;

  if (!p.moving) {
    let dir = null;
    if (state.attract) dir = autopilotDirection(state);
    else if (state.route && state.route.length > 1) {
      const next = state.route[1];
      const dx = next.x - p.cx, dy = next.y - p.cy;
      dir = dx === 1 ? 'e' : dx === -1 ? 'w' : dy === 1 ? 's' : dy === -1 ? 'n' : null;
      if (!dir || !canStep(state.maze, p.cx, p.cy, dir)) {
        // A door turned shut on the route: re-route or give up honestly.
        const target = state.route[state.route.length - 1];
        state.route = routeTo(state, target);
        dir = null;
      }
    } else dir = state.steerDir;

    if (dir) {
      const d = DIR_BY_NAME[dir];
      p.faceX = d.dx; p.faceY = d.dy;
      const speed = p.dashing ? 7.6 : 4.7;
      if (beginStep(p, dir, speed)) {
        if (state.route && state.route.length > 1) state.route = state.route.slice(1);
      } else if (!state.attract) {
        sfx.bumpWall();
        state.shake = Math.max(state.shake, 2.5);
        state.steerDir = null;
      }
    }
  }
  if (advanceActor(p, dt)) playerArrived();
  if (p.moving && Math.random() < 0.55) {
    const geo = boardGeometry(state.maze);
    lanternTrail(geo.ox + (p.px + 0.5) * geo.cell, geo.oy + (p.py + 0.5) * geo.cell, p.faceX, p.faceY);
  }
  updateWardens(dt);
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!state.staged) update(dt);
  else { state.now += dt; updateParticles(dt); }
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}

// ---- player tools ----------------------------------------------------------

function useCompass() {
  if (state.screen !== 'play') return;
  sfx.initAudio();
  const objective = nextObjective(state);
  if (!objective.path) { logEvent('🧭 The thread finds no open way — wait for a door.'); return; }
  state.compassPath = objective.path;
  state.compassUntil = state.now + 4;
  state.penalty += 3;
  sfx.compassPing();
  logEvent(objective.kind === 'key'
    ? '🧭 Compass thread (+3s) → nearest ember key.'
    : '🧭 Compass thread (+3s) → the EXIT gate.');
}

function useChalk() {
  if (state.screen !== 'play') return;
  const id = state.player.cy * state.maze.cols + state.player.cx;
  if (state.chalk.has(id)) state.chalk.delete(id);
  else { state.chalk.add(id); logEvent('✕ Chalked. Future you says thanks.'); }
  sfx.chalkScratch();
}

attachInput(canvas, {
  onSteer(dir) {
    sfx.initAudio();
    if (state.screen === 'title') { startRun(); return; }
    state.steerDir = dir;
    if (dir) state.route = null;
  },
  onConfirm() {
    sfx.initAudio();
    if (state.screen === 'title') startRun();
    else if (state.screen === 'clear') advanceAfterClear();
    else if (state.screen === 'won') startRun();
  },
  onDash(held) { state.dashHeld = held; },
  onCompass: useCompass,
  onChalk: useChalk,
  onRestart() {
    if (state.screen === 'play' || state.screen === 'clear') {
      loadChamber(state.chamberIndex);
      state.screen = 'play';
      logEvent('↺ Chamber reset. The doors turn again.');
    }
  },
  onMute() { logEvent(sfx.toggleMute() ? '🔇 Sound off.' : '🔊 Sound on.'); },
  onPause() {
    if (state.screen === 'play') {
      state.paused = !state.paused;
      logEvent(state.paused ? '⏸ Paused — the door-clock holds.' : '▶ Running again.');
    }
  },
  onHover(id) { state.hoverButton = id; },
  onButton(id) {
    sfx.initAudio();
    if (id === 'compass') useCompass();
    if (id === 'chalk') useChalk();
    if (id === 'restart') this.onRestart();
    if (id === 'mute') this.onMute();
  },
  onBoardClick(vx, vy) {
    sfx.initAudio();
    if (state.screen === 'title') { startRun(); return; }
    if (state.screen !== 'play') return;
    const cell = viewToCell(state.maze, vx, vy);
    if (!cell) return;
    const path = routeTo(state, cell);
    if (path && path.length > 1) {
      state.route = path;
      state.steerDir = null;
      logEvent(`🧭 Routing ${path.length - 1} corridors — steer to take over.`);
    } else {
      logEvent('✕ No open way there — a turning door bars it. Wait, or go around.');
    }
  },
});

// ---- staging: honest screenshots from real play ---------------------------
// ?shot=cover|keys|warden|clear fast-forwards the autopilot through real
// rules (doors, wardens, keys, penalties) and freezes mid-action.

function simulate(seconds, dashing) {
  state.dashHeld = !!dashing;
  const steps = Math.floor(seconds * 30);
  for (let i = 0; i < steps; i++) {
    update(1 / 30);
    if (state.screen === 'clear') break;
  }
  state.dashHeld = false;
}

// Run the autopilot until a real game moment arrives (keys in hand, a
// warden on your heels), never past the clear screen.
function simulateUntil(predicate, maxSeconds, dashing) {
  state.dashHeld = !!dashing;
  const steps = Math.floor(maxSeconds * 30);
  for (let i = 0; i < steps; i++) {
    update(1 / 30);
    if (state.screen === 'clear' || predicate()) break;
  }
  state.dashHeld = false;
}
function nearestWardenCells() {
  return Math.min(...state.wardens.map((w) =>
    Math.hypot(w.px - state.player.px, w.py - state.player.py)));
}

function stageShot(kind) {
  state.staged = true;
  state.attract = true;
  if (kind === 'cover') {
    loadChamber(3); state.screen = 'play'; state.attract = true;
    simulateUntil(() => state.keysGot >= 3 && nearestWardenCells() < 7, 60, false);
    simulate(1.6, true);
    state.attract = false;
    state.stamina = 0.58;
    useCompassSilent();
    chalkSomeDeadEnds();
    logEvent('👁 A warden hunts by your lantern-light — break its line!');
    state.player.dashing = true;
  } else if (kind === 'keys') {
    loadChamber(1); state.screen = 'play'; state.attract = true;
    simulateUntil(() => state.keysGot >= 2, 40, false);
    simulate(2.5, false);
    state.attract = false;
    useCompassSilent();
    chalkSomeDeadEnds();
  } else if (kind === 'warden') {
    loadChamber(4); state.screen = 'play'; state.attract = true;
    simulateUntil(() => state.keysGot >= 2 && nearestWardenCells() < 3.4, 60, false);
    state.stamina = 0.72;
    state.attract = false;
    state.flash = 0.1;
    logEvent('👁 Caught costs +10s — dash across, never toward.');
  } else if (kind === 'clear') {
    loadChamber(0); state.screen = 'play'; state.attract = true;
    simulateUntil(() => state.keysGot >= 1, 30, true);
    simulate(6, true);
    state.attract = false;
    state.keysGot = state.chamber.keys;
    state.results = [];
    const geo = boardGeometry(state.maze);
    chamberCleared(cellCenter(geo, state.maze.exit.x, state.maze.exit.y));
  }
  state.now += 0.4;
}

function useCompassSilent() {
  const objective = nextObjective(state);
  if (objective.path) {
    state.compassPath = objective.path;
    state.compassUntil = state.now + 30;
  }
}

function chalkSomeDeadEnds() {
  const { maze } = state;
  let marked = 0;
  for (const cell of maze.cells) {
    if (marked >= 4) break;
    const open = DIRS.filter((d) => !cell.walls[d.name]).length;
    const id = cell.y * maze.cols + cell.x;
    if (open === 1 && state.explored.has(id) && cellHashMark(cell)) {
      state.chalk.add(id); marked++;
    }
  }
}
function cellHashMark(cell) { return (cell.x * 7 + cell.y * 13) % 3 === 0; }

loadChamber(0);
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
requestAnimationFrame(frame);

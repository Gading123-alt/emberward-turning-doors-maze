import { COLS, ROWS, cellKey } from './maze-gen.js';
import { tideRowAt } from './tide.js';

// Layout: HUD strip on top, the chamber large on the left, and a
// right rail with the filling map, keys, tide gauge and objective.
// Everything is drawn big enough to read at thumbnail size.
export const VIEW = { width: 1280, height: 720, hud: 74 };
const BOARD = { x: 26, y: 92, cell: 40 };
BOARD.w = COLS * BOARD.cell;
BOARD.h = ROWS * BOARD.cell;
const RAIL_X = BOARD.x + BOARD.w + 24;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function cellCenter(x, y) {
  return [BOARD.x + (x + 0.5) * BOARD.cell, BOARD.y + (y + 0.5) * BOARD.cell];
}

export function boardCellAt(px, py) {
  const x = Math.floor((px - BOARD.x) / BOARD.cell);
  const y = Math.floor((py - BOARD.y) / BOARD.cell);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return [x, y];
}

function drawHud(ctx, state) {
  ctx.fillStyle = '#062636';
  ctx.fillRect(0, 0, VIEW.width, VIEW.hud);
  ctx.fillStyle = '#ffd977';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('TIDEWARDEN', 26, 50);
  ctx.fillStyle = '#cfe8f5';
  ctx.font = 'bold 30px Georgia, serif';
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60).toString().padStart(2, '0');
  ctx.fillText('TIME ' + mins + ':' + secs, 430, 50);
  ctx.fillText('STEPS ' + state.steps, 700, 50);
  ctx.fillText('CHAMBER ' + (state.chamberIndex + 1) + '/5', 950, 50);
}

function drawFloorAndTide(ctx, state, now) {
  const tideRow = tideRowAt(state.elapsed, state.chamberIndex);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const px = BOARD.x + x * BOARD.cell;
      const py = BOARD.y + y * BOARD.cell;
      const seen = state.seen.has(cellKey(x, y));
      ctx.fillStyle = seen ? ((x + y) % 2 ? '#0d3a4d' : '#0a3142') : '#051c28';
      ctx.fillRect(px, py, BOARD.cell, BOARD.cell);
      if (y >= tideRow) {
        const depth = Math.min(3, y - tideRow + 1);
        ctx.fillStyle = 'rgba(24, 144, 196,' + (0.35 + depth * 0.18) + ')';
        ctx.fillRect(px, py, BOARD.cell, BOARD.cell);
        ctx.strokeStyle = 'rgba(190, 240, 255, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const wave = Math.sin(now * 3 + x * 1.3) * 3;
        ctx.moveTo(px + 3, py + 10 + wave);
        ctx.quadraticCurveTo(px + BOARD.cell / 2, py + 4 + wave,
          px + BOARD.cell - 3, py + 10 + wave);
        ctx.stroke();
      }
    }
  }
  // Player trail: the route you actually ran, glowing behind you.
  ctx.strokeStyle = 'rgba(255, 217, 119, 0.55)';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  state.trail.forEach(([x, y], i) => {
    const [cx, cy] = cellCenter(x, y);
    if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
  });
  ctx.stroke();
}

function drawWalls(ctx, state) {
  ctx.strokeStyle = '#d7e6ee';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(120, 210, 255, 0.55)';
  ctx.shadowBlur = 6;
  for (const wall of state.chamber.walls) {
    const [a, b] = wall.split('|');
    const [ax, ay] = a.split(',').map(Number);
    const [bx, by] = b.split(',').map(Number);
    ctx.beginPath();
    if (ax === bx) {
      const y = BOARD.y + Math.max(ay, by) * BOARD.cell;
      ctx.moveTo(BOARD.x + ax * BOARD.cell, y);
      ctx.lineTo(BOARD.x + (ax + 1) * BOARD.cell, y);
    } else {
      const x = BOARD.x + Math.max(ax, bx) * BOARD.cell;
      ctx.moveTo(x, BOARD.y + ay * BOARD.cell);
      ctx.lineTo(x, BOARD.y + (ay + 1) * BOARD.cell);
    }
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffd977';
  ctx.lineWidth = 9;
  ctx.strokeRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h);
}

function drawKey(ctx, x, y, now, scale) {
  const [cx, cy] = cellCenter(x, y);
  const bob = Math.sin(now * 4 + x) * 3;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(scale, scale);
  ctx.shadowColor = '#ffd977';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = '#ffd977';
  ctx.fillStyle = '#ffd977';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(-8, 0, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(16, 0);
  ctx.stroke();
  ctx.fillRect(10, 0, 5, 9);
  ctx.fillRect(16, 0, 5, 12);
  ctx.restore();
}

function drawExit(ctx, state, now) {
  const [ex, ey] = state.chamber.exit;
  const px = BOARD.x + ex * BOARD.cell;
  const py = BOARD.y + ey * BOARD.cell;
  const openGate = state.keysHeld >= 3;
  const pulse = 0.65 + Math.sin(now * 5) * 0.25;
  ctx.save();
  ctx.shadowColor = openGate ? '#7dff9a' : '#ff9a5c';
  ctx.shadowBlur = 26;
  ctx.fillStyle = openGate ? 'rgba(46, 204, 113,' + pulse + ')' : 'rgba(231, 126, 34, 0.9)';
  roundRect(ctx, px + 3, py + 3, BOARD.cell - 6, BOARD.cell - 6, 8);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#062636';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(openGate ? 'EXIT' : 'LOCK', px + BOARD.cell / 2, py + 25);
}

function drawRunner(ctx, state, now) {
  const [cx, cy] = cellCenter(state.player.x, state.player.y);
  const bounce = Math.abs(Math.sin(now * 10)) * 4;
  ctx.save();
  ctx.translate(cx, cy - bounce);
  ctx.shadowColor = '#ffd977';
  ctx.shadowBlur = 20;
  ctx.fillStyle = '#ffd977';
  ctx.beginPath();
  ctx.arc(0, -6, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e4572e';
  roundRect(ctx, -10, 3, 20, 15, 6);
  ctx.fill();
  ctx.fillStyle = '#062636';
  ctx.beginPath();
  ctx.arc(-4, -8, 2.2, 0, Math.PI * 2);
  ctx.arc(4, -8, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWarden(ctx, warden, now) {
  const [cx, cy] = cellCenter(warden.x, warden.y);
  ctx.save();
  ctx.translate(cx, cy + Math.sin(now * 6 + warden.x) * 2);
  ctx.shadowColor = '#ff4d6d';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#5b1030';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ff4d6d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ff4d6d';
  ctx.beginPath();
  ctx.arc(-6, -3, 3.4, 0, Math.PI * 2);
  ctx.arc(6, -3, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd977';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-12, -13);
  ctx.lineTo(-18, -24);
  ctx.moveTo(12, -13);
  ctx.lineTo(18, -24);
  ctx.stroke();
  ctx.restore();
}

function drawRail(ctx, state) {
  const railW = VIEW.width - RAIL_X - 22;
  ctx.fillStyle = '#062636';
  roundRect(ctx, RAIL_X, BOARD.y, railW, BOARD.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#1d5b78';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffd977';
  ctx.font = 'bold 25px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('MAP FILLS AS YOU RUN', RAIL_X + 16, BOARD.y + 36);
  const mapCell = Math.floor((railW - 32) / COLS);
  const mapX = RAIL_X + 16;
  const mapY = BOARD.y + 52;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const seen = state.seen.has(cellKey(x, y));
      ctx.fillStyle = seen ? '#2ea6c4' : '#0a3142';
      if (x === state.chamber.exit[0] && y === state.chamber.exit[1]) {
        ctx.fillStyle = state.keysHeld >= 3 ? '#7dff9a' : '#ff9a5c';
      }
      if (x === state.player.x && y === state.player.y) ctx.fillStyle = '#ffd977';
      ctx.fillRect(mapX + x * mapCell, mapY + y * mapCell, mapCell - 1, mapCell - 1);
    }
  }
  const explored = Math.round(100 * state.seen.size / (COLS * ROWS));
  let ly = mapY + ROWS * mapCell + 42;
  ctx.fillStyle = '#cfe8f5';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('EXPLORED ' + explored + '%', RAIL_X + 16, ly);
  ly += 48;
  ctx.fillStyle = '#ffd977';
  ctx.fillText('BRASS KEYS  ' + state.keysHeld + ' / 3', RAIL_X + 16, ly);
  ly += 50;
  ctx.fillStyle = '#9fd3e8';
  ctx.font = 'bold 23px Georgia, serif';
  const lines = state.keysHeld >= 3
    ? ['GATE OPEN!', 'Run to the green', 'EXIT before the', 'tide takes all.']
    : ['Find 3 brass keys', 'in far dead ends.', 'Wardens hunt by', 'shortest path: a', 'catch costs +10s.'];
  for (const line of lines) {
    ctx.fillText(line, RAIL_X + 16, ly);
    ly += 29;
  }
  ly += 8;
  ctx.fillStyle = '#ff9a5c';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(state.message, RAIL_X + 16, ly);
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawGame(ctx, state, now) {
  ctx.fillStyle = '#04121d';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawHud(ctx, state);
  drawFloorAndTide(ctx, state, now);
  drawExit(ctx, state, now);
  state.chamber.keys.forEach(([x, y], i) => {
    if (!state.keysTaken.has(i)) drawKey(ctx, x, y, now, 1);
  });
  drawWalls(ctx, state);
  for (const warden of state.wardens) drawWarden(ctx, warden, now);
  drawRunner(ctx, state, now);
  drawParticles(ctx, state);
  drawRail(ctx, state);
  if (state.banner) {
    ctx.fillStyle = 'rgba(4, 18, 29, 0.72)';
    ctx.fillRect(0, 300, VIEW.width, 120);
    ctx.fillStyle = '#ffd977';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.banner, VIEW.width / 2, 378);
  }
}

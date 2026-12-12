// render.js — everything the runner sees: the stone chamber with its
// turning doors and torches, the lantern-bearer and the wardens, and the
// side panel where the map fills in as you walk and the run is counted.

import { cellHash } from './rng.js';
import { DIR_BY_NAME } from './maze.js';
import { drawParticles } from './particles.js';
import { RULES_TEXT } from './levels.js';

export const VIEW = { w: 1280, h: 640 };
export const BOARD = { x: 20, y: 70, w: 876, h: 546 };
export const PANEL = { x: 912, y: 70, w: 348, h: 546 };
export const BUTTONS = [
  { id: 'compass', label: 'Q  COMPASS  +3s', x: 928, y: 536, w: 150, h: 34 },
  { id: 'chalk', label: 'C  CHALK', x: 1090, y: 536, w: 110, h: 34 },
  { id: 'restart', label: 'R  RESTART', x: 928, y: 576, w: 150, h: 34 },
  { id: 'mute', label: 'M  SOUND', x: 1090, y: 576, w: 110, h: 34 },
];

export function boardGeometry(maze) {
  const cell = Math.min(BOARD.w / maze.cols, BOARD.h / maze.rows);
  const w = cell * maze.cols, h = cell * maze.rows;
  return { cell, ox: BOARD.x + (BOARD.w - w) / 2, oy: BOARD.y + (BOARD.h - h) / 2, w, h };
}
export function cellCenter(geo, x, y) {
  return { x: geo.ox + (x + 0.5) * geo.cell, y: geo.oy + (y + 0.5) * geo.cell };
}
export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawScene(ctx, state) {
  const { chamber, maze } = state;
  const pal = chamber.palette;
  const geo = boardGeometry(maze);
  const now = state.now;

  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, '#141830'); bg.addColorStop(1, '#0a0c18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawStars(ctx, now);
  drawHeader(ctx, state);

  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawChamberFloor(ctx, state, geo);
  drawFootprintsAndChalk(ctx, state, geo);
  drawShrines(ctx, state, geo, now);
  drawKeys(ctx, state, geo, now);
  drawCompassThread(ctx, state, geo, now);
  drawWalls(ctx, state, geo, now);
  drawTurningDoors(ctx, state, geo, now);
  drawExitGate(ctx, state, geo, now);
  drawTorches(ctx, state, geo, now);
  for (const warden of state.wardens) drawWarden(ctx, state, geo, warden, now);
  drawLanternBearer(ctx, state, geo, now);
  drawParticles(ctx);
  drawLanternGlow(ctx, state, geo);
  ctx.restore();

  drawPanel(ctx, state, now);
  if (state.screen === 'title') drawTitleOverlay(ctx, state, now);
  if (state.screen === 'clear') drawClearOverlay(ctx, state, now);
  if (state.screen === 'won') drawWonOverlay(ctx, state, now);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,70,60,${Math.min(0.34, state.flash)})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
}

function drawStars(ctx, now) {
  for (let i = 0; i < 90; i++) {
    const x = cellHash(i, 7, 3) * VIEW.w;
    const y = cellHash(i, 11, 5) * 64;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(now * 0.7 + i));
    ctx.fillStyle = '#cdd6ff';
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
}

function drawHeader(ctx, state) {
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 34px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMBERWARD', 22, 34);
  ctx.fillStyle = '#e8e4ff';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText('the maze turns its doors while you run', 268, 36);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffb454';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText(state.chamber.name, 1258, 26);
  ctx.fillStyle = '#9aa3c7';
  ctx.font = '14px Georgia, serif';
  ctx.fillText(state.chamber.lesson, 1258, 48);
  ctx.textAlign = 'left';
}

function drawChamberFloor(ctx, state, geo) {
  const { maze, chamber } = state;
  const pal = chamber.palette;
  ctx.fillStyle = '#05060d';
  roundRect(ctx, geo.ox - 12, geo.oy - 12, geo.w + 24, geo.h + 24, 14);
  ctx.fill();
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const px = geo.ox + x * geo.cell, py = geo.oy + y * geo.cell;
      ctx.fillStyle = (x + y) % 2 ? pal.floorA : pal.floorB;
      ctx.fillRect(px, py, geo.cell + 0.5, geo.cell + 0.5);
      const h = cellHash(x, y, maze.rngSeed);
      if (h > 0.82) { // a cracked flagstone
        ctx.strokeStyle = 'rgba(0,0,0,.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + geo.cell * h * 0.7, py + 3);
        ctx.lineTo(px + geo.cell * 0.5, py + geo.cell * 0.55);
        ctx.lineTo(px + geo.cell * 0.78, py + geo.cell - 3);
        ctx.stroke();
      }
      if (h < 0.10) { // moss creeping in a corner
        ctx.fillStyle = pal.moss;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(px + geo.cell * 0.18, py + geo.cell * 0.85, geo.cell * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (state.explored.has(y * maze.cols + x)) {
        ctx.fillStyle = 'rgba(255,180,84,.10)';
        ctx.fillRect(px, py, geo.cell, geo.cell);
      }
    }
  }
}

function drawFootprintsAndChalk(ctx, state, geo) {
  const { maze } = state;
  for (const [id, count] of state.footprints) {
    const x = id % maze.cols, y = Math.floor(id / maze.cols);
    const c = cellCenter(geo, x, y);
    ctx.fillStyle = count > 2 ? 'rgba(255,120,90,.75)' : 'rgba(255,214,150,.55)';
    ctx.beginPath();
    ctx.arc(c.x - 3, c.y + 4, 2.1, 0, Math.PI * 2);
    ctx.arc(c.x + 3, c.y - 2, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,.82)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const id of state.chalk) {
    const x = id % maze.cols, y = Math.floor(id / maze.cols);
    const c = cellCenter(geo, x, y);
    const r = geo.cell * 0.19;
    ctx.beginPath();
    ctx.moveTo(c.x - r, c.y - r); ctx.lineTo(c.x + r, c.y + r);
    ctx.moveTo(c.x + r, c.y - r); ctx.lineTo(c.x - r, c.y + r);
    ctx.stroke();
  }
}

function drawShrines(ctx, state, geo, now) {
  for (const shrine of state.maze.shrines) {
    const c = cellCenter(geo, shrine.x, shrine.y);
    const lit = state.shrineLit && state.shrineLit.x === shrine.x && state.shrineLit.y === shrine.y;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.fillStyle = lit ? '#ffe9b0' : '#8d94b8';
    ctx.beginPath(); // a little standing stone with a flame notch
    ctx.moveTo(-geo.cell * 0.2, geo.cell * 0.34);
    ctx.lineTo(-geo.cell * 0.14, -geo.cell * 0.3);
    ctx.quadraticCurveTo(0, -geo.cell * 0.44, geo.cell * 0.14, -geo.cell * 0.3);
    ctx.lineTo(geo.cell * 0.2, geo.cell * 0.34);
    ctx.closePath(); ctx.fill();
    const flick = 1 + Math.sin(now * 9 + shrine.x) * 0.16;
    ctx.fillStyle = lit ? '#ff9a3c' : '#565d85';
    ctx.beginPath();
    ctx.ellipse(0, -geo.cell * 0.08, geo.cell * 0.09 * flick, geo.cell * 0.17 * flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawExitGate(ctx, state, geo, now) {
  const { maze } = state;
  const c = cellCenter(geo, maze.exit.x, maze.exit.y);
  const open = state.keysGot >= state.chamber.keys;
  const pulse = 0.75 + Math.sin(now * 3.2) * 0.25;
  ctx.save();
  ctx.translate(c.x, c.y);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, geo.cell * 1.5);
  glow.addColorStop(0, open ? `rgba(122,224,211,${0.55 * pulse})` : 'rgba(255,90,90,.30)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-geo.cell * 1.5, -geo.cell * 1.5, geo.cell * 3, geo.cell * 3);
  // Stone arch
  ctx.strokeStyle = open ? '#7ae0d3' : '#c75b5b';
  ctx.lineWidth = Math.max(3, geo.cell * 0.14);
  ctx.beginPath();
  ctx.arc(0, geo.cell * 0.34, geo.cell * 0.4, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-geo.cell * 0.4, geo.cell * 0.34); ctx.lineTo(-geo.cell * 0.4, geo.cell * 0.46);
  ctx.moveTo(geo.cell * 0.4, geo.cell * 0.34); ctx.lineTo(geo.cell * 0.4, geo.cell * 0.46);
  ctx.stroke();
  // The doorway itself: bright when open, barred when locked
  ctx.fillStyle = open ? '#d8fff7' : '#3a1420';
  ctx.beginPath();
  ctx.arc(0, geo.cell * 0.34, geo.cell * 0.31, Math.PI, 0);
  ctx.lineTo(geo.cell * 0.31, geo.cell * 0.46);
  ctx.lineTo(-geo.cell * 0.31, geo.cell * 0.46);
  ctx.closePath(); ctx.fill();
  if (!open) {
    ctx.strokeStyle = '#ffb0a0'; ctx.lineWidth = 2.4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * geo.cell * 0.16, -geo.cell * 0.28);
      ctx.lineTo(i * geo.cell * 0.16, geo.cell * 0.44);
      ctx.stroke();
    }
  }
  ctx.restore();
  // EXIT label, readable at thumbnail size
  ctx.font = `700 ${Math.max(13, geo.cell * 0.52)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const labelY = c.y - geo.cell * 0.78;
  const tw = ctx.measureText(open ? 'EXIT ✦ OPEN' : 'EXIT 🔒').width + 16;
  const labelX = Math.max(BOARD.x + tw / 2 + 4, Math.min(BOARD.x + BOARD.w - tw / 2 - 4, c.x));
  ctx.fillStyle = open ? '#0d3a36' : '#3a1420';
  roundRect(ctx, labelX - tw / 2, labelY - 13, tw, 26, 8); ctx.fill();
  ctx.strokeStyle = open ? '#7ae0d3' : '#c75b5b'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = open ? '#aef5e9' : '#ffc4b8';
  ctx.fillText(open ? 'EXIT ✦ OPEN' : 'EXIT 🔒', labelX, labelY + 1);
  ctx.textAlign = 'left';
}

function drawKeys(ctx, state, geo, now) {
  state.maze.keys.forEach((key, i) => {
    if (state.keysTaken.has(i)) return;
    const c = cellCenter(geo, key.x, key.y);
    const bob = Math.sin(now * 3 + i * 2.1) * geo.cell * 0.07;
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.rotate(Math.sin(now * 2 + i) * 0.22);
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, geo.cell * 0.85);
    glow.addColorStop(0, 'rgba(255,209,102,.65)');
    glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-geo.cell, -geo.cell, geo.cell * 2, geo.cell * 2);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = Math.max(2.6, geo.cell * 0.11);
    ctx.beginPath(); ctx.arc(-geo.cell * 0.16, 0, geo.cell * 0.17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(geo.cell * 0.38, 0);
    ctx.moveTo(geo.cell * 0.26, 0); ctx.lineTo(geo.cell * 0.26, geo.cell * 0.17);
    ctx.moveTo(geo.cell * 0.38, 0); ctx.lineTo(geo.cell * 0.38, geo.cell * 0.22);
    ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(-geo.cell * 0.16, 0, geo.cell * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
}

function drawCompassThread(ctx, state, geo, now) {
  if (!state.compassPath || now > state.compassUntil) return;
  const fade = Math.min(1, (state.compassUntil - now) / 0.8);
  ctx.save();
  ctx.globalAlpha = 0.9 * fade;
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 7]);
  ctx.lineDashOffset = -now * 46;
  ctx.shadowColor = '#ffb454'; ctx.shadowBlur = 9;
  ctx.beginPath();
  state.compassPath.forEach((cell, i) => {
    const c = cellCenter(geo, cell.x, cell.y);
    if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
  });
  ctx.stroke();
  ctx.restore();
}

function drawWalls(ctx, state, geo, now) {
  const { maze, chamber } = state;
  const pal = chamber.palette;
  const thick = Math.max(5.5, geo.cell * 0.27);
  ctx.lineCap = 'round';
  const segments = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const cell = maze.cells[y * maze.cols + x];
      const px = geo.ox + x * geo.cell, py = geo.oy + y * geo.cell;
      if (cell.walls.n) segments.push([px, py, px + geo.cell, py]);
      if (cell.walls.w) segments.push([px, py, px, py + geo.cell]);
      if (y === maze.rows - 1 && cell.walls.s) segments.push([px, py + geo.cell, px + geo.cell, py + geo.cell]);
      if (x === maze.cols - 1 && cell.walls.e) segments.push([px + geo.cell, py, px + geo.cell, py + geo.cell]);
    }
  }
  // Shadow pass, body pass, lit top edge: walls read as raised stone.
  for (const [style, width, dy] of [['rgba(0,0,0,.55)', thick + 3, 3], [pal.wall, thick, 0]]) {
    ctx.strokeStyle = style; ctx.lineWidth = width;
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of segments) { ctx.moveTo(x1, y1 + dy); ctx.lineTo(x2, y2 + dy); }
    ctx.stroke();
  }
  ctx.strokeStyle = pal.wallTop; ctx.lineWidth = Math.max(1.6, thick * 0.34);
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of segments) {
    ctx.moveTo(x1, y1 - thick * 0.3); ctx.lineTo(x2, y2 - thick * 0.3);
  }
  ctx.stroke();
}

function drawTurningDoors(ctx, state, geo, now) {
  const { maze, chamber } = state;
  for (const door of maze.doors) {
    const d = DIR_BY_NAME[door.dir];
    const cx = geo.ox + (door.x + 0.5 + d.dx * 0.5) * geo.cell;
    const cy = geo.oy + (door.y + 0.5 + d.dy * 0.5) * geo.cell;
    const vertical = d.dx !== 0;
    const warn = door.warn > 0;
    ctx.save();
    ctx.translate(cx, cy);
    if (!vertical) ctx.rotate(Math.PI / 2);
    const len = geo.cell * 0.96;
    if (door.open) {
      // Swung flat against the wall: two slim leaves and a clear gap.
      ctx.fillStyle = '#8a6fd6';
      roundRect(ctx, -3, -len / 2, 6, len * 0.3, 3); ctx.fill();
      roundRect(ctx, -3, len / 2 - len * 0.3, 6, len * 0.3, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(160,130,255,.5)';
      ctx.setLineDash([4, 5]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -len / 2); ctx.lineTo(0, len / 2); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      const slab = ctx.createLinearGradient(-8, 0, 8, 0);
      slab.addColorStop(0, '#5b3fa8'); slab.addColorStop(0.5, '#8a6fd6'); slab.addColorStop(1, '#4a3288');
      ctx.fillStyle = slab;
      roundRect(ctx, -7, -len / 2, 14, len, 5); ctx.fill();
      ctx.strokeStyle = warn ? '#ffd166' : '#cbb8ff';
      ctx.lineWidth = warn ? 3 : 1.8;
      roundRect(ctx, -7, -len / 2, 14, len, 5); ctx.stroke();
      ctx.fillStyle = '#e6dcff';
      for (const fy of [-0.32, 0, 0.32]) {
        ctx.beginPath(); ctx.arc(0, fy * len, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
    // The door-clock ring: how long until this door turns.
    const frac = doorClockFraction(state, door);
    ctx.save();
    ctx.translate(cx + (vertical ? 0 : geo.cell * 0.34), cy + (vertical ? -geo.cell * 0.34 : 0));
    ctx.fillStyle = 'rgba(10,10,24,.82)';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = warn ? '#ffd166' : '#a78bfa';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 7, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e6dcff';
    ctx.font = '700 9px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(door.open ? '◐' : '●', 0, 0.5);
    ctx.restore();
  }
  ctx.textAlign = 'left';
}

// 0..1 through the current half-cycle of a door's clock.
export function doorClockFraction(state, door) {
  const period = state.chamber.doorPeriod;
  const t = ((state.runTime / period) + door.phase) % 1;
  return (t % 0.5) * 2;
}

function drawTorches(ctx, state, geo, now) {
  const { maze } = state;
  for (let y = 0; y < maze.rows; y += 2) {
    for (let x = 0; x < maze.cols; x += 2) {
      if (cellHash(x, y, 99) < 0.62) continue;
      const px = geo.ox + x * geo.cell, py = geo.oy + y * geo.cell;
      const flick = 1 + Math.sin(now * 11 + x * 3 + y * 7) * 0.22;
      const glow = ctx.createRadialGradient(px, py, 1, px, py, geo.cell * 1.15);
      glow.addColorStop(0, 'rgba(255,170,70,.34)');
      glow.addColorStop(1, 'rgba(255,170,70,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px - geo.cell * 1.15, py - geo.cell * 1.15, geo.cell * 2.3, geo.cell * 2.3);
      ctx.fillStyle = '#5a4632';
      ctx.fillRect(px - 1.6, py, 3.2, 8);
      ctx.fillStyle = '#ffb454';
      ctx.beginPath();
      ctx.ellipse(px, py - 4, 3.4 * flick, 6 * flick, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff0c0';
      ctx.beginPath();
      ctx.ellipse(px, py - 3, 1.7 * flick, 3.2 * flick, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWarden(ctx, state, geo, warden, now) {
  const c = { x: geo.ox + (warden.px + 0.5) * geo.cell, y: geo.oy + (warden.py + 0.5) * geo.cell };
  const r = geo.cell * 0.42;
  const hunting = warden.mode === 'hunt';
  ctx.save();
  ctx.translate(c.x, c.y);
  const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.1);
  aura.addColorStop(0, hunting ? 'rgba(255,60,80,.42)' : 'rgba(120,90,255,.26)');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(-r * 2.1, -r * 2.1, r * 4.2, r * 4.2);
  // Hooded cloak, wider at the hem, swaying as it glides
  const sway = Math.sin(now * 5 + warden.seed) * r * 0.08;
  ctx.fillStyle = hunting ? '#4a0f1e' : '#241a4a';
  ctx.beginPath();
  ctx.moveTo(sway, -r * 1.05);
  ctx.quadraticCurveTo(r * 0.85, -r * 0.5, r * 0.72, r * 0.95);
  ctx.quadraticCurveTo(0, r * 0.72, -r * 0.72, r * 0.95);
  ctx.quadraticCurveTo(-r * 0.85, -r * 0.5, sway, -r * 1.05);
  ctx.fill();
  ctx.strokeStyle = hunting ? '#ff5c73' : '#8a6fd6';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Face void and two eyes that fix on the runner
  ctx.fillStyle = '#07050f';
  ctx.beginPath(); ctx.ellipse(sway, -r * 0.42, r * 0.42, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  const lookX = Math.sign(state.player.cx - warden.cx) * r * 0.1;
  ctx.fillStyle = hunting ? '#ffdf6b' : '#cbb8ff';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(sway + side * r * 0.17 + lookX, -r * 0.44, r * 0.085, 0, Math.PI * 2);
    ctx.fill();
  }
  if (hunting) {
    ctx.fillStyle = '#ff5c73';
    ctx.font = `700 ${Math.max(14, r * 0.8)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('!', sway, -r * 1.45);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function drawLanternBearer(ctx, state, geo, now) {
  const p = state.player;
  const c = { x: geo.ox + (p.px + 0.5) * geo.cell, y: geo.oy + (p.py + 0.5) * geo.cell };
  const r = geo.cell * 0.4;
  const bob = p.moving ? Math.abs(Math.sin(now * (p.dashing ? 17 : 12))) * r * 0.16 : Math.sin(now * 2.4) * r * 0.04;
  ctx.save();
  ctx.translate(c.x, c.y - bob);
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.ellipse(0, r * 0.98 + bob, r * 0.62, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  // Teal cloak
  ctx.fillStyle = '#0f766e';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.55);
  ctx.quadraticCurveTo(r * 0.78, -r * 0.1, r * 0.62, r * 0.95);
  ctx.quadraticCurveTo(0, r * 0.72, -r * 0.62, r * 0.95);
  ctx.quadraticCurveTo(-r * 0.78, -r * 0.1, 0, -r * 0.55);
  ctx.fill();
  ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 2; ctx.stroke();
  // Face
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath(); ctx.arc(0, -r * 0.52, r * 0.44, 0, Math.PI * 2); ctx.fill();
  // Amber hood rim + scarf tail streaming behind the run
  ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = r * 0.22;
  ctx.beginPath(); ctx.arc(0, -r * 0.52, r * 0.5, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  const tail = p.moving ? Math.sin(now * 13) * r * 0.22 : Math.sin(now * 2.4) * r * 0.08;
  ctx.strokeStyle = '#ef4444'; ctx.lineWidth = r * 0.2; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-p.faceX * r * 0.3, -r * 0.18);
  ctx.quadraticCurveTo(-p.faceX * r * 1.1, r * 0.1 + tail, -p.faceX * r * 1.5, r * 0.42 + tail * 1.6);
  ctx.stroke();
  // Eyes look where the runner goes
  ctx.fillStyle = '#1c1917';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * r * 0.16 + p.faceX * r * 0.12, -r * 0.52 + p.faceY * r * 0.1, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  // The lantern, held ahead, swinging with the stride
  const swing = Math.sin(now * (p.moving ? 12 : 2.4)) * r * 0.18;
  const lx = p.faceX * r * 0.95 + swing * 0.4, ly = r * 0.18 + Math.abs(swing) * 0.5;
  ctx.strokeStyle = '#78716c'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(p.faceX * r * 0.4, r * 0.05); ctx.lineTo(lx, ly - r * 0.34); ctx.stroke();
  ctx.fillStyle = '#292524';
  roundRect(ctx, lx - r * 0.24, ly - r * 0.34, r * 0.48, r * 0.62, 4); ctx.fill();
  ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.8; ctx.stroke();
  const flame = 1 + Math.sin(now * 13) * 0.18;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.ellipse(lx, ly, r * 0.13 * flame, r * 0.22 * flame, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath(); ctx.ellipse(lx, ly + r * 0.04, r * 0.06, r * 0.11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawLanternGlow(ctx, state, geo) {
  const p = state.player;
  const c = { x: geo.ox + (p.px + 0.5) * geo.cell, y: geo.oy + (p.py + 0.5) * geo.cell };
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, geo.cell * 3.4);
  glow.addColorStop(0, 'rgba(255,190,90,.30)');
  glow.addColorStop(0.55, 'rgba(255,150,60,.10)');
  glow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(c.x - geo.cell * 3.4, c.y - geo.cell * 3.4, geo.cell * 6.8, geo.cell * 6.8);
  ctx.restore();
}

// ---- side panel: the counted run and the filling map --------------------

function drawPanel(ctx, state, now) {
  const { chamber, maze } = state;
  ctx.fillStyle = 'rgba(18,21,42,.94)';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14); ctx.fill();
  ctx.strokeStyle = '#3d4370'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.textBaseline = 'middle';

  // Timer and steps: the run, counted, huge enough to read shrunk.
  ctx.fillStyle = '#9aa3c7'; ctx.font = '700 13px Georgia, serif';
  ctx.fillText('⏱ TIME', PANEL.x + 18, PANEL.y + 24);
  ctx.fillText('👣 STEPS', PANEL.x + 182, PANEL.y + 24);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 40px Georgia, serif';
  ctx.fillText(formatTime(state.runTime + state.penalty), PANEL.x + 16, PANEL.y + 58);
  ctx.fillText(String(state.steps), PANEL.x + 180, PANEL.y + 58);
  ctx.font = '14px Georgia, serif'; ctx.fillStyle = '#9aa3c7';
  ctx.fillText(`par ${formatTime(chamber.parTime)}`, PANEL.x + 18, PANEL.y + 86);
  ctx.fillText(`par ${chamber.parSteps} steps`, PANEL.x + 182, PANEL.y + 86);
  if (state.penalty > 0) {
    ctx.fillStyle = '#ff8a7a'; ctx.font = '700 14px Georgia, serif';
    ctx.fillText(`+${state.penalty}s penalties`, PANEL.x + 118, PANEL.y + 86);
  }

  // Ember keys
  ctx.fillStyle = '#9aa3c7'; ctx.font = '700 13px Georgia, serif';
  ctx.fillText('🗝 EMBER KEYS', PANEL.x + 18, PANEL.y + 112);
  for (let i = 0; i < chamber.keys; i++) {
    const x = PANEL.x + 150 + i * 44, y = PANEL.y + 112;
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = i < state.keysGot ? '#ffd166' : '#454b75';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(-8, 0, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1, 0); ctx.lineTo(16, 0);
    ctx.moveTo(9, 0); ctx.lineTo(9, 7);
    ctx.moveTo(16, 0); ctx.lineTo(16, 9);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = state.keysGot >= chamber.keys ? '#7ae0d3' : '#9aa3c7';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(state.keysGot >= chamber.keys ? 'GATE OPEN — RUN!' : `${state.keysGot} / ${chamber.keys} to open the gate`,
               PANEL.x + 18, PANEL.y + 136);

  drawMinimap(ctx, state, now);

  // Dash stamina + next door turn
  const barY = PANEL.y + 344;
  ctx.fillStyle = '#9aa3c7'; ctx.font = '700 12px Georgia, serif';
  ctx.fillText('💨 DASH', PANEL.x + 18, barY);
  ctx.fillStyle = '#262b4d'; roundRect(ctx, PANEL.x + 92, barY - 7, 150, 14, 7); ctx.fill();
  ctx.fillStyle = state.stamina > 0.25 ? '#2dd4bf' : '#f59e0b';
  if (state.stamina > 0.01) { roundRect(ctx, PANEL.x + 92, barY - 7, 150 * state.stamina, 14, 7); ctx.fill(); }
  ctx.fillStyle = '#9aa3c7';
  ctx.fillText('◐ DOORS TURN', PANEL.x + 18, barY + 26);
  const frac = doorClockFraction(state, maze.doors[0] || { phase: 0 });
  ctx.fillStyle = '#262b4d'; roundRect(ctx, PANEL.x + 132, barY + 19, 110, 14, 7); ctx.fill();
  ctx.fillStyle = frac > 0.78 ? '#ffd166' : '#a78bfa';
  roundRect(ctx, PANEL.x + 132, barY + 19, 110 * frac, 14, 7); ctx.fill();
  ctx.fillStyle = '#e6dcff'; ctx.font = '700 13px Georgia, serif';
  ctx.fillText(`${Math.max(0, (1 - frac) * chamber.doorPeriod / 2).toFixed(1)}s`, PANEL.x + 252, barY + 26);

  // Chamber progress dots
  for (let i = 0; i < 5; i++) {
    const x = PANEL.x + 30 + i * 34, y = barY + 56;
    ctx.fillStyle = i < state.chamberIndex ? '#ffd166' : i === state.chamberIndex ? '#ffffff' : '#3d4370';
    ctx.beginPath(); ctx.arc(x, y, i === state.chamberIndex ? 9 : 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#141830'; ctx.font = '700 10px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x, y + 0.5);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#9aa3c7'; ctx.font = '13px Georgia, serif';
  ctx.fillText('chamber', PANEL.x + 196, barY + 56);

  // Event log: the last three things that happened to the run.
  ctx.font = '14px Georgia, serif';
  state.log.slice(-3).forEach((line, i) => {
    ctx.fillStyle = i === Math.min(2, state.log.length - 1) ? '#ffe9b0' : '#7c84ad';
    ctx.fillText(line, PANEL.x + 18, barY + 76 + i * 18);
  });

  for (const btn of BUTTONS) {
    const hover = state.hoverButton === btn.id;
    ctx.fillStyle = hover ? '#2c3260' : '#1d2145';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 9); ctx.fill();
    ctx.strokeStyle = hover ? '#ffd166' : '#454b75'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#e8e4ff'; ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
    ctx.textAlign = 'left';
  }
}

function drawMinimap(ctx, state, now) {
  const { maze } = state;
  const box = { x: PANEL.x + 18, y: PANEL.y + 164, w: PANEL.w - 36, h: 156 };
  ctx.fillStyle = '#9aa3c7'; ctx.font = '700 13px Georgia, serif';
  ctx.fillText('🗺 MAP — fills as you walk', box.x, box.y - 2);
  const cell = Math.min(box.w / maze.cols, box.h / maze.rows);
  const ox = box.x + (box.w - cell * maze.cols) / 2;
  const oy = box.y + 12 + (box.h - cell * maze.rows) / 2;
  ctx.fillStyle = '#0a0c1c';
  roundRect(ctx, ox - 6, oy - 6, cell * maze.cols + 12, cell * maze.rows + 12, 8); ctx.fill();
  ctx.strokeStyle = '#3d4370'; ctx.lineWidth = 1.4; ctx.stroke();
  const pct = Math.round((state.explored.size / (maze.cols * maze.rows)) * 100);
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const id = y * maze.cols + x;
      const px = ox + x * cell, py = oy + y * cell;
      if (state.explored.has(id)) {
        ctx.fillStyle = state.footprints.get(id) > 2 ? '#b45309' : '#8a6a2f';
        ctx.fillRect(px, py, cell, cell);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(px + cell * 0.22, py + cell * 0.22, cell * 0.56, cell * 0.56);
      } else {
        ctx.fillStyle = '#171b33';
        ctx.fillRect(px, py, cell, cell);
      }
      // Walls of explored cells, so the map is a map and not confetti.
      if (state.explored.has(id)) {
        const walls = maze.cells[id].walls;
        ctx.strokeStyle = '#0a0c1c'; ctx.lineWidth = Math.max(1.2, cell * 0.24);
        ctx.beginPath();
        if (walls.n) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
        if (walls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
        if (walls.s) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
        if (walls.e) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
        ctx.stroke();
      }
    }
  }
  // Markers: keys not yet taken, the exit, wardens, and you.
  maze.keys.forEach((key, i) => {
    if (state.keysTaken.has(i) || !state.explored.has(key.y * maze.cols + key.x)) return;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(ox + (key.x + 0.5) * cell, oy + (key.y + 0.5) * cell, Math.max(2.6, cell * 0.3), 0, Math.PI * 2); ctx.fill();
  });
  const ex = ox + (maze.exit.x + 0.5) * cell, ey = oy + (maze.exit.y + 0.5) * cell;
  ctx.fillStyle = state.keysGot >= state.chamber.keys ? '#7ae0d3' : '#ff8a7a';
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(Math.PI / 4);
  const s = Math.max(4.4, cell * 0.44);
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.restore();
  ctx.fillStyle = '#ff5c73';
  for (const warden of state.wardens) {
    ctx.beginPath();
    ctx.arc(ox + (warden.px + 0.5) * cell, oy + (warden.py + 0.5) * cell, Math.max(2.4, cell * 0.26), 0, Math.PI * 2);
    ctx.fill();
  }
  const px = ox + (state.player.px + 0.5) * cell, py = oy + (state.player.py + 0.5) * cell;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px, py, Math.max(3.4, cell * 0.38), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = '#ffe9b0'; ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${pct}% mapped`, box.x + box.w, box.y - 2);
  ctx.textAlign = 'left';
}

// ---- overlays ------------------------------------------------------------

function overlayCard(ctx, w, h) {
  const x = (BOARD.x + BOARD.w / 2) - w / 2, y = 320 - h / 2;
  ctx.fillStyle = 'rgba(6,8,20,.55)';
  ctx.fillRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h);
  ctx.fillStyle = 'rgba(18,21,42,.97)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.2; ctx.stroke();
  return { x, y };
}

function drawTitleOverlay(ctx, state, now) {
  const card = overlayCard(ctx, 640, 400);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166'; ctx.font = '700 52px Georgia, serif';
  ctx.fillText('EMBERWARD', card.x + 320, card.y + 62);
  ctx.fillStyle = '#e8e4ff'; ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('the maze turns its doors while you run', card.x + 320, card.y + 104);
  ctx.font = '17px Georgia, serif'; ctx.fillStyle = '#c6cbf0';
  RULES_TEXT.forEach((line, i) => ctx.fillText(line, card.x + 320, card.y + 152 + i * 30));
  ctx.fillStyle = '#9aa3c7'; ctx.font = '15px Georgia, serif';
  ctx.fillText('Arrows / WASD move · click a corridor to route there · 5 chambers, one counted run each', card.x + 320, card.y + 292);
  const pulse = 0.72 + Math.sin(now * 3.4) * 0.28;
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText('▶  PRESS ENTER OR CLICK TO RUN', card.x + 320, card.y + 344);
  ctx.textAlign = 'left';
}

export function starsFor(state) {
  const total = state.runTime + state.penalty;
  let stars = 1;
  if (total <= state.chamber.parTime && state.steps <= state.chamber.parSteps) stars = 3;
  else if (total <= state.chamber.parTime * 1.45 || state.steps <= state.chamber.parSteps * 1.35) stars = 2;
  return stars;
}

function drawClearOverlay(ctx, state, now) {
  const card = overlayCard(ctx, 560, 330);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7ae0d3'; ctx.font = '700 40px Georgia, serif';
  ctx.fillText('✦ CHAMBER CLEARED ✦', card.x + 280, card.y + 54);
  const stars = starsFor(state);
  ctx.font = '44px Georgia, serif';
  ctx.fillText('★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars), card.x + 280, card.y + 112);
  ctx.fillStyle = '#ffd166';
  ctx.fillText('', card.x + 280, card.y + 112);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 26px Georgia, serif';
  ctx.fillText(`⏱ ${formatTime(state.runTime + state.penalty)}    👣 ${state.steps} steps    🗝 ${state.keysGot}/${state.chamber.keys}`,
               card.x + 280, card.y + 168);
  ctx.fillStyle = '#9aa3c7'; ctx.font = '16px Georgia, serif';
  const pct = Math.round((state.explored.size / (state.maze.cols * state.maze.rows)) * 100);
  ctx.fillText(`par ${formatTime(state.chamber.parTime)} · ${state.chamber.parSteps} steps · map ${pct}% filled · penalties +${state.penalty}s`,
               card.x + 280, card.y + 204);
  const pulse = 0.72 + Math.sin(now * 3.4) * 0.28;
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText(state.chamberIndex < 4 ? '▶  ENTER — NEXT CHAMBER' : '▶  ENTER — THE WAY OUT', card.x + 280, card.y + 268);
  ctx.textAlign = 'left';
}

function drawWonOverlay(ctx, state, now) {
  const card = overlayCard(ctx, 620, 380);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166'; ctx.font = '700 44px Georgia, serif';
  ctx.fillText('🏆 OUT OF THE EMBERWARD', card.x + 310, card.y + 58);
  ctx.fillStyle = '#e8e4ff'; ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText('five chambers, every door out-turned, the lantern still lit', card.x + 310, card.y + 102);
  ctx.font = '18px Georgia, serif'; ctx.fillStyle = '#c6cbf0';
  state.results.forEach((r, i) => {
    ctx.fillText(`${r.name}   ⏱ ${formatTime(r.time)}   👣 ${r.steps}   ${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}`,
                 card.x + 310, card.y + 146 + i * 30);
  });
  const totalTime = state.results.reduce((a, r) => a + r.time, 0);
  const totalSteps = state.results.reduce((a, r) => a + r.steps, 0);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 24px Georgia, serif';
  ctx.fillText(`TOTAL  ⏱ ${formatTime(totalTime)}   👣 ${totalSteps} steps`, card.x + 310, card.y + 312);
  const pulse = 0.72 + Math.sin(now * 3.4) * 0.28;
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('▶  ENTER — RUN IT AGAIN, FASTER', card.x + 310, card.y + 348);
  ctx.textAlign = 'left';
}

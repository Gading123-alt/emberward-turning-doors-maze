// input.js — keyboard and mouse, both first-class: arrows/WASD steer,
// click routes the runner through corridors, buttons mirror the keys.

import { BOARD, BUTTONS, boardGeometry } from './render.js';

const KEY_DIRS = {
  ArrowUp: 'n', KeyW: 'n', ArrowRight: 'e', KeyD: 'e',
  ArrowDown: 's', KeyS: 's', ArrowLeft: 'w', KeyA: 'w',
};

export function attachInput(canvas, handlers) {
  const held = new Set();
  let lastDir = null;

  window.addEventListener('keydown', (event) => {
    const dir = KEY_DIRS[event.code];
    if (dir) {
      event.preventDefault();
      held.add(dir);
      lastDir = dir;
      handlers.onSteer(dir);
      return;
    }
    if (event.repeat) return;
    if (event.code === 'Enter' || event.code === 'Space') { event.preventDefault(); handlers.onConfirm(); }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') handlers.onDash(true);
    if (event.code === 'KeyQ') handlers.onCompass();
    if (event.code === 'KeyC') handlers.onChalk();
    if (event.code === 'KeyR') handlers.onRestart();
    if (event.code === 'KeyM') handlers.onMute();
    if (event.code === 'KeyP' || event.code === 'Escape') handlers.onPause();
  });
  window.addEventListener('keyup', (event) => {
    const dir = KEY_DIRS[event.code];
    if (dir) {
      held.delete(dir);
      if (lastDir === dir) {
        lastDir = [...held].pop() || null;
        handlers.onSteer(lastDir);
      }
    }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') handlers.onDash(false);
  });

  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toView(event);
    const btn = BUTTONS.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    handlers.onHover(btn ? btn.id : null);
    canvas.style.cursor = btn ? 'pointer' : 'crosshair';
  });

  canvas.addEventListener('mousedown', (event) => {
    const p = toView(event);
    const btn = BUTTONS.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (btn) { handlers.onButton(btn.id); return; }
    if (p.x >= BOARD.x && p.x <= BOARD.x + BOARD.w && p.y >= BOARD.y && p.y <= BOARD.y + BOARD.h) {
      handlers.onBoardClick(p.x, p.y);
    } else {
      handlers.onConfirm();
    }
  });

  // Touch: tap a corridor to route there, same as a click.
  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    const t = event.changedTouches[0];
    const p = toView(t);
    if (p.x >= BOARD.x && p.x <= BOARD.x + BOARD.w) handlers.onBoardClick(p.x, p.y);
    else handlers.onConfirm();
  }, { passive: false });

  return { heldDirections: () => [...held] };
}

export function viewToCell(maze, vx, vy) {
  const geo = boardGeometry(maze);
  const x = Math.floor((vx - geo.ox) / geo.cell);
  const y = Math.floor((vy - geo.oy) / geo.cell);
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return null;
  return { x, y };
}

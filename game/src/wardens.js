import { findPath } from './maze-gen.js';

// Wardens hunt by shortest path through the same corridors you use.
// They are slower than you in a straight run and faster than you when
// you hesitate at a junction, which is exactly when they should bite.
export function makeWarden(spawn, speed) {
  return {
    x: spawn[0], y: spawn[1], px: spawn[0], py: spawn[1],
    path: [], speed, repathAt: 0, caughtFlash: 0,
  };
}

export function updateWarden(warden, chamber, player, now, dt) {
  if (now >= warden.repathAt) {
    warden.path = findPath(chamber.open, Math.round(warden.x),
      Math.round(warden.y), player.x, player.y).slice(1);
    warden.repathAt = now + 0.45;
  }
  const target = warden.path[0];
  if (!target) return;
  const dx = target[0] - warden.x;
  const dy = target[1] - warden.y;
  const dist = Math.hypot(dx, dy);
  const step = warden.speed * dt;
  if (dist <= step) {
    warden.x = target[0];
    warden.y = target[1];
    warden.path.shift();
  } else {
    warden.x += (dx / dist) * step;
    warden.y += (dy / dist) * step;
  }
}

export function wardenCaughtPlayer(warden, player) {
  return Math.hypot(warden.x - player.x, warden.y - player.y) < 0.45;
}

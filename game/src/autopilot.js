import { findPath } from './maze-gen.js';

// The autopilot plays the real game with the real rules: nearest key
// first, then the EXIT gate. It proves a cold load can finish a
// chamber with no human click anywhere in the loop.
export function autopilotTarget(state) {
  if (state.keysHeld >= 3) return state.chamber.exit;
  let best = null;
  let bestLength = Infinity;
  state.chamber.keys.forEach(([x, y], i) => {
    if (state.keysTaken.has(i)) return;
    const path = findPath(state.chamber.open, state.player.x, state.player.y, x, y);
    if (path.length && path.length < bestLength) {
      bestLength = path.length;
      best = [x, y];
    }
  });
  return best || state.chamber.exit;
}

export function autopilotStep(state) {
  const target = autopilotTarget(state);
  if (!target) return null;
  const path = findPath(state.chamber.open, state.player.x, state.player.y,
    target[0], target[1]);
  return path.length > 1 ? path[1] : null;
}

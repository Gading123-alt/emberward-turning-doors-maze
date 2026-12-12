// rng.js — deterministic seeded randomness, so every chamber is the same
// maze for every runner and a run can be compared fairly.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

export function rngInt(rng, n) {
  return Math.floor(rng() * n);
}

export function shuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = rngInt(rng, i + 1);
    const t = out[i]; out[i] = out[j]; out[j] = t;
  }
  return out;
}

export function pick(rng, list) {
  return list[rngInt(rng, list.length)];
}

// A stable per-cell hash for decoration: same stones, moss and cracks
// every frame, no flicker, no storage.
export function cellHash(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

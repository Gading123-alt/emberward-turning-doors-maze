// data.js — chambers, taunts and tuning for the flood maze.
'use strict';
const CHAMBERS = [
  { name: 'The Drowned Vestibule', wall: '#1d5f7a', wallTop: '#2e8fb5', floor: '#0e2c3f', accent: '#ffd97a' },
  { name: 'The Brass Arcade', wall: '#7a4b12', wallTop: '#c9973f', floor: '#2c1c08', accent: '#ffe9b0' },
  { name: 'The Warden Deep', wall: '#3b2a6b', wallTop: '#6b4fc9', floor: '#170f33', accent: '#c9b8ff' },
  { name: 'The Floating Door', wall: '#14532d', wallTop: '#2e9e5b', floor: '#08240f', accent: '#b0ffd0' },
  { name: 'The Last Dry Stair', wall: '#6b1f2a', wallTop: '#c94f5f', floor: '#2c0a10', accent: '#ffb0b8' },
];
const TAUNTS = [
  'The water counted that step. It counts them all.',
  'A warden just learned your name. Swim faster.',
  'The EXIT door bobbed higher. It is showing off.',
  'Somewhere below, a brass key is holding its breath.',
  'Your footprints are filling in behind you.',
  'The flood is not chasing you. It is tidying up.',
];
const TUNING = {
  cols: 27, rows: 19, keysNeeded: 3, wardens: 3,
  floodEverySteps: 14, floodPenaltySec: 1, wardenStealsKey: true,
  revealRadius: 3, tile: 31,
};
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

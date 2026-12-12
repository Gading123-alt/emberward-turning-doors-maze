import { ROWS } from './maze-gen.js';

// The tide is the clock you can see. It climbs one row every few
// seconds from the bottom of the chamber; standing in deep water
// costs time and throws you back to the last dry cell you touched.
export function tideRowAt(elapsedSeconds, chamberIndex) {
  const period = Math.max(4.5, 8 - chamberIndex * 0.7);
  const risen = Math.floor(elapsedSeconds / period);
  return ROWS - risen;
}

export function tideDepthAt(cellY, elapsedSeconds, chamberIndex) {
  const row = tideRowAt(elapsedSeconds, chamberIndex);
  return Math.max(0, cellY - row + 1);
}

export function secondsToNextRow(elapsedSeconds, chamberIndex) {
  const period = Math.max(4.5, 8 - chamberIndex * 0.7);
  return period - (elapsedSeconds % period);
}

// main.js — input, clock, HUD and staged screenshot scenes.
'use strict';
const board = document.getElementById('board');
const bctx = board.getContext('2d');
const mctx = document.getElementById('minimap').getContext('2d');
let seed = 20261213;
let state = newRun(seed);
let auto = false;
let startedAt = performance.now();
revealAround(state);
const $ = id => document.getElementById(id);
function fmt(sec) { return Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0'); }
function say(text) { $('msg').textContent = text; }
function refreshHud() {
  $('hud-time').textContent = fmt(state.seconds + (state.over ? 0 : (performance.now() - startedAt) / 1000));
  $('hud-steps').textContent = state.steps;
  $('hud-keys').textContent = state.keysHeld + ' / ' + TUNING.keysNeeded;
  $('hud-flood').textContent = Math.max(0, TUNING.rows - state.floodRow) + ' rows up';
  $('hud-chamber').textContent = state.chamber + ' · ' + CHAMBERS[state.chamber - 1].name.split(' ').slice(-1)[0];
}
function handleEvent(event) {
  soundFor(event);
  if (event === 'key') say('🗝 Brass key ' + state.keysHeld + ' of 3. The door noticed. It bobbed.');
  else if (event === 'flood') say('🌊 The flood took another row. It counts your steps out loud.');
  else if (event === 'soaked') say('💦 Soaked! +4 seconds. The water keeps the change.');
  else if (event === 'warden') say('👁 A warden touched you: +8 seconds, and it pocketed a key.');
  else if (event === 'locked') say('🔒 The floating door wants 3 brass keys. You hold ' + state.keysHeld + '.');
  else if (event === 'win') {
    const total = state.seconds + (performance.now() - startedAt) / 1000;
    $('banner').style.display = 'block';
    $('banner').textContent = '🏆 OUT THE FLOATING DOOR — ' + state.steps + ' steps · ' + fmt(total) + ' · the flood is furious';
    say('Dry land. The wardens are applauding with wet hands.');
  } else if (state.steps % 17 === 0) say(TAUNTS[state.taunt++ % TAUNTS.length]);
  refreshHud();
}
function move(dx, dy) { handleEvent(stepPlayer(state, dx, dy)); }
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'arrowup' || k === 'w') move(0, -1);
  else if (k === 'arrowdown' || k === 's') move(0, 1);
  else if (k === 'arrowleft' || k === 'a') move(-1, 0);
  else if (k === 'arrowright' || k === 'd') move(1, 0);
  else if (k === ' ') { state.steps++; if (state.steps % TUNING.floodEverySteps === 0) state.floodRow--; handleEvent('flood'); }
  else return;
  e.preventDefault();
});
board.addEventListener('click', e => {
  const rect = board.getBoundingClientRect();
  const T = TUNING.tile, ox = (900 - TUNING.cols * T) / 2;
  const tx = Math.floor((e.clientX - rect.left - ox) / T);
  const ty = Math.floor((e.clientY - rect.top - 6) / T);
  const path = bfsPath(state.wall, state.player.x, state.player.y, tx, ty);
  if (!path) return;
  let i = 1;
  const timer = setInterval(() => {
    if (i >= path.length || state.over) { clearInterval(timer); return; }
    move(path[i][0] - state.player.x, path[i][1] - state.player.y);
    i++;
  }, 90);
});
$('btn-auto').addEventListener('click', () => {
  auto = !auto;
  $('btn-auto').textContent = auto ? '⏸ Stop the lantern' : '▶ Watch the lantern run itself';
});
$('btn-new').addEventListener('click', () => {
  seed++; state = newRun(seed); startedAt = performance.now(); auto = false;
  $('banner').style.display = 'none'; revealAround(state); refreshHud();
  say('A fresh maze, seed ' + seed + '. The flood has already started counting.');
});
setInterval(() => { if (auto && !state.over) handleEvent(autopilotStep(state)); }, 110);
function frame(t) {
  for (const pt of state.particles) { pt.x += pt.vx / 33; pt.y += pt.vy / 33; pt.vy += 0.05; pt.life -= 0.02; }
  state.particles = state.particles.filter(pt => pt.life > 0);
  drawBoard(bctx, state, t);
  drawMinimap(mctx, state);
  if (!state.over) refreshHud();
  requestAnimationFrame(frame);
}
// Staged scenes for screenshots: #shot1..#shot4 run the autopilot to a
// real mid-action moment, then freeze the clock for a clean render.
const shot = location.hash.match(/shot(\d)/);
if (shot) {
  const targetSteps = [46, 110, 190, 100000][Number(shot[1]) - 1] || 46;
  let guard = 0;
  while (state.steps < targetSteps && !state.over && guard++ < 900) autopilotStep(state);
  state.particles = state.particles.slice(-40);
  startedAt = performance.now() - (state.steps * 0.42 + 18) * 1000;
  if (state.over) handleEvent('win');
  say(['The flood is three rows up and counting.', 'Two keys down. A warden is learning the shortcut.',
       'The door is right there. So is the water.', 'Out. Wet footprints, dry legend.'][Number(shot[1]) - 1]);
  refreshHud();
}
refreshHud();
requestAnimationFrame(frame);

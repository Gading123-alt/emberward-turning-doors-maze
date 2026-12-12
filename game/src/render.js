// render.js — lantern-lit maze, rising flood, wardens, filling minimap.
'use strict';
function drawBoard(ctx, state, t) {
  const T = TUNING.tile, theme = CHAMBERS[state.chamber - 1];
  const W = TUNING.cols * T, H = TUNING.rows * T;
  ctx.fillStyle = '#04101c'; ctx.fillRect(0, 0, 900, 640);
  const ox = (900 - W) / 2, oy = 6;
  for (let y = 0; y < TUNING.rows; y++) for (let x = 0; x < TUNING.cols; x++) {
    const px = ox + x * T, py = oy + y * T;
    const seen = state.seen.has(y * TUNING.cols + x);
    if (state.wall[y][x]) {
      const g = ctx.createLinearGradient(px, py, px, py + T);
      g.addColorStop(0, theme.wallTop); g.addColorStop(1, theme.wall);
      ctx.fillStyle = seen ? g : '#0a2436';
      ctx.fillRect(px + 1, py + 1, T - 2, T - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(px + 1, py + 1, T - 2, 5);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.strokeRect(px + 4.5, py + 10.5, T - 9, 9);
    } else {
      ctx.fillStyle = seen ? theme.floor : '#071826';
      ctx.fillRect(px, py, T, T);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      if ((x + y) % 2 === 0) ctx.fillRect(px, py, T, T);
    }
  }
  // The flood: translucent water with a moving wave crest per row.
  for (let y = state.floodRow; y < TUNING.rows; y++) {
    const py = oy + y * T;
    ctx.fillStyle = 'rgba(38,140,220,0.42)';
    ctx.fillRect(ox, py, W, T);
    ctx.fillStyle = 'rgba(160,225,255,0.75)';
    for (let x = 0; x < TUNING.cols; x++) {
      const wave = Math.sin(t / 260 + x * 1.3 + y) * 3;
      ctx.beginPath(); ctx.arc(ox + x * T + T / 2, py + 4 + wave, 7, Math.PI, 0); ctx.fill();
    }
  }
  // Wet footprints of the trail.
  ctx.fillStyle = 'rgba(160,225,255,0.55)';
  state.trail.forEach(([x, y], i) => {
    ctx.globalAlpha = 0.12 + 0.5 * (i / Math.max(1, state.trail.length));
    ctx.beginPath(); ctx.ellipse(ox + x * T + T / 2, oy + y * T + T / 2 + 6, 6, 3, 0, 0, 7); ctx.fill();
  });
  ctx.globalAlpha = 1;
  // Brass keys, bobbing and glowing.
  for (const [kx, ky] of state.keys) {
    const cx = ox + kx * T + T / 2, cy = oy + ky * T + T / 2 + Math.sin(t / 300 + kx) * 3;
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
    glow.addColorStop(0, 'rgba(255,217,122,0.85)'); glow.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, 7); ctx.fill();
    ctx.font = '24px serif'; ctx.textAlign = 'center'; ctx.fillText('🗝', cx, cy + 8);
  }
  // The floating EXIT door.
  const [ex, ey] = state.exit;
  const dx = ox + ex * T, dy = oy + ey * T + Math.sin(t / 420) * 3 - 4;
  const doorGlow = ctx.createRadialGradient(dx + T / 2, dy + T / 2, 4, dx + T / 2, dy + T / 2, 52);
  doorGlow.addColorStop(0, 'rgba(120,255,170,0.9)'); doorGlow.addColorStop(1, 'rgba(120,255,170,0)');
  ctx.fillStyle = doorGlow; ctx.beginPath(); ctx.arc(dx + T / 2, dy + T / 2, 52, 0, 7); ctx.fill();
  ctx.fillStyle = '#14532d'; ctx.fillRect(dx + 3, dy - 8, T - 6, T + 12);
  ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 3; ctx.strokeRect(dx + 3, dy - 8, T - 6, T + 12);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('EXIT', dx + T / 2, dy + 12);
  ctx.font = '16px serif'; ctx.fillText(state.keysHeld >= TUNING.keysNeeded ? '🔓' : '🔒', dx + T / 2, dy + 30);
  // Wardens: hooded shapes with two white eyes.
  for (const w of state.wardens) {
    const cx = ox + w.x * T + T / 2, cy = oy + w.y * T + T / 2 + Math.sin(t / 240 + w.x) * 2;
    ctx.fillStyle = '#1b1030';
    ctx.beginPath(); ctx.moveTo(cx, cy - 16); ctx.quadraticCurveTo(cx + 15, cy + 2, cx + 11, cy + 16);
    ctx.lineTo(cx - 11, cy + 16); ctx.quadraticCurveTo(cx - 15, cy + 2, cx, cy - 16); ctx.fill();
    ctx.strokeStyle = '#8a6bff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx - 5, cy - 3, 3, 0, 7); ctx.arc(cx + 5, cy - 3, 3, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff3355';
    ctx.beginPath(); ctx.arc(cx - 5, cy - 3, 1.4, 0, 7); ctx.arc(cx + 5, cy - 3, 1.4, 0, 7); ctx.fill();
  }
  // The lantern runner.
  const p = state.player;
  const pcx = ox + p.x * T + T / 2, pcy = oy + p.y * T + T / 2;
  const lamp = ctx.createRadialGradient(pcx, pcy, 4, pcx, pcy, 95);
  lamp.addColorStop(0, 'rgba(255,220,140,0.55)'); lamp.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = lamp; ctx.beginPath(); ctx.arc(pcx, pcy, 95, 0, 7); ctx.fill();
  ctx.font = '27px serif'; ctx.textAlign = 'center';
  ctx.fillText('🧭', pcx - 13, pcy - 10);
  ctx.fillStyle = '#ffcf5e'; ctx.beginPath(); ctx.arc(pcx, pcy, 12, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a4b12'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#332200'; ctx.font = 'bold 13px Georgia'; ctx.fillText('YOU', pcx, pcy + 4);
  // Particles.
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(ox + pt.x * T + T / 2, oy + pt.y * T + T / 2, 3.4, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = theme.accent; ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('🏛 ' + theme.name + '   ·   seed ' + state.seed, ox + 4, oy + H + 24);
}
function drawMinimap(ctx, state) {
  const cw = 272 / TUNING.cols, ch = 196 / TUNING.rows;
  ctx.fillStyle = '#04101c'; ctx.fillRect(0, 0, 272, 196);
  for (let y = 0; y < TUNING.rows; y++) for (let x = 0; x < TUNING.cols; x++) {
    if (!state.seen.has(y * TUNING.cols + x)) continue;
    ctx.fillStyle = state.wall[y][x] ? '#2e6b8f' : (y >= state.floodRow ? '#268cdc' : '#123047');
    ctx.fillRect(x * cw, y * ch, cw - 0.5, ch - 0.5);
  }
  ctx.fillStyle = '#ffd97a';
  for (const [kx, ky] of state.keys) ctx.fillRect(kx * cw - 1, ky * ch - 1, cw + 2, ch + 2);
  ctx.fillStyle = '#4dff88'; ctx.fillRect(state.exit[0] * cw - 2, state.exit[1] * ch - 2, cw + 4, ch + 4);
  ctx.fillStyle = '#ff3355';
  for (const w of state.wardens) ctx.beginPath(), ctx.arc(w.x * cw + cw / 2, w.y * ch + ch / 2, 3.4, 0, 7), ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(state.player.x * cw + cw / 2, state.player.y * ch + ch / 2, 4.4, 0, 7); ctx.fill();
}

// particles.js — lantern embers, key sparkles, door dust, the finish
// burst. One pool, capped, so a long run never slows the frame.

const pool = [];
const MAX = 420;

export function spawnParticle(p) {
  if (pool.length >= MAX) pool.splice(0, pool.length - MAX + 1);
  pool.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2,
              color: '#ffb454', gravity: 0, drag: 0.98, ...p });
}

export function lanternTrail(x, y, dirX, dirY) {
  spawnParticle({
    x: x - dirX * 6 + (Math.random() - 0.5) * 5,
    y: y - dirY * 6 + (Math.random() - 0.5) * 5,
    vx: -dirX * 14 + (Math.random() - 0.5) * 12,
    vy: -dirY * 14 - 16 - Math.random() * 14,
    maxLife: 0.55 + Math.random() * 0.4, size: 1.6 + Math.random() * 2.2,
    color: Math.random() < 0.3 ? '#ffe3a3' : '#ff9a3c', gravity: -26,
  });
}

export function sparkleBurst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const sp = 34 + Math.random() * 90;
    spawnParticle({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 24,
      maxLife: 0.5 + Math.random() * 0.55, size: 1.5 + Math.random() * 2.6,
      color, gravity: 120, drag: 0.94 });
  }
}

export function doorDust(x, y) {
  for (let i = 0; i < 10; i++) {
    spawnParticle({ x: x + (Math.random() - 0.5) * 22, y: y + (Math.random() - 0.5) * 22,
      vx: (Math.random() - 0.5) * 26, vy: 12 + Math.random() * 30,
      maxLife: 0.6 + Math.random() * 0.5, size: 2 + Math.random() * 3,
      color: '#cbb8ff', gravity: 30 });
  }
}

export function finishBurst(x, y) {
  const colors = ['#ffd166', '#ff9de2', '#7ae0d3', '#ffb454', '#ffffff'];
  for (let i = 0; i < 130; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 230;
    spawnParticle({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90,
      maxLife: 0.9 + Math.random() * 1.1, size: 2 + Math.random() * 3.4,
      color: colors[i % colors.length], gravity: 210, drag: 0.965 });
  }
}

export function updateParticles(dt) {
  for (let i = pool.length - 1; i >= 0; i--) {
    const p = pool[i];
    p.life += dt;
    if (p.life >= p.maxLife) { pool.splice(i, 1); continue; }
    p.vy += p.gravity * dt;
    p.vx *= p.drag; p.vy *= p.drag;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
}

export function drawParticles(ctx) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of pool) {
    const fade = 1 - p.life / p.maxLife;
    ctx.globalAlpha = fade * 0.9;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + fade * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function particleCount() { return pool.length; }

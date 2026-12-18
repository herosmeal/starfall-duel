// Particles and floating combat text: clash sparks in the winning
// element's colour, lantern embers on the title screen, damage numbers.
const particles = [];
const floaters = [];

export function burst(x, y, color, n = 26, speed = 260) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.9);
    particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0, ttl: 0.5 + Math.random() * 0.6,
      size: 2 + Math.random() * 4, color,
    });
  }
}

export function embers(n = 2) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x: Math.random() * 1280, y: 730, vx: (Math.random() - 0.5) * 24, vy: -30 - Math.random() * 50,
      life: 0, ttl: 3 + Math.random() * 3, size: 1.5 + Math.random() * 2.5,
      color: Math.random() < 0.7 ? '#ffcf8a' : '#9fd8ff',
    });
  }
}

export function floater(x, y, text, color = '#fff', size = 34) {
  floaters.push({ x, y, text, color, size, life: 0, ttl: 1.25 });
}

export function updateFx(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.ttl) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 130 * dt; p.vx *= 0.985;
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.life += dt;
    f.y -= 44 * dt;
    if (f.life >= f.ttl) floaters.splice(i, 1);
  }
}

export function drawFx(ctx) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.ttl);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of floaters) {
    const a = Math.max(0, 1 - f.life / f.ttl);
    ctx.globalAlpha = a;
    ctx.font = `800 ${f.size}px Georgia, serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10,8,30,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

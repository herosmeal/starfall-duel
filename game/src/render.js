// Drawing Starfall Duel: a moonlit rooftop table, vector-art cards with
// big readable power numerals and element shapes, hooded Wren versus the
// fox-masked Madame Vesper. Everything is canvas shapes — no image files.
import { ELEMENTS } from './cards.js';
import { MAX_HP, MAX_ROUNDS, effectivePower, hasResonance, laneOutcome } from './state.js';

export const W = 1280;
export const H = 720;
export const LANE_X = [460, 640, 820];
export const AI_LANE_Y = 262;
export const PLAYER_LANE_Y = 452;
export const CARD_W = 116;
export const CARD_H = 162;

const STARS = Array.from({ length: 150 }, (_, i) => ({
  x: (i * 173.3) % W, y: (i * 97.7) % 430, r: 0.7 + ((i * 37) % 10) / 6, tw: i * 0.7,
}));

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

// The four element shapes, drawn big so suits read at thumbnail size.
export function drawElementShape(ctx, shape, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (shape === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * 0.75, -size * 0.25, size * 0.62, size * 0.55, 0, size * 0.9);
    ctx.bezierCurveTo(-size * 0.62, size * 0.55, -size * 0.75, -size * 0.25, 0, -size);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.9)';
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.25);
    ctx.bezierCurveTo(size * 0.36, size * 0.15, size * 0.3, size * 0.55, 0, size * 0.78);
    ctx.bezierCurveTo(-size * 0.3, size * 0.55, -size * 0.36, size * 0.15, 0, -size * 0.25);
    ctx.fill();
  } else if (shape === 'drop') {
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * 0.7, -size * 0.05, size * 0.66, size * 0.45, 0, size * 0.9);
    ctx.bezierCurveTo(-size * 0.66, size * 0.45, -size * 0.7, -size * 0.05, 0, -size);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(-size * 0.24, size * 0.28, size * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'gem') {
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.95);
    ctx.lineTo(size * 0.72, -size * 0.2);
    ctx.lineTo(size * 0.4, size * 0.9);
    ctx.lineTo(-size * 0.4, size * 0.9);
    ctx.lineTo(-size * 0.72, -size * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = size * 0.09;
    ctx.beginPath();
    ctx.moveTo(-size * 0.72, -size * 0.2); ctx.lineTo(size * 0.72, -size * 0.2);
    ctx.moveTo(0, -size * 0.95); ctx.lineTo(0, size * 0.9);
    ctx.stroke();
  } else { // swirl
    ctx.lineWidth = size * 0.3;
    ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const a0 = (k / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.58, a0, a0 + Math.PI * 0.95);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLantern(ctx, x, y, r, lit) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.6);
    g.addColorStop(0, 'rgba(255,196,96,0.55)');
    g.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r * 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = lit ? '#ffcf7d' : '#3a4066';
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.78, r, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = lit ? '#a96a1e' : '#565e8c';
  ctx.lineWidth = 1.6;
  for (const f of [-0.5, 0, 0.5]) {
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.78 * Math.abs(f || 0.16), r, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#2a2f52';
  ctx.fillRect(-r * 0.4, -r - 3, r * 0.8, 4);
  ctx.fillRect(-r * 0.4, r - 1, r * 0.8, 4);
  ctx.restore();
}

export function drawCard(ctx, card, opts = {}) {
  const el = ELEMENTS[card.el];
  const w = CARD_W, h = CARD_H;
  ctx.save();
  ctx.translate(card.x + (card.shake ? (Math.random() - 0.5) * card.shake : 0), card.y);
  ctx.rotate(card.rot || 0);
  const flipScale = card.faceUp ? Math.max(0.02, Math.abs(Math.cos((1 - card.flip) * Math.PI / 2))) : 1;
  ctx.scale((card.scale || 1) * flipScale, card.scale || 1);
  // shadow
  ctx.fillStyle = 'rgba(4,4,20,0.45)';
  roundRect(ctx, -w / 2 + 3, -h / 2 + 6, w, h, 11); ctx.fill();
  if (card.flip < 0.5 || !card.faceUp) {
    // card back: indigo, gold crescent and stars
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, '#2c2a63'); g.addColorStop(1, '#171440');
    ctx.fillStyle = g;
    roundRect(ctx, -w / 2, -h / 2, w, h, 11); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2.4;
    roundRect(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 8); ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(-4, -6, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#232058';
    ctx.beginPath(); ctx.arc(7, -13, 20, 0, Math.PI * 2); ctx.fill();
    for (const [sx, sy] of [[-32, 34], [30, 26], [22, -48], [-28, -44], [0, 52]]) {
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return;
  }
  // face
  const body = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, '#fffaf0'); body.addColorStop(1, el.soft);
  ctx.fillStyle = body;
  roundRect(ctx, -w / 2, -h / 2, w, h, 11); ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffd34d' : el.deep;
  ctx.lineWidth = opts.selected ? 4.5 : 2.6;
  roundRect(ctx, -w / 2, -h / 2, w, h, 11); ctx.stroke();
  if (opts.glow) {
    ctx.strokeStyle = 'rgba(255,211,77,0.55)';
    ctx.lineWidth = 9;
    roundRect(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 14); ctx.stroke();
  }
  // art window
  const art = ctx.createLinearGradient(0, -h / 2 + 30, 0, 14);
  art.addColorStop(0, el.deep); art.addColorStop(1, el.color);
  ctx.fillStyle = art;
  roundRect(ctx, -w / 2 + 7, -h / 2 + 31, w - 14, 62, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const [cx, cy, cr] of [[-34, -38, 13], [36, -22, 17], [8, -52, 9]]) {
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
  }
  drawElementShape(ctx, el.shape, 0, -19, 25, '#ffffff');
  // name
  ctx.fillStyle = '#241d3f';
  ctx.textAlign = 'center';
  let nameSize = 13.5;
  ctx.font = `800 ${nameSize}px Georgia, serif`;
  while (ctx.measureText(card.name).width > w - 42 && nameSize > 9.5) {
    nameSize -= 0.5;
    ctx.font = `800 ${nameSize}px Georgia, serif`;
  }
  ctx.fillText(card.name, 9, -h / 2 + 19);
  // cost lantern orb
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.arc(-w / 2 + 15, -h / 2 + 15, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5410'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#4a2c05';
  ctx.font = '900 16px Georgia, serif';
  ctx.fillText(String(card.cost), -w / 2 + 15, -h / 2 + 21);
  // element tag
  ctx.font = '800 10px system-ui, sans-serif';
  ctx.fillStyle = el.deep;
  ctx.textAlign = 'left';
  ctx.fillText(el.name.toUpperCase(), -w / 2 + 10, 26);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#6b5a8f';
  ctx.fillText(card.kind.toUpperCase(), w / 2 - 10, 26);
  // rules text
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3d3557';
  ctx.font = '600 10.5px system-ui, sans-serif';
  wrapText(ctx, card.text, w - 20).slice(0, 3)
    .forEach((ln, i) => ctx.fillText(ln, 0, 42 + i * 12.5));
  // power badge: the number that matters, huge
  const shown = opts.shownPower ?? card.power;
  ctx.fillStyle = el.deep;
  ctx.beginPath(); ctx.arc(w / 2 - 19, h / 2 - 19, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = '900 21px Georgia, serif';
  ctx.fillText(String(shown), w / 2 - 19, h / 2 - 12);
  if (opts.resonance) {
    ctx.fillStyle = '#ffd34d';
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('RESONANCE +1', -w / 2 + 9, h / 2 - 12);
  }
  if (opts.dim) {
    ctx.fillStyle = 'rgba(16,14,44,0.52)';
    roundRect(ctx, -w / 2, -h / 2, w, h, 11); ctx.fill();
  }
  ctx.restore();
}

function drawBackground(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0b1026'); sky.addColorStop(0.55, '#1b1e4a'); sky.addColorStop(1, '#2a2150');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  for (const st of STARS) {
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 1.4 + st.tw);
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // moon
  const mg = ctx.createRadialGradient(1168, 84, 8, 1168, 84, 120);
  mg.addColorStop(0, 'rgba(255,238,190,0.5)'); mg.addColorStop(1, 'rgba(255,238,190,0)');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(1168, 84, 120, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7e8bd';
  ctx.beginPath(); ctx.arc(1168, 84, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8d5a4';
  for (const [cx, cy, cr] of [[1152, 70, 8], [1182, 96, 6], [1164, 104, 5]]) {
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
  }
  // rooftops silhouette
  ctx.fillStyle = '#12102e';
  ctx.beginPath();
  ctx.moveTo(0, 720);
  const roofs = [[0, 640], [90, 640], [130, 596], [210, 596], [250, 648], [1080, 648], [1120, 600], [1200, 600], [1240, 644], [1280, 644]];
  for (const [x, y] of roofs) ctx.lineTo(x, y);
  ctx.lineTo(1280, 720);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,205,120,0.85)';
  for (let i = 0; i < 16; i++) {
    const x = 24 + ((i * 79) % 240) + (i > 7 ? 1010 : 0);
    const y = 652 + ((i * 31) % 44);
    if ((i * 7) % 3) ctx.fillRect(x, y, 9, 12);
  }
  // hanging lantern strings
  for (const [x0, sag] of [[60, 46], [1010, 40]]) {
    ctx.strokeStyle = 'rgba(220,190,130,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x0, 6);
    ctx.quadraticCurveTo(x0 + 105, sag + 26, x0 + 210, 6);
    ctx.stroke();
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const x = x0 + 210 * t;
      const y = 6 + (sag + 20) * 2 * t * (1 - t) + 14;
      drawLantern(ctx, x, y, 11, true);
    }
  }
  // the table: deep teal felt with a gold rim
  const felt = ctx.createRadialGradient(640, 360, 80, 640, 360, 560);
  felt.addColorStop(0, '#175263'); felt.addColorStop(0.75, '#0f3d4d'); felt.addColorStop(1, '#0a2c3a');
  ctx.fillStyle = felt;
  ctx.beginPath(); ctx.ellipse(640, 368, 470, 252, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(640, 368, 470, 252, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,138,0.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(640, 368, 438, 228, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawPortrait(ctx, x, y, r, who, hurtFlash) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  const bg = ctx.createLinearGradient(0, -r, 0, r);
  if (who === 'vesper') { bg.addColorStop(0, '#4a2566'); bg.addColorStop(1, '#241038'); }
  else { bg.addColorStop(0, '#14586b'); bg.addColorStop(1, '#0a2e3d'); }
  ctx.fillStyle = bg;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  if (who === 'vesper') {
    // fox mask: ears, white mask, sly violet eyes
    ctx.fillStyle = '#e8703a';
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sgn * r * 0.18, -r * 0.52);
      ctx.lineTo(sgn * r * 0.72, -r * 1.02);
      ctx.lineTo(sgn * r * 0.8, -r * 0.3);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd9c4';
      ctx.beginPath();
      ctx.moveTo(sgn * r * 0.34, -r * 0.52);
      ctx.lineTo(sgn * r * 0.66, -r * 0.86);
      ctx.lineTo(sgn * r * 0.68, -r * 0.38);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8703a';
    }
    ctx.fillStyle = '#5b2a86'; // hair / cloak
    ctx.beginPath(); ctx.ellipse(0, r * 1.05, r * 0.95, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f6ead8'; // mask
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, -r * 0.55);
    ctx.quadraticCurveTo(0, -r * 0.78, r * 0.52, -r * 0.55);
    ctx.quadraticCurveTo(r * 0.5, r * 0.18, 0, r * 0.72);
    ctx.quadraticCurveTo(-r * 0.5, r * 0.18, -r * 0.52, -r * 0.55);
    ctx.fill();
    ctx.fillStyle = '#e8703a';
    ctx.beginPath(); ctx.ellipse(0, -r * 0.52, r * 0.3, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a1c5e'; ctx.lineWidth = r * 0.07; ctx.lineCap = 'round';
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sgn * r * 0.36, -r * 0.18);
      ctx.quadraticCurveTo(sgn * r * 0.2, -r * 0.3, sgn * r * 0.07, -r * 0.16);
      ctx.stroke();
    }
    ctx.fillStyle = '#3a1c5e';
    ctx.beginPath(); ctx.ellipse(0, r * 0.5, r * 0.09, r * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b04a6e'; ctx.lineWidth = r * 0.055;
    ctx.beginPath(); ctx.arc(0, r * 0.3, r * 0.17, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  } else {
    // Wren: teal hood, warm face, a lit lantern at the shoulder
    ctx.fillStyle = '#0e7d8c';
    ctx.beginPath(); ctx.ellipse(0, r * 1.02, r * 0.98, r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath(); ctx.arc(0, r * 0.02, r * 0.56, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0a5a68'; // hood
    ctx.beginPath();
    ctx.arc(0, -r * 0.16, r * 0.72, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(r * 0.62, r * 0.42, r * 0.44, r * 0.3);
    ctx.quadraticCurveTo(0, -r * 0.62, -r * 0.44, r * 0.3);
    ctx.quadraticCurveTo(-r * 0.62, r * 0.42, -r * 0.72, -r * 0.16);
    ctx.fill();
    ctx.fillStyle = '#5a3a22'; // hair fringe
    ctx.beginPath(); ctx.ellipse(0, -r * 0.34, r * 0.46, r * 0.22, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b1c12';
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.arc(sgn * r * 0.2, -r * 0.02, r * 0.06, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#8a4a2a'; ctx.lineWidth = r * 0.05; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, r * 0.16, r * 0.18, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
    ctx.fillStyle = 'rgba(255,150,120,0.55)';
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.arc(sgn * r * 0.37, r * 0.14, r * 0.1, 0, Math.PI * 2); ctx.fill();
    }
    drawLantern(ctx, r * 0.68, r * 0.52, r * 0.24, true);
  }
  if (hurtFlash > 0) {
    ctx.fillStyle = `rgba(255,60,60,${Math.min(0.45, hurtFlash)})`;
    ctx.fillRect(-r, -r, r * 2, r * 2);
  }
  ctx.restore();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}

function drawHpBar(ctx, x, y, w, hp, shield, color, maxHp = MAX_HP) {
  ctx.fillStyle = 'rgba(8,8,30,0.72)';
  roundRect(ctx, x, y, w, 22, 11); ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, color); g.addColorStop(1, '#ffd98a');
  ctx.fillStyle = g;
  if (frac > 0) { roundRect(ctx, x + 2, y + 2, (w - 4) * frac, 18, 9); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.font = '900 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.max(0, hp)} / ${maxHp} HP`, x + w / 2, y + 16);
  if (shield > 0) {
    ctx.fillStyle = '#7fd4ff';
    ctx.beginPath(); ctx.arc(x + w + 20, y + 11, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#dff4ff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#0a2c3a';
    ctx.font = '900 15px Georgia, serif';
    ctx.fillText(String(shield), x + w + 20, y + 16);
  }
}

function drawButton(ctx, ui, id, x, y, w, h, label, opts = {}) {
  const hover = ui.mx >= x && ui.mx <= x + w && ui.my >= y && ui.my <= y + h;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.primary) { g.addColorStop(0, hover ? '#ffc95e' : '#f5a83d'); g.addColorStop(1, '#d97c1e'); }
  else { g.addColorStop(0, hover ? '#3d3a78' : '#2c2a5e'); g.addColorStop(1, '#1d1b44'); }
  ctx.fillStyle = opts.disabled ? 'rgba(40,40,70,0.7)' : g;
  roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = opts.primary ? '#ffe9b0' : '#8f86c9';
  ctx.lineWidth = 2.2;
  roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#8a8ab0' : opts.primary ? '#3d2005' : '#efeaff';
  ctx.font = `800 ${opts.fontSize || 19}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + (opts.fontSize || 19) * 0.36);
  if (!opts.disabled) ui.hits.push({ kind: 'button', id, x, y, w, h });
  return hover;
}

// Where every card wants to be this frame; main.js eases cards toward it.
export function layoutCards(s, ui) {
  const targets = new Map();
  s.ai.hand.forEach((card, i) => {
    const n = s.ai.hand.length;
    targets.set(card, { x: 640 + (i - (n - 1) / 2) * 46, y: 74, rot: (i - (n - 1) / 2) * 0.05, scale: 0.46 });
  });
  for (let lane = 0; lane < 3; lane++) {
    if (s.ai.lanes[lane]) targets.set(s.ai.lanes[lane], { x: LANE_X[lane], y: AI_LANE_Y, rot: 0, scale: 0.92 });
    if (s.player.lanes[lane]) targets.set(s.player.lanes[lane], { x: LANE_X[lane], y: PLAYER_LANE_Y, rot: 0, scale: 0.92 });
  }
  s.player.hand.forEach((card, i) => {
    const n = s.player.hand.length;
    const spread = Math.min(96, 560 / Math.max(1, n));
    const lift = s.selected === card ? -34 : ui.hoverUid === card.uid && s.phase === 'player' ? -16 : 0;
    targets.set(card, {
      x: 640 + (i - (n - 1) / 2) * spread,
      y: 616 + Math.abs(i - (n - 1) / 2) * 6 + lift,
      rot: (i - (n - 1) / 2) * 0.045,
      scale: s.selected === card ? 1.08 : 1,
    });
  });
  return targets;
}

function drawLaneSlots(ctx, s, ui) {
  for (let lane = 0; lane < 3; lane++) {
    for (const [y, who] of [[AI_LANE_Y, s.ai], [PLAYER_LANE_Y, s.player]]) {
      const x = LANE_X[lane];
      const isTarget = who === s.player && s.phase === 'player' && s.selected && !who.lanes[lane];
      ctx.fillStyle = isTarget && ui.hoverLane === lane ? 'rgba(255,211,77,0.3)'
        : isTarget ? 'rgba(255,211,77,0.14)' : 'rgba(6,24,34,0.42)';
      roundRect(ctx, x - 58, y - 80, 116, 160, 12); ctx.fill();
      ctx.strokeStyle = isTarget ? '#ffd34d' : 'rgba(255,217,138,0.4)';
      ctx.lineWidth = isTarget ? 3 : 1.8;
      ctx.setLineDash(who.lanes[lane] ? [] : [7, 6]);
      roundRect(ctx, x - 58, y - 80, 116, 160, 12); ctx.stroke();
      ctx.setLineDash([]);
      if (isTarget) ui.hits.push({ kind: 'lane', lane, x: x - 58, y: y - 80, w: 116, h: 160 });
    }
    // VS medallion + projected outcome
    const x = LANE_X[lane];
    const o = laneOutcome(s, lane);
    ctx.fillStyle = '#1d1b44';
    ctx.beginPath(); ctx.arc(x, 357, 21, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = s.clashLane === lane ? '#ffd34d' : '#c9a86a';
    ctx.lineWidth = s.clashLane === lane ? 4 : 2.4;
    ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.font = '900 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('VS', x, 362);
    if (o.pc || o.ac) {
      ctx.font = '800 12.5px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = o.diff > 0 ? '#8affa0' : o.diff < 0 ? '#ff9a8a' : '#d8d4f0';
      const label = o.diff === 0 ? 'even' : o.diff > 0 ? `deal ${o.damage}` : `take ${o.damage}`;
      ctx.fillText(label, x + 26, 350);
      if (o.bonus) {
        ctx.fillStyle = '#ffd34d';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.fillText(o.bonus === 'player' ? 'elem +2 you' : 'elem +2 her', x + 26, 366);
      }
      ctx.textAlign = 'center';
    }
  }
}

function drawHud(ctx, s, ui) {
  // Vesper, top-left
  drawPortrait(ctx, 72, 72, 46, 'vesper', ui.hurtAi);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f3eaff';
  ctx.font = '800 21px Georgia, serif';
  ctx.fillText('Madame Vesper', 132, 52);
  ctx.font = '600 12.5px system-ui, sans-serif';
  ctx.fillStyle = '#b9aede';
  ctx.fillText(`${s.difficulty} · the Lantern Keeper`, 132, 70);
  drawHpBar(ctx, 132, 80, 238, s.ai.hp, s.ai.shield, '#b04ae0', s.ai.maxHp || MAX_HP);
  for (let i = 0; i < s.ai.maxEnergy; i++) drawLantern(ctx, 146 + i * 30, 122, 10, i < s.ai.energy);
  // Wren, bottom-left
  drawPortrait(ctx, 72, 606, 46, 'wren', ui.hurtPlayer);
  ctx.fillStyle = '#eafff6';
  ctx.font = '800 21px Georgia, serif';
  ctx.fillText('Wren, Cardwright', 132, 586);
  drawHpBar(ctx, 132, 596, 238, s.player.hp, s.player.shield, '#2ec4a6');
  for (let i = 0; i < s.player.maxEnergy; i++) drawLantern(ctx, 146 + i * 30, 644, 11, i < s.player.energy);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`Lanterns ${s.player.energy}/${s.player.maxEnergy}`, 132, 676);
  // round + intent, top centre
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,10,36,0.66)';
  roundRect(ctx, 470, 126, 340, 30, 15); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 1.6;
  roundRect(ctx, 470, 126, 340, 30, 15); ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '800 15px Georgia, serif';
  ctx.fillText(`ROUND ${s.round}  ·  dawn in ${Math.max(0, MAX_ROUNDS - s.round)} rounds`, 640, 147);
  if (s.intent && s.phase === 'player') {
    ctx.font = 'italic 600 14.5px Georgia, serif';
    ctx.fillStyle = '#cdbdf2';
    ctx.fillText(s.intent, 640, 178);
  }
  // decks, right rail
  ctx.textAlign = 'center';
  for (const [who, y, label] of [[s.ai, 74, 'her deck']]) {
    ctx.fillStyle = '#2c2a63';
    roundRect(ctx, 1136, y - 40, 56, 80, 7); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2;
    roundRect(ctx, 1136, y - 40, 56, 80, 7); ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(1160, y - 8, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c2a63';
    ctx.beginPath(); ctx.arc(1167, y - 13, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '900 17px Georgia, serif';
    ctx.fillText(String(who.deck.length), 1164, y + 26);
    ctx.font = '600 11.5px system-ui, sans-serif';
    ctx.fillStyle = '#b9aede';
    ctx.fillText(label, 1164, y + 56);
    ctx.fillText(`discard ${who.discard.length}`, 1164, y + 72);
  }
  // log, left rail
  ctx.fillStyle = 'rgba(8,10,34,0.62)';
  roundRect(ctx, 22, 250, 286, 196, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(143,134,201,0.5)'; ctx.lineWidth = 1.6;
  roundRect(ctx, 22, 250, 286, 196, 14); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '800 13px Georgia, serif';
  ctx.fillText('THE DUEL SO FAR', 38, 276);
  ctx.font = '600 13px system-ui, sans-serif';
  let ly = 300;
  for (const line of s.log.slice(-4)) {
    ctx.fillStyle = '#e6e1ff';
    for (const wrapped of wrapText(ctx, line, 254).slice(0, 2)) {
      ctx.fillText(wrapped, 38, ly);
      ly += 17;
    }
    ly += 5;
  }
  // hint / selected detail, right rail
  ctx.fillStyle = 'rgba(8,10,34,0.62)';
  roundRect(ctx, 972, 250, 286, 196, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(143,134,201,0.5)';
  roundRect(ctx, 972, 250, 286, 196, 14); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = '800 13px Georgia, serif';
  ctx.fillText(s.selected ? s.selected.name.toUpperCase() : 'HOW A ROUND FLOWS', 988, 276);
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = '#e6e1ff';
  const hint = s.selected
    ? `Cost ${s.selected.cost} lantern${s.selected.cost > 1 ? 's' : ''} · power ${s.selected.power}. ${s.selected.text} Now click a glowing lane. Click a placed card to take it back.`
    : s.phase === 'player'
      ? 'Click a card, then a lane. Two same-element cards resonate (+1 each). Beat her element for +2. First commit alternates each round.'
      : s.phase === 'ai' ? 'Vesper commits her cards…'
        : s.phase === 'clash' ? 'The lanes clash!'
          : 'The duel is decided.';
  let hy = 300;
  for (const wrapped of wrapText(ctx, hint, 254).slice(0, 7)) {
    ctx.fillText(wrapped, 988, hy);
    hy += 18;
  }
  // element cycle reminder
  const cycle = ['tide', 'flame', 'stone', 'gale'];
  cycle.forEach((el, i) => {
    const x = 1012 + i * 62;
    drawElementShape(ctx, ELEMENTS[el].shape, x, 478, 15, ELEMENTS[el].color);
    ctx.fillStyle = '#e6e1ff';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ELEMENTS[el].name, x, 508);
    if (i < 3) {
      ctx.fillStyle = '#ffd98a';
      ctx.font = '900 15px Georgia, serif';
      ctx.fillText('›', x + 31, 484);
    }
  });
  ctx.font = '600 11.5px system-ui, sans-serif';
  ctx.fillStyle = '#b9aede';
  ctx.fillText('each beats the next · Gale scatters Tide', 1115, 528);
  // controls
  if (s.phase === 'player') {
    drawButton(ctx, ui, 'endTurn', 1000, 552, 228, 58, 'End Turn  ⏎', { primary: true, fontSize: 21 });
  }
  drawButton(ctx, ui, 'help', 1000, 624, 106, 40, 'Help  H', { fontSize: 15 });
  drawButton(ctx, ui, 'mute', 1122, 624, 106, 40, s.muted ? 'Sound off' : 'Sound on', { fontSize: 15 });
  ctx.textAlign = 'left';
  ctx.font = '600 11.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(185,174,222,0.8)';
  ctx.fillText(`your deck ${s.player.deck.length} · discard ${s.player.discard.length} · seed ${s.seed} · keys 1–7 select · Enter ends turn`, 22, 706);
}

export function drawTable(ctx, s, ui) {
  drawBackground(ctx, ui.time);
  drawLaneSlots(ctx, s, ui);
  // lane cards first, then hands
  for (let lane = 0; lane < 3; lane++) {
    const ac = s.ai.lanes[lane];
    if (ac) drawCard(ctx, ac, { shownPower: effectivePower(s, s.ai, lane), resonance: hasResonance(s.ai, lane), glow: s.clashLane === lane });
    const pc = s.player.lanes[lane];
    if (pc) drawCard(ctx, pc, { shownPower: effectivePower(s, s.player, lane), resonance: hasResonance(s.player, lane), glow: s.clashLane === lane });
    if (pc && s.phase === 'player') {
      ui.hits.push({ kind: 'placed', lane, x: LANE_X[lane] - 58, y: PLAYER_LANE_Y - 80, w: 116, h: 160 });
    }
  }
  for (const card of s.ai.hand) drawCard(ctx, card, {});
  const hand = [...s.player.hand].sort((a, b) => (a === s.selected ? 1 : 0) - (b === s.selected ? 1 : 0));
  for (const card of hand) {
    drawCard(ctx, card, {
      selected: s.selected === card,
      dim: s.phase === 'player' && card.cost > s.player.energy && s.selected !== card,
    });
    if (s.phase === 'player') {
      ui.hits.push({ kind: 'card', card, x: card.x - 52, y: card.y - 78, w: 104, h: 156 });
    }
  }
  drawHud(ctx, s, ui);
}

function drawTitle(ctx, s, ui) {
  drawBackground(ctx, ui.time);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText('✦  A LANTERN-LIT CARD DUEL  ✦', 640, 92);
  const title = ctx.createLinearGradient(0, 100, 0, 190);
  title.addColorStop(0, '#fff3d6'); title.addColorStop(0.6, '#ffd98a'); title.addColorStop(1, '#f5a83d');
  ctx.fillStyle = title;
  ctx.font = '900 92px Georgia, serif';
  ctx.shadowColor = 'rgba(255,170,60,0.55)';
  ctx.shadowBlur = 34;
  ctx.fillText('STARFALL DUEL', 640, 182);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e6e1ff';
  ctx.font = 'italic 600 20px Georgia, serif';
  ctx.fillText('Outwit Madame Vesper across three lanes — element beats element, and the excess wounds.', 640, 220);
  // fanned sample hand
  ui.sampleCards.forEach((card, i) => {
    card.x = 640 + (i - 2) * 128;
    card.y = 356 + Math.abs(i - 2) * 16 + Math.sin(ui.time * 1.6 + i) * 4;
    card.rot = (i - 2) * 0.09;
    card.scale = 1.02;
    card.flip = 1; card.faceUp = true;
    drawCard(ctx, card, {});
  });
  // difficulty + start
  ctx.fillStyle = '#b9aede';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('VESPER PLAYS AS…', 640, 496);
  ['novice', 'adept', 'master'].forEach((d, i) => {
    const x = 640 + (i - 1) * 176 - 80;
    drawButton(ctx, ui, `diff:${d}`, x, 510, 160, 46,
      `${s.difficulty === d ? '◆ ' : ''}${d[0].toUpperCase() + d.slice(1)}`,
      { primary: s.difficulty === d, fontSize: 18 });
  });
  drawButton(ctx, ui, 'start', 500, 576, 280, 62, 'Begin the Duel', { primary: true, fontSize: 24 });
  drawButton(ctx, ui, 'help', 800, 586, 120, 44, 'How to play', { fontSize: 16 });
  ctx.fillStyle = 'rgba(230,225,255,0.75)';
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.fillText('Mouse: click a card, then a lane · Keys 1–7 select · Enter ends turn · H help · M mute', 640, 680);
  ctx.fillText(`seed ${s.seed} — the same seed deals the same duel`, 640, 702);
}

function drawEnd(ctx, s, ui, won) {
  drawTable(ctx, s, ui);
  ctx.fillStyle = won ? 'rgba(20,16,60,0.55)' : 'rgba(8,6,26,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(16,14,48,0.94)';
  roundRect(ctx, 340, 108, 600, 500, 26); ctx.fill();
  ctx.strokeStyle = won ? '#ffd34d' : '#8f86c9';
  ctx.lineWidth = 3.4;
  roundRect(ctx, 340, 108, 600, 500, 26); ctx.stroke();
  drawPortrait(ctx, 640, 216, 62, won ? 'wren' : 'vesper', 0);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd98a' : '#cdbdf2';
  ctx.font = '900 58px Georgia, serif';
  ctx.fillText(won ? 'VICTORY!' : 'THE LANTERNS DIM', 640, 338);
  ctx.fillStyle = '#e6e1ff';
  ctx.font = 'italic 600 18px Georgia, serif';
  ctx.fillText(won
    ? 'Vesper bows, mask tilted. “Again tomorrow, Cardwright.”'
    : 'Vesper gathers the fallen stars. “The dawn is mine, dear.”', 640, 372);
  const rows = [
    ['Rounds', String(s.round)],
    ['Damage dealt', String(s.stats.dealt)],
    ['Damage taken', String(s.stats.taken)],
    ['Lanes won / lost', `${s.stats.lanesWon} / ${s.stats.lanesLost}`],
    ['Biggest hit', String(s.stats.bestHit)],
    ['Cards played', String(s.stats.cardsPlayed)],
  ];
  rows.forEach(([k, v], i) => {
    const x = 470 + (i % 3) * 170;
    const y = 414 + Math.floor(i / 3) * 66;
    ctx.fillStyle = '#b9aede';
    ctx.font = '700 12.5px system-ui, sans-serif';
    ctx.fillText(k.toUpperCase(), x, y);
    ctx.fillStyle = '#fff';
    ctx.font = '900 32px Georgia, serif';
    ctx.fillText(v, x, y + 36);
  });
  drawButton(ctx, ui, 'again', 430, 542, 200, 54, won ? 'Duel Again' : 'Try Again', { primary: true, fontSize: 20 });
  drawButton(ctx, ui, 'title', 652, 542, 200, 54, 'Title Screen', { fontSize: 20 });
}

function drawHelp(ctx, s, ui) {
  ctx.fillStyle = 'rgba(6,6,26,0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(18,16,54,0.98)';
  roundRect(ctx, 240, 66, 800, 588, 24); ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3;
  roundRect(ctx, 240, 66, 800, 588, 24); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 38px Georgia, serif';
  ctx.fillText('How to Duel', 640, 122);
  ctx.textAlign = 'left';
  const lines = [
    ['The goal', 'Reduce Madame Vesper from 30 HP to 0 before dawn (round 12). At dawn, higher HP wins.'],
    ['A round', 'You and Vesper each get lanterns (3, growing to 6). Click a card in your hand, then a glowing lane to commit it. Click a placed card to take it back. End your turn, Vesper commits hers, then the three lanes clash.'],
    ['The clash', 'Higher power wins the lane; the excess is damage to the loser. An empty lane lets the card hit at full power. Equal power: both shatter, nobody bleeds.'],
    ['Elements', 'Tide douses Flame, Flame melts Stone, Stone breaks Gale, Gale scatters Tide. The beating element adds +2 clash power. Her tell at the top names the element to expect.'],
    ['Resonance', 'Two or more of your lane cards sharing an element each gain +1 power.'],
    ['Card kinds', 'Guard gains Shield if it holds its lane (Shield absorbs damage). Pierce adds +2 excess damage. Mirror copies the opposing lane +1. Echo grows with allies. Anchor ignores the element bonus. Tricks fire when played: draw, heal, surge, sap.'],
    ['Keys', '1–7 select a card, Enter ends the turn, H help, M mute, R restart.'],
  ];
  let y = 160;
  for (const [head, body] of lines) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = '800 16px Georgia, serif';
    ctx.fillText(head, 292, y);
    ctx.fillStyle = '#e6e1ff';
    ctx.font = '600 14.5px system-ui, sans-serif';
    for (const wrapped of wrapText(ctx, body, 520)) {
      ctx.fillText(wrapped, 448, y);
      y += 19;
    }
    y += 13;
  }
  drawButton(ctx, ui, 'closeHelp', 560, 592, 160, 46, 'Close', { primary: true, fontSize: 18 });
}

export function draw(ctx, s, ui) {
  ui.hits = [];
  if (s.phase === 'title') drawTitle(ctx, s, ui);
  else if (s.phase === 'win') drawEnd(ctx, s, ui, true);
  else if (s.phase === 'loss') drawEnd(ctx, s, ui, false);
  else drawTable(ctx, s, ui);
  if (s.help) drawHelp(ctx, s, ui);
}

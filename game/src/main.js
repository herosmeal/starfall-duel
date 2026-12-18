// Starfall Duel — entry point. Wires state, AI, rendering, input and sound
// into a fixed-timestep loop; sequences Vesper's turn and the lane clashes
// as timed beats so every play slides, flips and lands with weight.
import { cardByName } from './cards.js';
import { choosePlacements, intentLine } from './ai.js';
import { ensureAudio, sfx, startMusic } from './audio.js';
import { burst, drawFx, embers, floater, updateFx } from './fx.js';
import { attachInput, hitAt } from './input.js';
import { draw, layoutCards, LANE_X, AI_LANE_Y, PLAYER_LANE_Y } from './render.js';
import { seedFromQuery } from './rng.js';
import { stageShot } from './shots.js';
import {
  applyLaneClash, checkEnd, clearLanes, createMatch, drawCards,
  logLine, placeCard, recallCard, startRound,
} from './state.js';
import { ELEMENTS } from './cards.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let seed = seedFromQuery();
let difficulty = 'adept';
let s = createMatch(seed, difficulty);
const ui = {
  mx: -100, my: -100, hoverUid: null, hoverLane: -1, hits: [], time: 0,
  hurtPlayer: 0, hurtAi: 0,
  sampleCards: ['Pyre Dancer', 'Harbor Leviathan', 'Granite Ram', 'Storm Herald', 'Mirror Moth']
    .map((n) => cardByName(n)),
};
let aiQueue = [];
let beatT = 0;
let clashStep = 0;

function announce(text) { statusEl.textContent = text; }

function beginRound() {
  startRound(s);
  s.intent = intentLine(s);
  if (s.firstMover === 'ai') {
    s.phase = 'ai';
    aiQueue = choosePlacements(s);
    beatT = 0.7;
  }
  announce(`Round ${s.round}. ${s.intent}`);
}

function newMatch(nextSeed) {
  seed = nextSeed;
  s = createMatch(seed, difficulty);
  aiQueue = [];
  beginRound();
}

if (shot) stageShot(s, shot);

function endPlayerTurn() {
  if (s.phase !== 'player') return;
  s.selected = null;
  s.moved.player = true;
  s.intent = '';
  if (s.moved.ai) { beginClash(); return; }
  s.phase = 'ai';
  aiQueue = choosePlacements(s);
  beatT = 0.55;
  logLine(s, aiQueue.length ? 'Vesper smiles and commits her cards…' : 'Vesper passes, lanterns unspent.');
  announce('Vesper is playing her cards.');
}

function beginClash() {
  s.phase = 'clash';
  clashStep = 0;
  beatT = 0.5;
}

function resolveClashLane(lane) {
  s.clashLane = lane;
  const ev = applyLaneClash(s, lane);
  const x = LANE_X[lane];
  const y = 357;
  if (ev.pc && ev.ac) {
    const winEl = ev.diff > 0 ? ev.pc.el : ev.diff < 0 ? ev.ac.el : null;
    burst(x, y, winEl ? ELEMENTS[winEl].color : '#d8d4f0', 30, 300);
    if (ev.pc) ev.pc.shake = 14;
    if (ev.ac) ev.ac.shake = 14;
    if (!s.muted) sfx.clash(ev.diff > 0);
  } else if (ev.pc || ev.ac) {
    burst(x, ev.pc ? AI_LANE_Y : PLAYER_LANE_Y, ELEMENTS[(ev.pc || ev.ac).el].color, 22, 240);
    if (!s.muted) sfx.clash(ev.diff > 0);
  }
  if (ev.diff > 0) {
    ui.hurtAi = 0.8;
    floater(x, AI_LANE_Y - 96, `−${ev.damage - ev.blocked}`, '#8affa0', 38);
    if (ev.blocked) floater(x, AI_LANE_Y - 60, `shield −${ev.blocked}`, '#7fd4ff', 20);
    logLine(s, `Lane ${lane + 1}: ${ev.pc.name} ${ev.pp} beats ${ev.ac ? ev.ac.name + ' ' + ev.ap : 'an empty lane'} — Vesper takes ${ev.damage - ev.blocked}.`);
    if (!s.muted && ev.damage - ev.blocked > 0) sfx.hurt();
  } else if (ev.diff < 0) {
    ui.hurtPlayer = 0.8;
    floater(x, PLAYER_LANE_Y + 104, `−${ev.damage - ev.blocked}`, '#ff9a8a', 38);
    if (ev.blocked) floater(x, PLAYER_LANE_Y + 70, `shield −${ev.blocked}`, '#7fd4ff', 20);
    logLine(s, `Lane ${lane + 1}: ${ev.ac.name} ${ev.ap} beats ${ev.pc ? ev.pc.name + ' ' + ev.pp : 'an empty lane'} — Wren takes ${ev.damage - ev.blocked}.`);
    if (!s.muted && ev.damage - ev.blocked > 0) sfx.hurt();
  } else if (ev.pc && ev.ac) {
    floater(x, y - 34, 'SHATTER', '#d8d4f0', 24);
    logLine(s, `Lane ${lane + 1}: ${ev.pc.name} and ${ev.ac.name} shatter at ${ev.pp}.`);
  }
  if (ev.shieldGain > 0 && !s.muted) sfx.shield();
  announce(s.log[s.log.length - 1] || '');
}

function finishRound() {
  s.clashLane = -1;
  clearLanes(s);
  const end = checkEnd(s);
  if (end) {
    s.phase = end;
    s.winner = end;
    if (!s.muted) (end === 'win' ? sfx.win : sfx.loss)();
    if (end === 'win') for (let i = 0; i < 5; i++) burst(340 + i * 150, 200, ['#ffd34d', '#ff7a45', '#3fa7d6', '#7fd08a'][i % 4], 40, 340);
    announce(end === 'win' ? 'Victory! Vesper falls.' : 'Defeat. The lanterns dim.');
    return;
  }
  drawCards(s, s.player, 2);
  drawCards(s, s.ai, 2);
  beginRound();
  if (!s.muted) sfx.deal();
}

function update(dt) {
  ui.time += dt;
  ui.hurtPlayer = Math.max(0, ui.hurtPlayer - dt * 1.6);
  ui.hurtAi = Math.max(0, ui.hurtAi - dt * 1.6);
  if (s.phase === 'title' || s.phase === 'win') embers(1);
  updateFx(dt);
  // ease every visible card toward its layout target
  const targets = layoutCards(s, ui);
  for (const [card, t] of targets) {
    if (s.snap) { card.x = t.x; card.y = t.y; card.rot = t.rot; card.scale = t.scale; continue; }
    const k = 1 - Math.exp(-dt * 9);
    card.x += (t.x - card.x) * k;
    card.y += (t.y - card.y) * k;
    card.rot += (t.rot - card.rot) * k;
    card.scale += (t.scale - card.scale) * k;
    if (card.faceUp && card.flip < 1) card.flip = Math.min(1, card.flip + dt * 3.2);
    card.shake = Math.max(0, card.shake - dt * 60);
  }
  if (s.snap) s.snap = false;
  if (s.phase === 'ai') {
    beatT -= dt;
    if (beatT <= 0) {
      const move = aiQueue.shift();
      if (move) {
        const fx = placeCard(s, s.ai, move.card, move.lane);
        move.card.flip = 0.02;
        if (!s.muted) { sfx.slide(); sfx.flip(); }
        if (fx) logLine(s, fx);
        beatT = 0.62;
      } else {
        s.moved.ai = true;
        if (s.moved.player) beginClash();
        else {
          s.phase = 'player';
          logLine(s, 'Her lanes are set. Answer them, Wren.');
          announce('Vesper has committed. Your move.');
        }
      }
    }
  } else if (s.phase === 'clash') {
    beatT -= dt;
    if (beatT <= 0) {
      if (clashStep < 3) {
        resolveClashLane(clashStep);
        clashStep += 1;
        beatT = 0.85;
      } else {
        finishRound();
      }
    }
  }
}

const actions = {
  hover(x, y) {
    const hit = hitAt(ui, x, y);
    ui.hoverUid = hit && hit.kind === 'card' ? hit.card.uid : null;
    ui.hoverLane = hit && hit.kind === 'lane' ? hit.lane : -1;
  },
  click(x, y) {
    ensureAudio();
    startMusic(() => s.muted);
    const hit = hitAt(ui, x, y);
    if (!hit) { if (s.phase === 'player') s.selected = null; return; }
    if (hit.kind === 'button') return button(hit.id);
    if (s.help) return;
    if (hit.kind === 'card' && s.phase === 'player') {
      if (hit.card.cost > s.player.energy) {
        if (!s.muted) sfx.denied();
        logLine(s, `Not enough lanterns for ${hit.card.name} (cost ${hit.card.cost}).`);
        return;
      }
      s.selected = s.selected === hit.card ? null : hit.card;
      if (!s.muted) sfx.select();
      announce(s.selected ? `${hit.card.name} selected. Click a lane.` : 'Selection cleared.');
    } else if (hit.kind === 'lane' && s.phase === 'player' && s.selected) {
      const card = s.selected;
      const fx = placeCard(s, s.player, card, hit.lane);
      s.selected = null;
      if (!s.muted) sfx.place();
      burst(LANE_X[hit.lane], PLAYER_LANE_Y, ELEMENTS[card.el].color, 14, 170);
      if (fx) { logLine(s, fx); if (!s.muted && card.fx === 'heal') sfx.heal(); }
      announce(`${card.name} committed to lane ${hit.lane + 1}.`);
    } else if (hit.kind === 'placed' && s.phase === 'player') {
      const card = s.player.lanes[hit.lane];
      if (card && card.kind === 'trick') {
        if (!s.muted) sfx.denied();
        logLine(s, `${card.name} already worked its trick — it stays.`);
        return;
      }
      recallCard(s, s.player, hit.lane);
      if (!s.muted) sfx.slide();
      announce(`${card.name} taken back.`);
    }
  },
  selectIndex(i) {
    if (s.phase !== 'player' || s.help) return;
    const card = s.player.hand[i];
    if (!card) return;
    ensureAudio();
    if (card.cost > s.player.energy) { if (!s.muted) sfx.denied(); return; }
    s.selected = s.selected === card ? null : card;
    if (!s.muted) sfx.select();
  },
  confirm() {
    ensureAudio();
    if (s.phase === 'title') newMatch(seed);
    else if (s.phase === 'win' || s.phase === 'loss') newMatch(seed + 1);
    else endPlayerTurn();
  },
  cancel() {
    if (s.help) s.help = false;
    else s.selected = null;
  },
  toggleHelp() { s.help = !s.help; },
  toggleMute() { s.muted = !s.muted; },
  restart() {
    if (s.phase !== 'title') newMatch(seed + 1);
  },
};

function button(id) {
  if (id === 'endTurn') endPlayerTurn();
  else if (id === 'help') s.help = true;
  else if (id === 'closeHelp') s.help = false;
  else if (id === 'mute') s.muted = !s.muted;
  else if (id === 'start') newMatch(seed);
  else if (id === 'again') newMatch(seed + 1);
  else if (id === 'title') { s = createMatch(seed, difficulty); }
  else if (id.startsWith('diff:')) {
    difficulty = id.slice(5);
    s.difficulty = difficulty;
    if (!s.muted) sfx.select();
  }
}

attachInput(canvas, ui, actions);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

// Fixed-timestep update (120 Hz steps), render every animation frame.
let last = performance.now();
let acc = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  const step = 1 / 120;
  while (acc >= step) { update(step); acc -= step; }
  const scale = Math.min(canvas.width / 1280, canvas.height / 720);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1026';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - 1280 * scale) / 2, (canvas.height - 720 * scale) / 2);
  draw(ctx, s, ui);
  drawFx(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

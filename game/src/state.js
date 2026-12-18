// Match state and rules for Starfall Duel. Pure logic, no drawing:
// three lanes, both duelists commit cards face-up, then each lane clashes.
// Higher clash power wins the lane and the excess wounds the loser;
// the beating element adds +2. First to fall (or lower HP at dawn) loses.
import { BEATS, buildDeck } from './cards.js';
import { makeRng, shuffle } from './rng.js';

export const MAX_HP = 30;
export const LANES = 3;
export const MAX_ROUNDS = 12; // dawn breaks: higher HP wins

function duelist(rng, name) {
  return {
    name, hp: MAX_HP, shield: 0, energy: 0, maxEnergy: 0, bonusNext: 0,
    hand: [], lanes: [null, null, null], deck: buildDeck(rng), discard: [],
  };
}

export function createMatch(seed, difficulty) {
  const rng = makeRng(seed);
  const s = {
    seed, difficulty, rng, round: 0, phase: 'title', // title|player|ai|clash|win|loss
    player: duelist(rng, 'Wren'),
    ai: duelist(rng, 'Madame Vesper'),
    log: [], selected: null, hoverLane: -1, clashLane: -1, phaseT: 0,
    stats: { dealt: 0, taken: 0, lanesWon: 0, lanesLost: 0, bestHit: 0, cardsPlayed: 0 },
    intent: '', muted: false, help: false, snap: false, winner: null,
  };
  s.ai.hp = difficulty === 'novice' ? 24 : difficulty === 'adept' ? 28 : MAX_HP;
  s.ai.maxHp = s.ai.hp;
  s.player.maxHp = MAX_HP;
  drawCards(s, s.player, 5);
  drawCards(s, s.ai, 5);
  return s;
}

export function drawCards(s, who, n) {
  for (let i = 0; i < n && who.hand.length < 7; i++) {
    if (who.deck.length === 0) {
      if (who.discard.length === 0) break;
      who.deck = shuffle(s.rng, who.discard);
      who.discard = [];
    }
    const c = who.deck.pop();
    c.faceUp = who === s.player;
    c.flip = who === s.player ? 1 : 0;
    who.hand.push(c);
  }
}

export function lanternsForRound(round) {
  return Math.min(3 + Math.floor((round - 1) / 2), 6);
}

export function startRound(s) {
  s.round += 1;
  for (const who of [s.player, s.ai]) {
    who.maxEnergy = Math.max(1, lanternsForRound(s.round) + who.bonusNext);
    who.energy = who.maxEnergy;
    who.bonusNext = 0;
    who.lanes = [null, null, null];
  }
  s.selected = null;
  s.clashLane = -1;
  s.phase = 'player';
  s.phaseT = 0;
  // First commit alternates each round, so neither duelist always counters.
  s.firstMover = s.round % 2 === 1 ? 'player' : 'ai';
  s.moved = { player: false, ai: false };
  logLine(s, s.firstMover === 'player'
    ? `Round ${s.round} — ${s.player.maxEnergy} lanterns lit. You commit first.`
    : `Round ${s.round} — Vesper commits first. Read her lanes, then answer.`);
}

export function logLine(s, text) {
  s.log.push(text);
  if (s.log.length > 4) s.log.shift();
}

// Clash power of a card in a lane, counting Mirror, Echo and Resonance
// (two or more friendly lane cards sharing an element: +1 each).
export function effectivePower(s, who, lane) {
  const card = who.lanes[lane];
  if (!card) return 0;
  const foe = who === s.player ? s.ai : s.player;
  let p = card.power;
  if (card.kind === 'mirror') p = foe.lanes[lane] ? foe.lanes[lane].power + 1 : 3;
  if (card.kind === 'echo') p += who.lanes.filter((c, i) => c && i !== lane).length;
  const kin = who.lanes.filter((c) => c && c.el === card.el).length;
  if (kin >= 2) p += 1; // resonance
  return p;
}

export function hasResonance(who, lane) {
  const card = who.lanes[lane];
  return !!card && who.lanes.filter((c) => c && c.el === card.el).length >= 2;
}

// What one lane's clash will do, without applying it (AI + previews use it).
export function laneOutcome(s, lane) {
  const pc = s.player.lanes[lane];
  const ac = s.ai.lanes[lane];
  let pp = effectivePower(s, s.player, lane);
  let ap = effectivePower(s, s.ai, lane);
  let bonus = null;
  if (pc && ac) {
    if (BEATS[pc.el] === ac.el && ac.kind !== 'anchor') { pp += 2; bonus = 'player'; }
    if (BEATS[ac.el] === pc.el && pc.kind !== 'anchor') { ap += 2; bonus = 'ai'; }
  }
  const diff = pp - ap;
  let damage = Math.abs(diff);
  if (diff > 0 && pc && pc.kind === 'pierce' && ac) damage += 2;
  if (diff < 0 && ac && ac.kind === 'pierce' && pc) damage += 2;
  return { pc, ac, pp, ap, bonus, diff, damage };
}

// Apply one lane's clash; returns an event describing it for fx/log.
export function applyLaneClash(s, lane) {
  const o = laneOutcome(s, lane);
  const ev = { lane, ...o, shieldGain: 0, blocked: 0 };
  if (o.pc && o.ac) {
    if (o.diff >= 0 && o.pc.kind === 'guard') ev.shieldGain = o.pc.power;
    if (o.diff <= 0 && o.ac.kind === 'guard') ev.shieldGain = o.ac.power;
  }
  if (o.diff > 0) {
    ev.blocked = Math.min(s.ai.shield, o.damage);
    s.ai.shield -= ev.blocked;
    s.ai.hp -= o.damage - ev.blocked;
    s.stats.dealt += o.damage - ev.blocked;
    s.stats.bestHit = Math.max(s.stats.bestHit, o.damage - ev.blocked);
    s.stats.lanesWon += 1;
    if (o.pc.kind === 'guard') s.player.shield += o.pc.power;
  } else if (o.diff < 0) {
    ev.blocked = Math.min(s.player.shield, o.damage);
    s.player.shield -= ev.blocked;
    s.player.hp -= o.damage - ev.blocked;
    s.stats.taken += o.damage - ev.blocked;
    s.stats.lanesLost += 1;
    if (o.ac.kind === 'guard') s.ai.shield += o.ac.power;
  } else if (o.pc && o.ac) {
    if (o.pc.kind === 'guard') s.player.shield += o.pc.power;
    if (o.ac.kind === 'guard') s.ai.shield += o.ac.power;
  }
  return ev;
}

export function clearLanes(s) {
  for (const who of [s.player, s.ai]) {
    for (let i = 0; i < LANES; i++) {
      if (who.lanes[i]) { who.discard.push(who.lanes[i]); who.lanes[i] = null; }
    }
  }
}

export function checkEnd(s) {
  const p = s.player.hp, a = s.ai.hp;
  if (a <= 0 && p > a) return 'win';
  if (p <= 0 && a >= p) return 'loss';
  if (s.round >= MAX_ROUNDS) return p > a ? 'win' : 'loss';
  return null;
}

// Place a hand card into a lane (player or AI). Returns effect text or null.
export function placeCard(s, who, card, lane) {
  const foe = who === s.player ? s.ai : s.player;
  who.hand = who.hand.filter((c) => c !== card);
  who.lanes[lane] = card;
  who.energy -= card.cost;
  card.faceUp = true;
  if (who === s.player) s.stats.cardsPlayed += 1;
  if (card.kind !== 'trick') return null;
  if (card.fx === 'draw') { drawCards(s, who, 1); return `${card.name}: ${who.name} draws a card.`; }
  if (card.fx === 'heal') { who.hp = Math.min(MAX_HP, who.hp + 3); return `${card.name}: ${who.name} heals 3.`; }
  if (card.fx === 'surge') { who.bonusNext += 1; return `${card.name}: +1 lantern next round.`; }
  if (card.fx === 'sap') { foe.bonusNext -= 1; return `${card.name}: ${foe.name} loses a lantern next round.`; }
  return null;
}

export function recallCard(s, who, lane) {
  const card = who.lanes[lane];
  if (!card) return;
  who.lanes[lane] = null;
  who.energy += card.cost;
  who.hand.push(card);
}

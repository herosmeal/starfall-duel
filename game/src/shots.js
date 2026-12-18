// Deterministic screenshot scenes for the dossier (?shot=title|table|win|loss).
// Each stages a real match state — the same code the player sees, posed.
import { cardByName } from './cards.js';
import { intentLine } from './ai.js';
import { logLine } from './state.js';

function setHand(who, names, faceUp) {
  who.hand = names.map((n) => {
    const c = cardByName(n);
    c.faceUp = faceUp;
    c.flip = faceUp ? 1 : 0;
    return c;
  });
}

function setLane(who, lane, name) {
  const c = cardByName(name);
  c.faceUp = true;
  c.flip = 1;
  who.lanes[lane] = c;
}

export function stageShot(s, shot) {
  s.snap = true;
  if (shot === 'title') {
    s.phase = 'title';
    return;
  }
  s.round = 6;
  s.phase = 'player';
  s.firstMover = 'ai';
  s.moved = { player: false, ai: true };
  s.player.hp = 22; s.player.shield = 3;
  s.player.maxEnergy = 5; s.player.energy = 1;
  s.ai.hp = 17; s.ai.shield = 0;
  s.ai.maxEnergy = 5; s.ai.energy = 1;
  setHand(s.player, ['Pyre Dancer', 'Moon Jelly', 'Pebble Golem', 'Zephyr Dancer', 'Second Wind'], true);
  setHand(s.ai, ['Cinder Fox', 'Harbor Leviathan', 'Mist Veil', 'Gale Kite', 'Quarry Wall'], false);
  setLane(s.player, 0, 'Cinder Fox');
  setLane(s.player, 1, 'Pearl Aegis');
  setLane(s.ai, 0, 'Tide Sprite');
  setLane(s.ai, 2, 'Storm Herald');
  s.selected = s.player.hand[4]; // Second Wind, affordable
  s.intent = intentLine(s);
  s.log = [];
  logLine(s, 'Round 5: Pearl Aegis held Lane II — Shield raised.');
  logLine(s, 'Storm Herald pierces Lane III unless answered!');
  logLine(s, 'Round 6 — Vesper committed first. Answer her lanes.');
  s.stats = { dealt: 13, taken: 11, lanesWon: 4, lanesLost: 3, bestHit: 8, cardsPlayed: 9 };
  if (shot === 'win' || shot === 'loss') {
    s.phase = shot;
    s.round = 8;
    s.selected = null;
    s.intent = '';
    if (shot === 'win') { s.ai.hp = 0; s.player.hp = 14; }
    else { s.player.hp = 0; s.ai.hp = 11; }
    s.stats = { dealt: 34, taken: 22, lanesWon: 11, lanesLost: 7, bestHit: 9, cardsPlayed: 21 };
    logLine(s, shot === 'win' ? 'Pyre Dancer pierces for 9 — Vesper falls!' : 'Harbor Leviathan crashes home for 7 — Wren falls.');
  }
}

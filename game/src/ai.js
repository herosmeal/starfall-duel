// Madame Vesper's brain. She reads your committed lanes and searches her
// placements (card × lane, up to her lanterns) for the line that deals the
// most damage while conceding the least. Difficulty is how much of that
// search she actually does: Novice plays greedily and randomly, Adept
// searches pairs, Master searches triples and values guards and tricks.
import { ELEMENTS } from './cards.js';
import { LANES, laneOutcome } from './state.js';

const FX_VALUE = { draw: 1.6, heal: 1.4, surge: 1.2, sap: 1.4 };

// Score the three lanes from Vesper's side, as they currently stand.
function boardScore(s) {
  let score = 0;
  for (let lane = 0; lane < LANES; lane++) {
    const o = laneOutcome(s, lane);
    if (o.diff < 0) score += o.damage * 2.2;              // wounding Wren
    else if (o.diff > 0) score -= o.damage * 2.0;         // being wounded
    if (o.ac && o.ac.kind === 'guard' && o.diff <= 0) score += o.ac.power * 0.55;
    if (o.pc && o.pc.kind === 'guard' && o.diff >= 0) score -= o.pc.power * 0.4;
    if (o.ac && o.ac.kind === 'trick') score += FX_VALUE[o.ac.fx] || 0;
    if (o.bonus === 'ai') score += 0.7;                   // element counter landed
  }
  // Lethal is lethal: finishing Wren outranks everything.
  let incoming = 0;
  for (let lane = 0; lane < LANES; lane++) {
    const o = laneOutcome(s, lane);
    if (o.diff < 0) incoming += o.damage;
  }
  if (incoming >= s.player.hp + s.player.shield) score += 100;
  return score;
}

// Try a set of placements on the real lanes, score, then put everything back.
function scorePlacements(s, moves) {
  for (const m of moves) s.ai.lanes[m.lane] = m.card;
  const v = boardScore(s);
  for (const m of moves) s.ai.lanes[m.lane] = null;
  return v;
}

export function choosePlacements(s) {
  const hand = [...s.ai.hand];
  const budget = s.ai.energy;
  const emptyLanes = [0, 1, 2].filter((l) => !s.ai.lanes[l]);
  const depth = s.difficulty === 'master' ? 3 : s.difficulty === 'adept' ? 2 : 1;
  let best = { moves: [], score: scorePlacements(s, []) };

  const search = (moves, spent, startLane) => {
    const v = scorePlacements(s, moves) - moves.length * 0.05;
    if (v > best.score) best = { moves: [...moves], score: v };
    if (moves.length >= depth) return;
    for (const lane of emptyLanes) {
      if (lane < startLane || moves.some((m) => m.lane === lane)) continue;
      for (const card of hand) {
        if (moves.some((m) => m.card === card)) continue;
        if (spent + card.cost > budget) continue;
        moves.push({ card, lane });
        search(moves, spent + card.cost, lane);
        moves.pop();
      }
    }
  };
  search([], 0, 0);

  if (s.difficulty === 'novice' && best.moves.length && s.rng() < 0.45) {
    // Novice Vesper sometimes just plays her biggest affordable card.
    const affordable = hand.filter((c) => c.cost <= budget).sort((a, b) => b.power - a.power);
    if (affordable.length) {
      const lane = emptyLanes[Math.floor(s.rng() * emptyLanes.length)];
      return [{ card: affordable[0], lane }];
    }
  }
  // Adept Vesper is brilliant but not perfect: sometimes she holds a card back.
  if (s.difficulty === 'adept' && best.moves.length > 1 && s.rng() < 0.3) {
    best.moves.splice(Math.floor(s.rng() * best.moves.length), 1);
  }
  return best.moves;
}

// A readable tell, shown before your turn: her strongest element this round.
export function intentLine(s) {
  if (!s.ai.hand.length) return 'Vesper\'s hand is empty — press the advantage!';
  const tally = {};
  for (const c of s.ai.hand) tally[c.el] = (tally[c.el] || 0) + c.power;
  const top = Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0];
  const beats = { flame: 'Tide', tide: 'Gale', stone: 'Flame', gale: 'Stone' }[top];
  return `Vesper's lanterns burn ${ELEMENTS[top].name} — expect ${ELEMENTS[top].name}. ${beats} answers it.`;
}

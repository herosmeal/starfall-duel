// The card pool of Starfall Duel: four elements in a beating cycle
// (Tide douses Flame, Flame melts Stone, Stone breaks Gale, Gale scatters
// Tide), each told apart by colour AND shape. Every card has a lantern cost,
// a clash power, and most carry one readable trick.
import { shuffle } from './rng.js';

export const ELEMENTS = {
  flame: { name: 'Flame', color: '#ff7a45', deep: '#8a2c12', soft: '#ffd9c4', shape: 'flame' },
  tide:  { name: 'Tide',  color: '#3fa7d6', deep: '#144a66', soft: '#cdeefb', shape: 'drop' },
  stone: { name: 'Stone', color: '#c9a86a', deep: '#5f4a22', soft: '#f3e5c3', shape: 'gem' },
  gale:  { name: 'Gale',  color: '#7fd08a', deep: '#245c31', soft: '#d8f5dc', shape: 'swirl' },
};

// BEATS[x] is the element x overcomes in a clash (+2 power).
export const BEATS = { tide: 'flame', flame: 'stone', stone: 'gale', gale: 'tide' };

// kind: strike (plain power) | guard (shield if it holds) | trick (on-play
// effect) | mirror | echo | anchor | pierce. `fx` names the on-play effect.
export const POOL = [
  { name: 'Ember Imp',      el: 'flame', cost: 1, power: 2, kind: 'strike', text: 'Small, rude, on fire.' },
  { name: 'Cinder Fox',     el: 'flame', cost: 2, power: 4, kind: 'strike', text: 'It grins as it burns.' },
  { name: 'Pyre Dancer',    el: 'flame', cost: 3, power: 6, kind: 'pierce', text: 'Pierce: +2 excess damage.' },
  { name: 'Kiln Heart',     el: 'flame', cost: 2, power: 3, kind: 'guard',  text: 'Guard: holds → Shield 3.' },
  { name: 'Spark Tonic',    el: 'flame', cost: 1, power: 1, kind: 'trick', fx: 'surge', text: 'On play: +1 lantern next round.' },
  { name: 'Tide Sprite',    el: 'tide',  cost: 1, power: 2, kind: 'strike', text: 'It hums in puddles.' },
  { name: 'Moon Jelly',     el: 'tide',  cost: 2, power: 3, kind: 'trick', fx: 'draw',  text: 'On play: draw a card.' },
  { name: 'Harbor Leviathan', el: 'tide', cost: 3, power: 7, kind: 'strike', text: 'The tide, arriving all at once.' },
  { name: 'Pearl Aegis',    el: 'tide',  cost: 2, power: 4, kind: 'guard',  text: 'Guard: holds → Shield 4.' },
  { name: 'Second Wind',    el: 'tide',  cost: 1, power: 1, kind: 'trick', fx: 'heal',  text: 'On play: heal 3.' },
  { name: 'Pebble Golem',   el: 'stone', cost: 1, power: 3, kind: 'anchor', text: 'Anchor: ignores element bonus.' },
  { name: 'Granite Ram',    el: 'stone', cost: 3, power: 6, kind: 'strike', text: 'It has never once hurried.' },
  { name: 'Quarry Wall',    el: 'stone', cost: 2, power: 5, kind: 'guard',  text: 'Guard: holds → Shield 5.' },
  { name: 'Echo Monolith',  el: 'stone', cost: 2, power: 2, kind: 'echo',   text: 'Echo: +1 per other ally card.' },
  { name: 'Gale Kite',      el: 'gale',  cost: 1, power: 2, kind: 'trick', fx: 'draw',  text: 'On play: draw a card.' },
  { name: 'Storm Herald',   el: 'gale',  cost: 3, power: 6, kind: 'pierce', text: 'Pierce: +2 excess damage.' },
  { name: 'Zephyr Dancer',  el: 'gale',  cost: 2, power: 4, kind: 'strike', text: 'Here, then elsewhere.' },
  { name: 'Mist Veil',      el: 'gale',  cost: 2, power: 3, kind: 'guard',  text: 'Guard: holds → Shield 3.' },
  { name: 'Lantern Thief',  el: 'gale',  cost: 2, power: 3, kind: 'trick', fx: 'sap',   text: 'On play: foe −1 lantern next round.' },
  { name: 'Mirror Moth',    el: 'gale',  cost: 2, power: 3, kind: 'mirror', text: 'Mirror: power = foe lane +1.' },
];

// A 26-card deck: two copies of the ten workhorses, one of each rarity,
// tuned so both duelists draw from the same fair pool.
const DECK_RECIPE = [
  'Ember Imp', 'Ember Imp', 'Cinder Fox', 'Cinder Fox', 'Pyre Dancer', 'Kiln Heart', 'Spark Tonic',
  'Tide Sprite', 'Tide Sprite', 'Moon Jelly', 'Moon Jelly', 'Harbor Leviathan', 'Pearl Aegis', 'Second Wind',
  'Pebble Golem', 'Pebble Golem', 'Granite Ram', 'Quarry Wall', 'Echo Monolith',
  'Gale Kite', 'Gale Kite', 'Storm Herald', 'Zephyr Dancer', 'Zephyr Dancer', 'Mist Veil', 'Lantern Thief', 'Mirror Moth',
];

let nextUid = 1;
export function makeCard(tpl) {
  return {
    uid: nextUid++, name: tpl.name, el: tpl.el, cost: tpl.cost, power: tpl.power,
    kind: tpl.kind, fx: tpl.fx || null, text: tpl.text,
    x: 640, y: 360, rot: 0, scale: 1, flip: 1, faceUp: true, shake: 0, glow: 0, born: 0,
  };
}

export function buildDeck(rng) {
  const byName = new Map(POOL.map((t) => [t.name, t]));
  return shuffle(rng, DECK_RECIPE.map((n) => makeCard(byName.get(n))));
}

export function cardByName(name) {
  return makeCard(POOL.find((t) => t.name === name));
}

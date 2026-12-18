// Seeded RNG (mulberry32): one seed drives shuffles, deals and the AI's
// tie-breaks, so a match is fully reproducible from its seed.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

export function seedFromQuery() {
  const q = new URLSearchParams(location.search);
  const s = Number(q.get('seed'));
  return Number.isInteger(s) && s > 0 ? s : (Math.floor(Math.random() * 900000) + 100000);
}

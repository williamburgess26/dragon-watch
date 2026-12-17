// Small helpers shared by game logic. Pass `random` in so tests can use a fixed seed.

/** Seeded random number generator (mulberry32). Returns numbers in [0, 1). */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInt(max, random) {
  return Math.floor(random() * max);
}

/** Shuffles the array in place and returns it. */
export function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, random);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function lerp(from, to, t) {
  return from + (to - from) * t;
}

export function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

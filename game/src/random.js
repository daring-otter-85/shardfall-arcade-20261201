// Seeded random numbers, so a screenshot run can replay the exact same sky.
// mulberry32 is small, fast and deterministic: same seed, same sequence.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A tiny RNG object with the helpers the game actually uses. */
export function createRng(seed) {
  const next = mulberry32(seed);
  return {
    next() {
      return next();
    },
    /** Float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** Integer in [min, max] inclusive. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** True with probability p (0..1). */
    chance(p) {
      return next() < p;
    },
    /** One element of arr, uniformly. */
    pick(arr) {
      return arr[Math.floor(next() * arr.length)];
    },
    /**
     * One value from [[value, weight], ...], weighted by the weights.
     * Used for spawn tables so the odds live in one place.
     */
    weighted(pairs) {
      let total = 0;
      for (const [, w] of pairs) total += w;
      let roll = next() * total;
      for (const [value, w] of pairs) {
        roll -= w;
        if (roll < 0) return value;
      }
      return pairs[pairs.length - 1][0];
    },
  };
}

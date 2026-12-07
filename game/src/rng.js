// rng.js — deterministic seeded randomness for THE LAST LANTERN.
// Every painted brush stroke, raindrop and sparkle derives from a seed, so a
// screenshot taken with ?seed=1 always composes the same picture, and the
// headless tests can assert exact sequences. No Math.random anywhere in art.

/** mulberry32: tiny fast PRNG with a 32-bit state; same seed, same stream. */
export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A friendly wrapper: ranges, integers, picks and signed jitter. */
export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length) % arr.length],
    jitter: (amount) => (next() * 2 - 1) * amount,
    chance: (p) => next() < p,
  };
}

/** Hash a string seed ("gull-rock") into a 32-bit integer for mulberry32. */
export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Clamp v into [lo, hi]. */
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Linear interpolation between a and b by t (0..1). */
export const lerp = (a, b, t) => a + (b - a) * t;

/** Smoothstep easing for fades, beam sweeps and the dawn transition. */
export const smooth = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };

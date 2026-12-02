/** PRNG determinist. Seed-ul vine din config, nu din ceas. */
export interface Rng {
  next(): number;
  state(): number;
}

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return {
    next(): number {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    state(): number {
      return a >>> 0;
    },
  };
}

export function clamp(value: number, lo: number, hi: number): number {
  return value < lo ? lo : value > hi ? hi : value;
}

/** Box-Muller, folosit doar pentru aproximarea normala a binomialei. */
export function gauss(rng: Rng): number {
  const u = Math.max(rng.next(), 1e-12);
  const v = rng.next();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Cate din n evenimente se intampla cu probabilitatea p.
 * Exact pentru n mic, aproximare normala pentru n mare: la 250 de comenzi pe
 * secunda, 250 de trageri Bernoulli pe pas ar face simularea lenta degeaba.
 */
export function drawCount(n: number, p: number, rng: Rng): number {
  if (n <= 0 || p <= 0) return 0;
  if (p >= 1) return n;
  if (n <= 24) {
    let count = 0;
    for (let i = 0; i < n; i += 1) if (rng.next() < p) count += 1;
    return count;
  }
  const mean = n * p;
  const sd = Math.sqrt(n * p * (1 - p));
  return clamp(Math.round(mean + sd * gauss(rng)), 0, n);
}

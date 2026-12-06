// Seeded generator (mulberry32). The whole generator state is one 32-bit integer,
// stored in the referee state, so a game can be replayed from its seed.

export type Rng = { durum: number };

export function rngYeni(tohum: number): Rng {
  return { durum: tohum >>> 0 };
}

/** Uniform float in [0, 1). Advances the generator. */
export function sonraki(r: Rng): number {
  r.durum = (r.durum + 0x6d2b79f5) >>> 0;
  let t = r.durum;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Integer in [0, n). */
export function tamsayi(r: Rng, n: number): number {
  return Math.floor(sonraki(r) * n);
}

export function sec<T>(r: Rng, dizi: readonly T[]): T {
  if (dizi.length === 0) throw new Error('sec: boş dizi');
  return dizi[tamsayi(r, dizi.length)];
}

/** Fisher-Yates, in place. Returns the same array. */
export function karistir<T>(r: Rng, dizi: T[]): T[] {
  for (let i = dizi.length - 1; i > 0; i--) {
    const j = tamsayi(r, i + 1);
    [dizi[i], dizi[j]] = [dizi[j], dizi[i]];
  }
  return dizi;
}

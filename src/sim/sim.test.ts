import { describe, expect, it } from 'vitest';
import { KD } from '../veri/kartlar';
import { oyunOyna, type Strateji } from './oyna';
import { uygula, yeniOyun } from '../motor/uygula';
import type { Oyun } from '../motor/durum';

function degismezler(o: Oyun) {
  const d = o.durum;
  expect(d.endeks).toBeGreaterThanOrEqual(0);
  expect(d.endeks).toBeLessThanOrEqual(12);
  for (const p of d.oyuncular) {
    expect(p.zaman).toBeGreaterThanOrEqual(0);
    expect(p.kelimeSayisi).toBe(o.ozel[p.id].kelimeler.length);
    for (const h of p.hesaplar) {
      expect(h.parola).toBeGreaterThanOrEqual(0);
      expect(h.parola).toBeLessThanOrEqual(3);
    }
    expect(o.ozel[p.id].eldekiGorevler.length).toBeLessThanOrEqual(2);
  }
}

describe('determinism', () => {
  it('same seed and same actions give the same game', () => {
    const a = oyunOyna(KD, { tohum: 123, n: 4, strateji: 'akilli' });
    // replay the recorded actions from scratch
    let o = yeniOyun({ kod: 'TEST', evSahibi: 'p0', evSahibiAd: 'Oyuncu 0', tohum: 123 });
    for (const e of a.eylemler) {
      const r = uygula(o, e, KD);
      expect(r.kabul).toBe(true);
      if (r.kabul) o = r.oyun;
    }
    expect(o).toEqual(a.oyun);
  });
  it('different seeds give different games', () => {
    const a = oyunOyna(KD, { tohum: 1, n: 4, strateji: 'akilli' });
    const b = oyunOyna(KD, { tohum: 2, n: 4, strateji: 'akilli' });
    expect(a.oyun.hakem.rng).not.toBe(b.oyun.hakem.rng);
  });
});

describe('smoke simulation', () => {
  it('random bots: every game ends without breaking invariants', () => {
    for (let t = 0; t < 60; t++) {
      const n = 2 + (t % 4);
      const r = oyunOyna(KD, { tohum: 1000 + t, n, strateji: 'rastgele', mod: t % 3 === 0 ? 'ders' : 'tam' });
      expect(r.oyun.durum.evre).toBe('bitis');
      degismezler(r.oyun);
    }
  });

  it('every player gets at most 2 messages per evening', () => {
    for (let t = 0; t < 30; t++) {
      const r = oyunOyna(KD, { tohum: 500 + t, n: 4, strateji: 'akilli' });
      let o = yeniOyun({ kod: 'TEST', evSahibi: 'p0', evSahibiAd: 'Oyuncu 0', tohum: 500 + t });
      for (const e of r.eylemler) {
        const res = uygula(o, e, KD);
        if (res.kabul) o = res.oyun;
        const sira = o.durum.aksamSirasi;
        for (const id of new Set(sira)) expect(sira.filter((x) => x === id).length).toBeLessThanOrEqual(2);
      }
    }
  });

  it('win rates by strategy (report; loose bounds)', () => {
    const N = 300;
    const oran = (s: Strateji) => {
      let k = 0;
      for (let t = 0; t < N; t++) k += oyunOyna(KD, { tohum: 10_000 + t, n: 4, strateji: s }).oyun.durum.sonuc === 'kazandi' ? 1 : 0;
      return k / N;
    };
    const sonuc = {
      akilli: oran('akilli'),
      hepsiniEngelle: oran('hepsiniEngelle'),
      hepsiniDogrula: oran('hepsiniDogrula'),
      hepsineUy: oran('hepsineUy'),
    };
    console.log('kazanma oranları', sonuc);
    // GDD Denge: careful ~83-96%, block-all 38%, verify-all 5%, obey-all 0%.
    expect(sonuc.akilli).toBeGreaterThan(sonuc.hepsiniEngelle);
    expect(sonuc.hepsineUy).toBeLessThan(0.1);
    expect(sonuc.hepsiniDogrula).toBeLessThan(sonuc.akilli);
  }, 120_000);
});

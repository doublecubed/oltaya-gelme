// Render every phase screen, for every player, from real game states produced by the
// bot driver. Catches crashes (missing fields, bad lookups) without a browser.
import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'preact-render-to-string';

vi.mock('../ag/kanal', () => ({ sunucuSimdi: () => 1_000_000, eylemGonder: vi.fn(), makbuzBekle: vi.fn() }));
vi.mock('../ag/kalici', () => ({ kalici: { getItem: () => null, setItem: () => {}, removeItem: () => {} } }));
vi.mock('../ag/oda', () => ({ odadanAyril: vi.fn(), kodGecerli: () => true, lobiDinle: () => () => {}, odaKur: vi.fn() }));
(globalThis as Record<string, unknown>).location ??= { origin: 'https://ornek.github.io', pathname: '/oltaya-gelme/', hash: '' };

import { KD } from '../veri/kartlar';
import { oyunOyna } from '../sim/oyna';
import { uygula, yeniOyun } from '../motor/uygula';
import type { Oyun } from '../motor/durum';
import { OdaCtx, type OdaBaglami } from './ortak';
import { Lobi } from './Lobi';
import { Kurulum } from './Kurulum';
import { Sabah } from './Sabah';
import { Gunduz } from './Gunduz';
import { Aksam } from './Aksam';
import { Gece } from './Gece';
import { HaftaFisi } from './HaftaFisi';

const EKRAN = { lobi: Lobi, kurulum: Kurulum, sabah: Sabah, gunduz: Gunduz, aksam: Aksam, gece: Gece, bitis: HaftaFisi };

function ciz(oyun: Oyun, uid: string): string {
  const d = oyun.durum;
  const ctx: OdaBaglami = {
    kod: d.kod, uid, durum: d, ozel: oyun.ozel[uid],
    meta: { kod: d.kod, olusturan: d.evSahibi, hakemModu: 'istemci', hakemUid: d.evSahibi, gorunurluk: 'ozel', asama: 'oyunda', olusturma: 0 },
    uyeler: Object.fromEntries(d.oyuncular.map((p) => [p.id, { ad: p.ad, bagli: true }])),
    ben: d.oyuncular.find((p) => p.id === uid) ?? null,
    evSahibiMiyim: d.evSahibi === uid, gonder: async () => null, mesgul: false,
  };
  const Ekran = EKRAN[d.evre];
  return renderToString(<OdaCtx.Provider value={ctx}><Ekran /></OdaCtx.Provider>);
}

describe('screens render for every phase and player', () => {
  it('lobby', () => {
    let o = yeniOyun({ kod: 'ABCD', evSahibi: 'p0', evSahibiAd: 'Ev', tohum: 1 });
    const r = uygula(o, { oyuncu: 'p1', tur: 'katil', veri: { ad: 'Bir' }, zaman: 1 }, KD);
    if (r.kabul) o = r.oyun;
    expect(ciz(o, 'p0')).toContain('Oyunu başlat');
    expect(ciz(o, 'p1')).toContain('Karakterini seç');
  });

  for (const [tohum, n] of [[3, 4], [11, 2], [29, 5]] as const) {
    it(`a whole bot game (seed ${tohum}, ${n} players)`, () => {
      const kayit = oyunOyna(KD, { tohum, n, strateji: 'akilli' });
      let o = yeniOyun({ kod: 'TEST', evSahibi: 'p0', evSahibiAd: 'Oyuncu 0', tohum });
      const gorulen = new Set<string>();
      for (const e of kayit.eylemler) {
        const r = uygula(o, e, KD);
        if (!r.kabul) continue;
        o = r.oyun;
        const anahtar = `${o.durum.evre}|${o.durum.aktifMesaj?.adim ?? ''}|${o.durum.aktifMesaj?.soru ? 's' : ''}|${o.durum.aktifMesaj?.hedefli ?? ''}`;
        if (gorulen.has(anahtar) && o.durum.evre !== 'aksam') continue;
        gorulen.add(anahtar);
        for (const p of o.durum.oyuncular) {
          const html = ciz(o, p.id);
          expect(html.length).toBeGreaterThan(100);
        }
      }
      expect(o.durum.evre).toBe('bitis');
      expect(ciz(o, 'p0')).toContain('HAFTA FİŞİ');
      expect([...gorulen].some((k) => k.startsWith('aksam|mercek'))).toBe(true);
    });
  }
});

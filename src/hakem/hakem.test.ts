import { describe, expect, it } from 'vitest';
import { KD } from '../veri/kartlar';
import { yeniOyun } from '../motor/uygula';
import { eylemiIsle } from './hakem';
import type { Depo, LobiKaydi, Makbuz, OdaMeta } from './depo';

/** In-memory Depo that, like RTDB, drops null and empty arrays on write. */
function belleDepo(meta: OdaMeta) {
  const strip = (x: unknown) =>
    x === undefined || x === null ? null :
    JSON.parse(JSON.stringify(x, (_k, v) => (v === null || (Array.isArray(v) && v.length === 0) ? undefined : v)));
  const db = {
    oyun: null as unknown, meta: { ...meta }, makbuz: {} as Record<string, Makbuz>,
    lobi: null as LobiKaydi | null, uyeler: new Set<string>(),
  };
  const depo: Depo = {
    async oyunuGuncelle(_kod, f) {
      const r = f(strip(db.oyun));
      if (r === undefined) return { yazildi: false };
      db.oyun = strip(r);
      return { yazildi: true };
    },
    async metaOku() { return db.meta; },
    async metaGuncelle(_k, a) { db.meta = { ...db.meta, ...a }; },
    async makbuzYaz(_k, id, m) { db.makbuz[id] = m; },
    async lobiYaz(_k, k) { db.lobi = k; },
    async uyeSil(_k, uid) { db.uyeler.delete(uid); },
  };
  return { db, depo };
}

const META: OdaMeta = {
  kod: 'ABCD', olusturan: 'p0', hakemModu: 'istemci', hakemUid: 'p0', gorunurluk: 'acik', asama: 'lobi', olusturma: 1,
};

describe('eylemiIsle', () => {
  it('applies actions through a database-like store and writes receipts', async () => {
    const { db, depo } = belleDepo(META);
    db.oyun = yeniOyun({ kod: 'ABCD', evSahibi: 'p0', evSahibiAd: 'Ev', tohum: 9, kapasite: 2 });
    let t = 1000;
    const gonder = (id: string, e: object) => eylemiIsle(depo, KD, 'ABCD', id, { ...e, zaman: t++ });

    await gonder('e1', { oyuncu: 'p1', tur: 'katil', veri: { ad: 'Bir' } });
    expect(db.makbuz.e1).toEqual({ kabul: true, surum: 1 });
    expect(db.lobi?.oyuncuSayisi).toBe(2);

    db.uyeler.add('p2');
    await gonder('e2', { oyuncu: 'p2', tur: 'katil', veri: { ad: 'Fazla' } });
    expect(db.makbuz.e2.neden).toBe('odaDolu');
    expect(db.uyeler.has('p2')).toBe(false);

    await gonder('e3', { oyuncu: 'p0', tur: 'karakterSec', veri: { karakter: 'elif' } });
    await gonder('e4', { oyuncu: 'p1', tur: 'karakterSec', veri: { karakter: 'mert' } });
    await gonder('e5', { oyuncu: 'p0', tur: 'basla' });
    expect(db.makbuz.e5.kabul).toBe(true);
    expect(db.meta.asama).toBe('oyunda');
    expect(db.lobi).toBeNull();

    // the game keeps going after the round trip through the store
    await gonder('e6', { oyuncu: 'p1', tur: 'hazirim' });
    expect(db.makbuz.e6.kabul).toBe(true);
  });

  it('rejects malformed queue entries without throwing', async () => {
    const { db, depo } = belleDepo(META);
    db.oyun = yeniOyun({ kod: 'ABCD', evSahibi: 'p0', evSahibiAd: 'Ev', tohum: 9 });
    await eylemiIsle(depo, KD, 'ABCD', 'x1', { oyuncu: 'p0', tur: 'katil', zaman: 5 }); // no veri
    expect(db.makbuz.x1).toMatchObject({ kabul: false, neden: 'hata' });
    await eylemiIsle(depo, KD, 'ABCD', 'x2', { tur: 'basla' });
    expect(db.makbuz.x2).toMatchObject({ kabul: false, neden: 'kuralDisi' });
    await eylemiIsle(depo, KD, 'ABCD', 'x3', { oyuncu: 'p0', tur: 'ucmak', veri: null, zaman: 6 });
    expect(db.makbuz.x3).toMatchObject({ kabul: false });
  });
});

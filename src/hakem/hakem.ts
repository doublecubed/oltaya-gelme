// The referee: processes one queued action. The host's browser calls eylemiIsle now;
// a Cloud Function will call the same function later. Idempotency (skipping actions
// that already have a receipt) is the caller's job, since it knows which receipts exist.

import type { Oyun } from '../motor/durum';
import type { Eylem, RedNedeni } from '../motor/eylem';
import type { KartDizini } from '../motor/kartlar';
import { normallestir } from '../motor/normal';
import { uygula } from '../motor/uygula';
import { veritabaninaHazirla, type Depo, type Makbuz } from './depo';

/** Turn a raw queue entry into an Eylem, or null if it is malformed. */
export function eylemNormal(ham: unknown): Eylem | null {
  if (!ham || typeof ham !== 'object') return null;
  const h = ham as Record<string, unknown>;
  if (typeof h.oyuncu !== 'string' || typeof h.tur !== 'string' || typeof h.zaman !== 'number') return null;
  return {
    oyuncu: h.oyuncu, tur: h.tur, zaman: h.zaman,
    veri: h.veri ?? null,
    baglam: (h.baglam as Eylem['baglam']) ?? null,
  } as Eylem;
}

export type IslemSonucu = { makbuz: Makbuz; oyun: Oyun | null };

export async function eylemiIsle(depo: Depo, kd: KartDizini, kod: string, eylemId: string, ham: unknown): Promise<IslemSonucu> {
  const eylem = eylemNormal(ham);
  let makbuz: Makbuz = { kabul: false, neden: 'kuralDisi', surum: 0 };
  let yeni: Oyun | null = null;

  if (eylem) {
    await depo.oyunuGuncelle(kod, (mevcut) => {
      const oyun = normallestir(mevcut as Record<string, unknown> | null);
      if (!oyun) {
        // Not loaded yet (or no game). Returning the value unchanged lets the database
        // retry with the real value if our local copy was stale.
        makbuz = { kabul: false, neden: 'oyuncuYok', surum: 0 };
        yeni = null;
        return mevcut ?? null;
      }
      let r;
      try {
        r = uygula(oyun, eylem, kd);
      } catch {
        // Malformed payload (e.g. missing veri): reject instead of crashing the loop.
        makbuz = { kabul: false, neden: 'hata', surum: oyun.durum.surum };
        yeni = null;
        return undefined;
      }
      if (!r.kabul) {
        makbuz = { kabul: false, neden: r.neden as RedNedeni, surum: oyun.durum.surum };
        yeni = null;
        return undefined;
      }
      makbuz = { kabul: true, surum: r.oyun.durum.surum };
      yeni = r.oyun;
      return veritabaninaHazirla(r.oyun);
    });
  }

  // Room bookkeeping first, so a client that sees the receipt also sees its effects.
  if (eylem) await yanEtkiler(depo, kod, eylem, makbuz, yeni).catch(() => {});
  await depo.makbuzYaz(kod, eylemId, makbuz);
  return { makbuz, oyun: yeni };
}

/** Room bookkeeping outside the game node: lobby listing, room stage, removing rejected joiners. */
async function yanEtkiler(depo: Depo, kod: string, e: Eylem, m: Makbuz, oyun: Oyun | null) {
  if (!m.kabul) {
    if (e.tur === 'katil' && m.neden === 'odaDolu') await depo.uyeSil(kod, e.oyuncu);
    return;
  }
  if (!oyun) return;
  const d = oyun.durum;
  const meta = await depo.metaOku(kod);
  if (!meta) return;
  if (d.evre === 'lobi') {
    if (meta.gorunurluk === 'acik') {
      const ev = d.oyuncular.find((p) => p.id === d.evSahibi);
      await depo.lobiYaz(kod, {
        ad: ev?.ad ?? '?', oyuncuSayisi: d.oyuncular.length, kapasite: d.kapasite, mod: d.mod,
        olusturma: meta.olusturma, sonAktivite: e.zaman,
      });
    }
    if (meta.kapasite !== d.kapasite) await depo.metaGuncelle(kod, { kapasite: d.kapasite });
    return;
  }
  if (e.tur === 'basla') {
    await depo.metaGuncelle(kod, { asama: 'oyunda' });
    await depo.lobiYaz(kod, null);
  }
  if (d.evre === 'bitis' && meta.asama !== 'bitti') await depo.metaGuncelle(kod, { asama: 'bitti' });
}

// Bots and a game driver for tests and the smoke simulation (tests/CI only).
// "akilli" approximates sim.py's careful strategy; "rastgele" picks random actions
// to shake out invalid states.

import type { Eylem, EylemGovdesi } from '../motor/eylem';
import type { KartDizini } from '../motor/kartlar';
import { HESAPLAR, type Oyun, type Oyuncu } from '../motor/durum';
import { rngYeni, sec, sonraki, type Rng } from '../motor/rng';
import { uygula, yeniOyun } from '../motor/uygula';

export type Strateji = 'akilli' | 'rastgele' | 'hepsiniEngelle' | 'hepsineUy' | 'hepsiniDogrula';

type Oneri = { oyuncu: string } & EylemGovdesi;

export type OyunSonucu = {
  oyun: Oyun;
  eylemler: Eylem[];
  reddedilen: number;
  adim: number;
};

export type OyunAyari = { tohum: number; n: number; strateji: Strateji; mod?: 'tam' | 'ders'; dogruluk?: number };

const KARAKTERLER = ['nermin', 'elif', 'mert', 'deniz', 'hasan'];

export function oyunOyna(kd: KartDizini, a: OyunAyari): OyunSonucu {
  const bot = rngYeni(a.tohum ^ 0x9e3779b9);
  let zaman = 1_000_000;
  let oyun = yeniOyun({ kod: 'TEST', evSahibi: 'p0', evSahibiAd: 'Oyuncu 0', tohum: a.tohum, mod: a.mod });
  const eylemler: Eylem[] = [];
  let reddedilen = 0;
  const gonder = (o: Oneri): boolean => {
    const e = { ...o, zaman } as Eylem;
    const r = uygula(oyun, e, kd);
    if (r.kabul) { oyun = r.oyun; eylemler.push(e); return true; }
    reddedilen++;
    return false;
  };
  degistirme.clear();
  for (let i = 1; i < a.n; i++) gonder({ oyuncu: `p${i}`, tur: 'katil', veri: { ad: `Oyuncu ${i}` } });
  for (let i = 0; i < a.n; i++) gonder({ oyuncu: `p${i}`, tur: 'karakterSec', veri: { karakter: KARAKTERLER[i] } });
  if (!gonder({ oyuncu: 'p0', tur: 'basla' })) throw new Error('basla reddedildi');

  let adim = 0;
  while (oyun.durum.evre !== 'bitis') {
    if (++adim > 20_000) throw new Error('oyun bitmedi');
    zaman += 500;
    let ilerledi = false;
    for (let dene = 0; dene < (a.strateji === 'rastgele' ? 8 : 1) && !ilerledi; dene++) {
      const oneri = a.strateji === 'rastgele' ? rastgeleOneri(oyun, kd, bot) : akilliOneri(oyun, kd, bot, a);
      ilerledi = !!oneri && gonder(oneri);
    }
    if (ilerledi) continue;
    // Nothing to do, or the bot's idea was rejected: let the timer run out.
    const s = oyun.durum.sayac;
    if (!s) throw new Error(`sayaç yok: ${oyun.durum.evre}`);
    zaman = Math.max(zaman, s.bitis);
    if (!gonder({ oyuncu: 'p0', tur: 'sureDoldu', veri: { anahtar: s.anahtar } })) throw new Error('sureDoldu reddedildi');
  }
  return { oyun, eylemler, reddedilen, adim };
}

// ------------------------------------------------------------------ careful bot

export function akilliOneri(oyun: Oyun, kd: KartDizini, r: Rng, a: OyunAyari): Oneri | null {
  const d = oyun.durum;
  if (d.evre === 'kurulum' || d.evre === 'sabah' || d.evre === 'gece') {
    const p = d.oyuncular.find((x) => !x.hazir);
    return p ? { oyuncu: p.id, tur: 'hazirim' } : null;
  }
  if (d.evre === 'gunduz') {
    for (const p of d.oyuncular) {
      if (p.hazir) continue;
      return gunduzOneri(oyun, kd, p) ?? { oyuncu: p.id, tur: 'hazirim' };
    }
    return null;
  }
  if (d.evre === 'aksam' && d.aktifMesaj) {
    const am = d.aktifMesaj;
    const oz = oyun.ozel[am.hedef];
    const olta = !!oyun.hakem.mesaj?.olta;
    switch (am.adim) {
      case 'tahmin': {
        const acc = Math.min(0.97, (a.dogruluk ?? 0.72) + 0.02 * d.gun + (am.hedefli ? 0 : 0.07));
        const inanc = sonraki(r) < acc ? olta : !olta;
        return { oyuncu: am.hedef, tur: 'ilkTahmin', veri: { deger: inanc ? 'olta' : 'gercek' } };
      }
      case 'tartisma':
      case 'karar': {
        if (am.adim === 'tartisma' && am.sorulabilir && !am.soru && !am.hedefli) return { oyuncu: am.hedef, tur: 'sor' };
        if (am.soru?.ulasildi && am.soru.cevap === null) {
          const ip = oyun.ozel[am.soru.kime]?.soruIpucu;
          return { oyuncu: am.soru.kime, tur: 'cevapVer', veri: { benYazdim: !!ip?.benYazdim } };
        }
        let inancOlta = oz?.ilkTahmin === 'olta';
        if (am.soru?.cevap) inancOlta = am.soru.cevap === 'yazmadim';
        const deger =
          a.strateji === 'hepsineUy' ? 'uy' :
          a.strateji === 'hepsiniDogrula' ? 'dogrula' :
          a.strateji === 'hepsiniEngelle' ? (d.bildirJetonu > 0 ? 'engelle' : 'dogrula') :
          inancOlta ? (d.bildirJetonu > 0 ? 'engelle' : 'dogrula') : 'uy';
        return { oyuncu: am.hedef, tur: 'karar', veri: { deger } };
      }
      case 'mercek':
        return { oyuncu: am.hedef, tur: 'devam' };
    }
  }
  return null;
}

// Bots swap at most two sharing tasks per day (otherwise they could cycle forever).
const degistirme = new Map<string, number>();

function gunduzOneri(oyun: Oyun, kd: KartDizini, p: Oyuncu): Oneri | null {
  const d = oyun.durum;
  const oz = oyun.ozel[p.id];
  const etki = (d.gunKarti && kd.gun.get(d.gunKarti)?.etki) || {};
  // 1. recover fallen accounts (each costs index every night)
  const dusen = p.hesaplar.find((h) => h.dustu);
  if (dusen && p.zaman >= 2) return { oyuncu: p.id, tur: 'kurtar', veri: { hesap: dusen.tur } };
  // 2. protect against tonight's announced scans
  for (const tid of d.taramalar) {
    const t = kd.tarama.get(tid)!;
    const h = p.hesaplar.find((x) => x.tur === t.hesap)!;
    if (h.dustu) continue;
    const acik = t.kosul === 'kilit' ? !h.kilit : t.kosul === 'parola' ? h.parola === 0 : p.vitrin.length > 0 && !h.kilit;
    if (!acik) continue;
    if (t.kosul === 'parola') {
      if (oz.kelimeler.length) return { oyuncu: p.id, tur: 'parolaKoy', veri: { hesap: h.tur, kelimeyle: true } };
      if (p.zaman >= 1 || p.bedava.parola > 0) return { oyuncu: p.id, tur: 'parolaKoy', veri: { hesap: h.tur, kelimeyle: false } };
    } else if (p.zaman >= 1) {
      return { oyuncu: p.id, tur: 'kilitTak', veri: { hesap: h.tur } };
    }
  }
  // 3. a free help is free index
  if (p.bedava.yardim > 0 && !d.yardimBonusuAlindi) {
    for (const q of d.oyuncular) {
      if (q.id === p.id) continue;
      const h = q.hesaplar.find((x) => !x.dustu && !x.kilit);
      if (h) return { oyuncu: p.id, tur: 'yardimEt', veri: { oyuncu: q.id, hesap: h.tur, tur: 'kilit' } };
    }
  }
  // 4. tasks
  for (const kart of oz.eldekiGorevler) {
    const g = kd.gorev.get(kart)!;
    const swapKey = `${d.gun}:${p.id}`;
    if (g.paylasim && p.koltuk !== 0 && oyun.hakem.gorevDestesi.length > 0 && (degistirme.get(swapKey) ?? 0) < 2) {
      degistirme.set(swapKey, (degistirme.get(swapKey) ?? 0) + 1);
      return { oyuncu: p.id, tur: 'gorevDegistir', veri: { kart } };
    }
    if (p.zaman >= 2) return { oyuncu: p.id, tur: 'gorevYap', veri: { kart, yol: 'guvenli' } };
    if (p.zaman === 1 && !etki.kestirme_yok) return { oyuncu: p.id, tur: 'gorevYap', veri: { kart, yol: 'kestirme' } };
  }
  // 5. spare Time: lock something
  if (p.zaman >= 1) {
    const h = p.hesaplar.find((x) => !x.dustu && !x.kilit);
    if (h) return { oyuncu: p.id, tur: 'kilitTak', veri: { hesap: h.tur } };
  }
  return null;
}

// ------------------------------------------------------------------ random bot

function rastgeleOneri(oyun: Oyun, kd: KartDizini, r: Rng): Oneri | null {
  const d = oyun.durum;
  const ids = d.oyuncular.map((p) => p.id);
  const kim = sec(r, ids);
  const p = d.oyuncular.find((x) => x.id === kim)!;
  const oz = oyun.ozel[kim];
  const hesap = sec(r, HESAPLAR);
  const adaylar: Oneri[] = [
    { oyuncu: kim, tur: 'hazirim' },
    { oyuncu: kim, tur: 'kelimeCek' },
    { oyuncu: kim, tur: 'kilitTak', veri: { hesap } },
    { oyuncu: kim, tur: 'kurtar', veri: { hesap } },
    { oyuncu: kim, tur: 'parolaKoy', veri: { hesap, kelimeyle: sonraki(r) < 0.5 } },
    { oyuncu: kim, tur: 'yardimEt', veri: { oyuncu: sec(r, ids), hesap, tur: sonraki(r) < 0.5 ? 'kilit' : 'parola' } },
    { oyuncu: kim, tur: 'ilkTahmin', veri: { deger: sonraki(r) < 0.5 ? 'olta' : 'gercek' } },
    { oyuncu: kim, tur: 'sor' },
    { oyuncu: kim, tur: 'kararaGec' },
    { oyuncu: kim, tur: 'cevapVer', veri: { benYazdim: sonraki(r) < 0.5 } },
    { oyuncu: kim, tur: 'karar', veri: { deger: sec(r, ['uy', 'dogrula', 'engelle'] as const) } },
    { oyuncu: kim, tur: 'devam' },
    { oyuncu: kim, tur: 'evreIlerlet' },
  ];
  if (oz?.eldekiGorevler.length) {
    const kart = sec(r, oz.eldekiGorevler);
    adaylar.push({ oyuncu: kim, tur: 'gorevYap', veri: { kart, yol: sonraki(r) < 0.5 ? 'guvenli' : 'kestirme' } });
    adaylar.push({ oyuncu: kim, tur: 'gorevDegistir', veri: { kart } });
  }
  if (d.aktifMesaj && sonraki(r) < 0.6) {
    // bias towards the target so evenings progress
    const am = d.aktifMesaj;
    return sec(r, adaylar.filter((x) => ['ilkTahmin', 'karar', 'devam', 'sor', 'kararaGec'].includes(x.tur)).map((x) => ({ ...x, oyuncu: am.hedef })));
  }
  void p;
  void kd;
  return sec(r, adaylar);
}

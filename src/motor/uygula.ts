// The rules engine: (oyun, eylem, kartlar) -> new oyun, or a rejection.
// Pure: no DOM, network, clock or Math.random. All randomness comes from the
// seeded generator stored in oyun.hakem.rng; all time from eylem.zaman.

import {
  bosOyuncu, bosOzel, bosIstatistik, HESAPLAR,
  type Durum, type HakemDurum, type Hesap, type HesapTuru, type Karar, type MesajAdimi, type Oyun,
  type Oyuncu, type Ozel, type VitrinTuru,
} from './durum';
import type { Eylem, RedNedeni } from './eylem';
import type { GunKarti, KarakterKarti, KartDizini } from './kartlar';
import {
  altinKural, ELE_BAHANE, ELE_GONDEREN_ALT, ELE_ISTEKLER, hedefliMi, kargoMu,
  mesajKur, metinOlustur,
} from './mesaj';
import { karistir, sec, type Rng } from './rng';
import { sahteDoldur } from './sahte';
import { SURE } from './zamanlama';

export type Sonuc = { kabul: true; oyun: Oyun } | { kabul: false; neden: RedNedeni };

class Red extends Error {
  constructor(public neden: RedNedeni) { super(neden); }
}
function red(neden: RedNedeni): never {
  throw new Red(neden);
}
function sart(kosul: unknown, neden: RedNedeni): asserts kosul {
  if (!kosul) red(neden);
}

type Ctx = { o: Oyun; d: Durum; h: HakemDurum; kd: KartDizini; rng: Rng; simdi: number };

// ------------------------------------------------------------------ creation

export type YeniOyunAyarlari = {
  kod: string; evSahibi: string; evSahibiAd: string; tohum: number;
  mod?: 'tam' | 'ders'; kapasite?: number;
};

export function yeniOyun(a: YeniOyunAyarlari): Oyun {
  const durum: Durum = {
    surum: 0, kod: a.kod, evSahibi: a.evSahibi, mod: a.mod ?? 'tam', kapasite: a.kapasite ?? 5,
    sureCarpani: 1, gun: 0, gunSayisi: 0, evre: 'lobi', sayac: null, endeks: 0, gorev: 0, gorevHedefi: 0,
    gunKarti: null, taramalar: [], oyuncular: [bosOyuncu(a.evSahibi, adTemizle(a.evSahibiAd), 0)],
    aksamSirasi: [], aktifMesaj: null, bildirJetonu: 0, yardimBonusuAlindi: false,
    ilkBildirBonusuAlindi: false, geceSonucu: null, endeksGecmisi: [], istatistik: bosIstatistik(),
    sonuc: null, bitisNedeni: null,
  };
  const hakem: HakemDurum = { tohum: a.tohum >>> 0, rng: a.tohum >>> 0, gorevDestesi: [], gunDestesi: [], ele: [], mesaj: null };
  return { durum, ozel: { [a.evSahibi]: bosOzel() }, hakem };
}

function adTemizle(ad: string): string {
  return String(ad ?? '').trim().replace(/\s+/g, ' ').slice(0, 20);
}

// ------------------------------------------------------------------ entry point

export function uygula(oyun: Oyun, e: Eylem, kd: KartDizini): Sonuc {
  const o = structuredClone(oyun);
  const rng: Rng = { durum: o.hakem.rng };
  const c: Ctx = { o, d: o.durum, h: o.hakem, kd, rng, simdi: e.zaman };
  try {
    baglamKontrol(c, e);
    isle(c, e);
  } catch (err) {
    if (err instanceof Red) return { kabul: false, neden: err.neden };
    throw err;
  }
  o.hakem.rng = rng.durum;
  o.durum.surum += 1;
  return { kabul: true, oyun: o };
}

function baglamKontrol(c: Ctx, e: Eylem) {
  const b = e.baglam;
  if (!b) return;
  if (b.gun !== c.d.gun || b.evre !== c.d.evre) red('eskiBaglam');
  if (b.mesajNo !== undefined && b.mesajNo !== null && b.mesajNo !== c.d.aktifMesaj?.no) red('eskiBaglam');
}

function isle(c: Ctx, e: Eylem) {
  if (e.tur !== 'katil') oyuncu(c, e.oyuncu); // every other action needs a seat
  switch (e.tur) {
    case 'katil': return katil(c, e.oyuncu, e.veri.ad);
    case 'ayril': return ayril(c, e.oyuncu);
    case 'koltukDiz': return koltukDiz(c, e.oyuncu, e.veri.sira);
    case 'karakterSec': return karakterSec(c, e.oyuncu, e.veri.karakter);
    case 'ayarla': return ayarla(c, e.oyuncu, e.veri);
    case 'basla': return basla(c, e.oyuncu);
    case 'gorevYap': return gorevYap(c, e.oyuncu, e.veri.kart, e.veri.yol);
    case 'gorevDegistir': return gorevDegistir(c, e.oyuncu, e.veri.kart);
    case 'kelimeCek': return kelimeCek(c, e.oyuncu);
    case 'parolaKoy': return parolaKoy(c, e.oyuncu, e.veri.hesap, e.veri.kelimeyle, e.veri.kelime);
    case 'kilitTak': return kilitTak(c, e.oyuncu, e.veri.hesap);
    case 'yardimEt': return yardimEt(c, e.oyuncu, e.veri.oyuncu, e.veri.hesap, e.veri.tur);
    case 'kurtar': return kurtar(c, e.oyuncu, e.veri.hesap);
    case 'hazirim': return hazirim(c, e.oyuncu, e.veri?.deger ?? true);
    case 'ilkTahmin': return ilkTahmin(c, e.oyuncu, e.veri.deger);
    case 'kararaGec': return kararaGecEylem(c, e.oyuncu);
    case 'sor': return sor(c, e.oyuncu);
    case 'cevapVer': return cevapVer(c, e.oyuncu, e.veri.benYazdim);
    case 'karar': return kararEylem(c, e.oyuncu, e.veri.deger);
    case 'devam': return devam(c, e.oyuncu);
    case 'evreIlerlet': return evreIlerlet(c, e.oyuncu);
    case 'sureDoldu': return sureDoldu(c, e.veri.anahtar);
    default: red('bilinmeyenEylem');
  }
}

// ------------------------------------------------------------------ helpers

function oyuncu(c: Ctx, id: string): Oyuncu {
  const p = c.d.oyuncular.find((x) => x.id === id);
  if (!p) red('oyuncuYok');
  return p;
}
function ozel(c: Ctx, id: string): Ozel {
  return (c.o.ozel[id] ??= bosOzel());
}
function evSahibiMi(c: Ctx, id: string) {
  sart(c.d.evSahibi === id, 'yetkiYok');
}
function evre(c: Ctx, ...izinli: Durum['evre'][]) {
  sart(izinli.includes(c.d.evre), 'yanlisEvre');
}
function karakter(c: Ctx, p: Oyuncu): KarakterKarti {
  const k = p.karakter ? c.kd.karakter.get(p.karakter) : undefined;
  if (!k) throw new Error(`karakter yok: ${p.id}`);
  return k;
}
function hesap(p: Oyuncu, tur: HesapTuru): Hesap {
  const h = p.hesaplar.find((x) => x.tur === tur);
  if (!h) red('gecersizHedef');
  return h;
}
function gunEtki(c: Ctx): GunKarti['etki'] {
  return (c.d.gunKarti && c.kd.gun.get(c.d.gunKarti)?.etki) || {};
}
function sayacKur(c: Ctx, adim: string, sn: number) {
  const no = c.d.aktifMesaj?.no ?? '-';
  c.d.sayac = { anahtar: `${c.d.gun}|${c.d.evre}|${no}|${adim}`, bitis: c.simdi + Math.round(sn * 1000 * c.d.sureCarpani) };
}
function harca(p: Oyuncu, miktar: number) {
  sart(p.zaman >= miktar, 'yetersizZaman');
  p.zaman -= miktar;
}
function kelimeVer(c: Ctx, id: string, adet: number) {
  const oz = ozel(c, id);
  for (let i = 0; i < adet; i++) oz.kelimeler.push(sec(c.rng, c.kd.k.kelimeler));
  oyuncu(c, id).kelimeSayisi = oz.kelimeler.length;
}
function endeksDegis(c: Ctx, fark: number) {
  c.d.endeks = Math.max(0, Math.min(c.kd.k.sayilar.endeks_tavan, c.d.endeks + fark));
}
function hesapDusur(c: Ctx, p: Oyuncu, h: Hesap) {
  h.dustu = true;
  c.h.ele.push(p.id);
  c.d.istatistik.dusenHesap++;
}
function gorevCek(c: Ctx): string | null {
  return c.h.gorevDestesi.shift() ?? null;
}
/** The password word a weak password is made from: a Showcase item (GDD "Kişisel kartlar"). */
function vitrinKelimesi(k: KarakterKarti): string | null {
  const v = k.vitrin.evcil ?? k.vitrin.takim ?? k.vitrin.semt;
  return v ? v.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]/gu, '') : null;
}

// ------------------------------------------------------------------ lobby

function katil(c: Ctx, id: string, ad: string) {
  evre(c, 'lobi');
  const temiz = adTemizle(ad);
  sart(temiz.length > 0, 'kuralDisi');
  const var_ = c.d.oyuncular.find((x) => x.id === id);
  if (var_) { var_.ad = temiz; return; }
  sart(c.d.oyuncular.length < c.d.kapasite, 'odaDolu');
  c.d.oyuncular.push(bosOyuncu(id, temiz, c.d.oyuncular.length));
  c.o.ozel[id] = bosOzel();
}

function ayril(c: Ctx, id: string) {
  evre(c, 'lobi');
  sart(id !== c.d.evSahibi, 'kuralDisi');
  c.d.oyuncular = c.d.oyuncular.filter((x) => x.id !== id);
  c.d.oyuncular.forEach((p, i) => (p.koltuk = i));
  delete c.o.ozel[id];
}

function koltukDiz(c: Ctx, id: string, sira: string[]) {
  evre(c, 'lobi');
  evSahibiMi(c, id);
  const mevcut = c.d.oyuncular.map((p) => p.id).sort();
  sart(Array.isArray(sira) && sira.length === mevcut.length && [...sira].sort().every((x, i) => x === mevcut[i]), 'kuralDisi');
  c.d.oyuncular = sira.map((pid, i) => ({ ...oyuncu(c, pid), koltuk: i }));
}

function karakterSec(c: Ctx, id: string, k: string | null) {
  evre(c, 'lobi');
  if (k !== null) {
    sart(c.kd.karakter.has(k), 'kuralDisi');
    sart(!c.d.oyuncular.some((p) => p.id !== id && p.karakter === k), 'kuralDisi');
  }
  oyuncu(c, id).karakter = k;
}

function ayarla(c: Ctx, id: string, v: { mod?: 'tam' | 'ders'; kapasite?: number; sureCarpani?: number }) {
  evre(c, 'lobi');
  evSahibiMi(c, id);
  if (v.mod !== undefined) { sart(v.mod === 'tam' || v.mod === 'ders', 'kuralDisi'); c.d.mod = v.mod; }
  if (v.kapasite !== undefined) {
    sart(Number.isInteger(v.kapasite) && v.kapasite >= 2 && v.kapasite <= 5 && v.kapasite >= c.d.oyuncular.length, 'kuralDisi');
    c.d.kapasite = v.kapasite;
  }
  if (v.sureCarpani !== undefined) { sart(v.sureCarpani === 1 || v.sureCarpani === 1.5, 'kuralDisi'); c.d.sureCarpani = v.sureCarpani; }
}

function basla(c: Ctx, id: string) {
  evre(c, 'lobi');
  evSahibiMi(c, id);
  const n = c.d.oyuncular.length;
  sart(n >= 2 && n <= 5, 'kuralDisi');
  sart(c.d.oyuncular.every((p) => p.karakter), 'kuralDisi');
  const s = c.kd.k.sayilar;
  const tam = c.d.mod === 'tam';
  c.d.gunSayisi = tam ? s.gun : s.ders_modu_gun;
  c.d.gorevHedefi = Math.round(((tam ? s.gorev_hedefi_4kisi : s.ders_modu_gorev) * n) / 4);
  c.d.endeks = s.baslangic_endeks;
  c.d.gun = 0;
  c.h.gorevDestesi = karistir(c.rng, c.kd.k.gorev.map((x) => x.id));
  c.h.gunDestesi = karistir(c.rng, c.kd.k.gun.map((x) => x.id));
  for (const p of c.d.oyuncular) {
    const k = karakter(c, p);
    const oz = ozel(c, p.id);
    p.hesaplar = HESAPLAR.map((tur) => ({ tur, parola: Math.max(0, Math.min(3, k.parola[tur] ?? 0)), kilit: false, dustu: false }));
    const ilk = vitrinKelimesi(k);
    for (const h of p.hesaplar) {
      const kel: string[] = [];
      kel.push(ilk ?? sec(c.rng, c.kd.k.kelimeler));
      while (kel.length < h.parola + 1) kel.push(sec(c.rng, c.kd.k.kelimeler));
      oz.parolaKelimeleri[h.tur] = kel;
    }
    oz.kelimeler = [];
    kelimeVer(c, p.id, s.baslangic_kelime);
    oz.eldekiGorevler = [gorevCek(c), gorevCek(c)].filter((x): x is string => !!x);
    p.hazir = false;
  }
  c.d.evre = 'kurulum';
  sayacKur(c, 'kurulum', SURE.kurulum);
}

// ------------------------------------------------------------------ phase flow

function hazirim(c: Ctx, id: string, deger: boolean) {
  evre(c, 'kurulum', 'sabah', 'gunduz', 'gece');
  oyuncu(c, id).hazir = !!deger;
  if (c.d.oyuncular.every((p) => p.hazir)) ilerle(c);
}

function evreIlerlet(c: Ctx, id: string) {
  evSahibiMi(c, id);
  if (c.d.evre === 'aksam') {
    sart(c.d.aktifMesaj?.adim === 'mercek', 'yanlisEvre');
    return sonrakiMesaj(c);
  }
  evre(c, 'kurulum', 'sabah', 'gunduz', 'gece');
  ilerle(c);
}

function sureDoldu(c: Ctx, anahtar: string) {
  sart(c.d.sayac && c.d.sayac.anahtar === anahtar, 'eskiBaglam');
  sart(c.simdi >= c.d.sayac.bitis, 'sureDolmadi');
  if (c.d.evre === 'aksam') {
    const am = c.d.aktifMesaj;
    sart(am, 'yanlisEvre');
    switch (am.adim) {
      case 'tahmin': return tartismayaGec(c);
      case 'tartisma': return kararAdimi(c);
      case 'karar': return kararUygula(c, 'dogrula'); // GDD: an unanswered message counts as Verify
      case 'mercek': return sonrakiMesaj(c);
    }
  }
  evre(c, 'kurulum', 'sabah', 'gunduz', 'gece');
  ilerle(c);
}

function ilerle(c: Ctx) {
  switch (c.d.evre) {
    case 'kurulum': return sabahaGec(c);
    case 'sabah': return gunduzeGec(c);
    case 'gunduz': return aksamaGec(c);
    case 'gece': return geceSonrasi(c);
    default: red('yanlisEvre');
  }
}

function taramaSirasi(c: Ctx, gun: number): string[] {
  const t = c.kd.k.tarama;
  const ids = [t[gun % t.length].id];
  if (gun >= c.kd.k.sayilar.tarama_artisi_gunden - 1) ids.push(t[(gun + 3) % t.length].id);
  return ids;
}

function sabahaGec(c: Ctx) {
  c.d.evre = 'sabah';
  if (c.h.gunDestesi.length === 0) c.h.gunDestesi = karistir(c.rng, c.kd.k.gun.map((x) => x.id));
  c.d.gunKarti = c.h.gunDestesi.shift() ?? null;
  c.d.taramalar = taramaSirasi(c, c.d.gun);
  c.d.aktifMesaj = null;
  c.d.aksamSirasi = [];
  c.d.oyuncular.forEach((p) => (p.hazir = false));
  sayacKur(c, 'sabah', SURE.sabah);
}

function gunduzeGec(c: Ctx) {
  const s = c.kd.k.sayilar;
  const etki = gunEtki(c);
  c.d.evre = 'gunduz';
  c.d.yardimBonusuAlindi = false;
  c.d.geceSonucu = null;
  for (const p of c.d.oyuncular) {
    const k = karakter(c, p);
    const taban = etki.zaman_sabit ?? s.gunluk_zaman + (etki.zaman ?? 0);
    p.zaman = Math.max(1, taban - p.yarinEksik);
    p.yarinEksik = 0;
    p.hazir = false;
    p.bedava = {
      parola: (k.yetenek_kod.bedava_parola ?? 0) + (etki.bedava_parola ?? 0),
      yardim: (k.yetenek_kod.bedava_yardim ?? 0) + (etki.bedava_yardim ?? 0),
      dogrula: k.yetenek_kod.bedava_dogrula_kanal ? (k.yetenek_kod.gunluk ?? 1) : 0,
    };
  }
  sayacKur(c, 'gunduz', SURE.gunduz);
}

// ------------------------------------------------------------------ day actions

function gorevYap(c: Ctx, id: string, kart: string, yol: 'guvenli' | 'kestirme') {
  evre(c, 'gunduz');
  const p = oyuncu(c, id);
  const oz = ozel(c, id);
  const idx = oz.eldekiGorevler.indexOf(kart);
  sart(idx >= 0, 'kuralDisi');
  const g = c.kd.gorev.get(kart);
  sart(g, 'kuralDisi');
  sart(yol === 'guvenli' || yol === 'kestirme', 'kuralDisi');
  const etki = gunEtki(c);
  const m = c.kd.k.sayilar.maliyet;
  if (yol === 'kestirme') {
    sart(!etki.kestirme_yok, 'kuralDisi');
    harca(p, m.gorev_kestirme);
  } else {
    harca(p, m.gorev_guvenli);
  }
  // Sharing is mandatory for a sharing task (GDD); it opens that Showcase item.
  if (g.paylasim) {
    const deger = karakter(c, p).vitrin[g.paylasim];
    if (deger && !p.vitrin.includes(g.paylasim)) p.vitrin.push(g.paylasim);
  }
  if (yol === 'kestirme') {
    p.kestirme += etki.kestirme_pul ?? 1;
    const acik = p.hesaplar.filter((h) => !h.dustu);
    if (acik.length) {
      const h = sec(c.rng, acik);
      h.kilit = false;
      if (h.parola > 0) {
        h.parola -= 1;
        oz.parolaKelimeleri[h.tur] = oz.parolaKelimeleri[h.tur].slice(0, h.parola + 1);
      }
    }
  }
  c.d.gorev += 1;
  p.gorevSayisi += 1;
  const yeni = gorevCek(c);
  if (yeni) oz.eldekiGorevler[idx] = yeni;
  else oz.eldekiGorevler.splice(idx, 1);
}

function gorevDegistir(c: Ctx, id: string, kart: string) {
  evre(c, 'gunduz');
  const oz = ozel(c, id);
  const idx = oz.eldekiGorevler.indexOf(kart);
  sart(idx >= 0, 'kuralDisi');
  sart(c.kd.gorev.get(kart)?.paylasim, 'kuralDisi');
  sart(c.h.gorevDestesi.length > 0, 'kuralDisi');
  c.h.gorevDestesi.push(kart);
  oz.eldekiGorevler[idx] = gorevCek(c)!;
}

function kelimeCek(c: Ctx, id: string) {
  evre(c, 'gunduz');
  const p = oyuncu(c, id);
  harca(p, c.kd.k.sayilar.maliyet.kelime_cek);
  kelimeVer(c, id, c.kd.k.sayilar.kelime_cek_adet);
}

function parolaKoy(c: Ctx, id: string, tur: HesapTuru, kelimeyle: boolean, kelime?: string) {
  evre(c, 'gunduz');
  const p = oyuncu(c, id);
  const oz = ozel(c, id);
  const h = hesap(p, tur);
  sart(!h.dustu && h.parola < 3, 'kuralDisi');
  let yeni: string;
  if (kelimeyle) {
    const i = kelime !== undefined ? oz.kelimeler.indexOf(kelime) : 0;
    sart(oz.kelimeler.length > 0 && i >= 0, 'kuralDisi');
    yeni = oz.kelimeler.splice(i, 1)[0];
    p.kelimeSayisi = oz.kelimeler.length;
  } else if (p.bedava.parola > 0) {
    p.bedava.parola -= 1;
    yeni = sec(c.rng, c.kd.k.kelimeler);
  } else {
    harca(p, 1);
    yeni = sec(c.rng, c.kd.k.kelimeler);
  }
  h.parola += 1;
  oz.parolaKelimeleri[tur] = [...oz.parolaKelimeleri[tur], yeni];
}

function kilitTak(c: Ctx, id: string, tur: HesapTuru) {
  evre(c, 'gunduz');
  const p = oyuncu(c, id);
  const h = hesap(p, tur);
  sart(!h.dustu && !h.kilit, 'kuralDisi');
  harca(p, c.kd.k.sayilar.maliyet.kilit_tak);
  h.kilit = true;
}

function yardimEt(c: Ctx, id: string, hedefId: string, tur: HesapTuru, ne: 'kilit' | 'parola') {
  evre(c, 'gunduz');
  sart(hedefId !== id, 'gecersizHedef');
  const p = oyuncu(c, id);
  const q = c.d.oyuncular.find((x) => x.id === hedefId);
  sart(q, 'gecersizHedef');
  const h = hesap(q, tur);
  sart(!h.dustu, 'kuralDisi');
  if (ne === 'kilit') sart(!h.kilit, 'kuralDisi');
  else if (ne === 'parola') sart(h.parola < 3, 'kuralDisi');
  else red('kuralDisi');
  if (p.bedava.yardim > 0) p.bedava.yardim -= 1;
  else harca(p, c.kd.k.sayilar.maliyet.yardim_et);
  if (ne === 'kilit') h.kilit = true;
  else {
    h.parola += 1;
    const oz = ozel(c, hedefId);
    oz.parolaKelimeleri[tur] = [...oz.parolaKelimeleri[tur], sec(c.rng, c.kd.k.kelimeler)];
  }
  if (!c.d.yardimBonusuAlindi) {
    c.d.yardimBonusuAlindi = true;
    endeksDegis(c, 1);
  }
}

function kurtar(c: Ctx, id: string, tur: HesapTuru) {
  evre(c, 'gunduz');
  const p = oyuncu(c, id);
  const h = hesap(p, tur);
  sart(h.dustu, 'kuralDisi');
  harca(p, c.kd.k.sayilar.maliyet.kurtar);
  h.dustu = false;
  h.kilit = true;
  // Once none of the player's accounts is compromised, nobody can send messages in their name.
  if (!p.hesaplar.some((x) => x.dustu)) c.h.ele = c.h.ele.filter((x) => x !== id);
}

// ------------------------------------------------------------------ evening

function aksamaGec(c: Ctx) {
  const s = c.kd.k.sayilar;
  c.d.evre = 'aksam';
  c.d.bildirJetonu = s.bildir_jetonu_aksam;
  c.d.ilkBildirBonusuAlindi = false;
  c.d.oyuncular.forEach((p) => (p.hazir = false));
  c.d.aksamSirasi = aksamSirasi(c);
  mesajBaslat(c, 0);
}

/** GDD "Akşam çekilişi". */
function aksamSirasi(c: Ctx): string[] {
  const s = c.kd.k.sayilar;
  const ps = c.d.oyuncular;
  const adet = ps.length + (gunEtki(c).cekilis ?? 0);
  const torba = ps.flatMap((p) => Array<string>(1 + p.vitrin.length + p.kestirme).fill(p.id));
  karistir(c.rng, torba);
  const sira = ps.filter((p) => p.sessizAksam >= s.sessiz_aksam_garantisi).map((p) => p.id);
  for (const id of torba) {
    if (sira.length >= adet) break;
    if (sira.filter((x) => x === id).length < s.aksam_kisi_basi_max_mesaj) sira.push(id);
  }
  return sira.slice(0, adet);
}

function mesajBaslat(c: Ctx, no: number) {
  if (no >= c.d.aksamSirasi.length) return geceyeGec(c);
  const s = c.kd.k.sayilar;
  const hedefId = c.d.aksamSirasi[no];
  const tp = oyuncu(c, hedefId);
  const k = karakter(c, tp);
  const n = c.d.oyuncular.length;
  const sag = c.d.oyuncular[(tp.koltuk + 1) % n];

  let kanal: string;
  let metin;
  let hedefli = false;
  let sorulabilir: string | null = null;
  let tartismaSn: number = s.tartisma_sn;
  let kayit: NonNullable<HakemDurum['mesaj']>;

  const eleIdx = c.h.ele.findIndex((x) => x !== hedefId && c.d.oyuncular.some((p) => p.id === x));
  if (eleIdx >= 0) {
    // A compromised account writes from a "new number" and asks for money.
    const eleId = c.h.ele.splice(eleIdx, 1)[0];
    const ele = oyuncu(c, eleId);
    const b = c.kd.bahane.get(ELE_BAHANE)!;
    const i = c.kd.istek.get(sec(c.rng, ELE_ISTEKLER))!;
    kanal = 'whatsapp';
    metin = { kanal, gonderenAd: ele.ad, gonderenAlt: ELE_GONDEREN_ALT, bahane: b.metin, istek: sahteDoldur(c.rng, i.metin), kodBildirimi: null };
    sorulabilir = eleId;
    kayit = { gonderen: `ELE:${eleId}`, bahane: b.id, istek: i.id, olta: true, altinKural: 3, benYazdim: false };
  } else {
    const m = mesajKur(c.rng, c.kd);
    hedefli = hedefliMi(c.rng, m.b, tp.vitrin, k.vitrin);
    const vd = hedefli && m.b.hitap ? k.vitrin[m.b.hitap as VitrinTuru] : null;
    kanal = m.g.kanal;
    metin = metinOlustur(c.rng, m, sag.ad, hedefli, vd);
    if (m.g.ad.includes('{SAG}')) sorulabilir = sag.id;
    kayit = {
      gonderen: m.g.id, bahane: m.b.id, istek: m.i.id, olta: m.olta, altinKural: altinKural(m.g, m.i),
      benYazdim: sorulabilir ? !m.olta : null,
    };
  }
  if (hedefli) tartismaSn = s.hedefli_sn;
  else {
    const etki = gunEtki(c);
    if (etki.tartisma_sn) tartismaSn = Math.max(tartismaSn, etki.tartisma_sn);
    const yk = k.yetenek_kod;
    if (yk.tartisma_kanal?.includes(kanal) && yk.sn) tartismaSn = Math.max(tartismaSn, yk.sn);
  }

  c.h.mesaj = kayit;
  const oz = ozel(c, hedefId);
  oz.mesaj = metin;
  oz.ilkTahmin = null;
  oz.gizliIz = null;
  c.d.aktifMesaj = {
    no, hedef: hedefId, hedefli, adim: 'tahmin', kanal, metin: null, sorulabilir, soru: null, tartismaSn,
    karar: null, bedavaDogrula: false, olta: null, altinKural: null, gizliIz: null, ilkTahminDogru: null, sonuc: [],
  };
  const ist = c.d.istatistik;
  ist.mesaj++;
  if (kayit.olta) ist.olta++;
  if (hedefli) ist.hedefli++;
  sayacKur(c, 'tahmin', SURE.tahmin);
}

function aktifMesaj(c: Ctx, ...adimlar: MesajAdimi[]) {
  evre(c, 'aksam');
  const am = c.d.aktifMesaj;
  sart(am && adimlar.includes(am.adim), 'yanlisEvre');
  return am;
}

function ilkTahmin(c: Ctx, id: string, deger: 'olta' | 'gercek') {
  const am = aktifMesaj(c, 'tahmin');
  sart(am.hedef === id, 'sirasiDegil');
  sart(deger === 'olta' || deger === 'gercek', 'kuralDisi');
  ozel(c, id).ilkTahmin = deger;
  tartismayaGec(c);
}

function tartismayaGec(c: Ctx) {
  const am = c.d.aktifMesaj!;
  am.adim = 'tartisma';
  // Ordinary messages land on everyone's screen; targeted ones stay with the target.
  if (!am.hedefli) am.metin = ozel(c, am.hedef).mesaj;
  sayacKur(c, 'tartisma', am.tartismaSn);
}

function kararaGecEylem(c: Ctx, id: string) {
  const am = aktifMesaj(c, 'tartisma');
  sart(am.hedef === id, 'sirasiDegil');
  kararAdimi(c);
}

function kararAdimi(c: Ctx) {
  c.d.aktifMesaj!.adim = 'karar';
  sayacKur(c, 'karar', SURE.karar);
}

function sor(c: Ctx, id: string) {
  const am = aktifMesaj(c, 'tartisma');
  sart(am.hedef === id, 'sirasiDegil');
  sart(!am.hedefli && am.sorulabilir && !am.soru, 'kuralDisi');
  const cevap = sec(c.rng, c.kd.k.cevap);
  am.soru = { kime: am.sorulabilir, ulasildi: cevap.ulasildi, cevap: null };
  if (cevap.ulasildi) ozel(c, am.sorulabilir).soruIpucu = { benYazdim: !!c.h.mesaj?.benYazdim };
  c.d.istatistik.soru++;
}

function cevapVer(c: Ctx, id: string, benYazdim: boolean) {
  const am = aktifMesaj(c, 'tartisma', 'karar');
  sart(am.soru && am.soru.kime === id && am.soru.ulasildi && am.soru.cevap === null, 'kuralDisi');
  am.soru.cevap = benYazdim ? 'yazdim' : 'yazmadim';
  ozel(c, id).soruIpucu = null;
}

function kararEylem(c: Ctx, id: string, deger: Karar) {
  const am = aktifMesaj(c, 'tartisma', 'karar');
  sart(am.hedef === id, 'sirasiDegil');
  sart(deger === 'uy' || deger === 'dogrula' || deger === 'engelle', 'kuralDisi');
  if (deger === 'engelle') sart(c.d.bildirJetonu > 0, 'jetonYok');
  kararUygula(c, deger);
}

/** GDD Kurallar → Akşam, step 6. Result codes in am.sonuc are rendered by the UI. */
function kararUygula(c: Ctx, deger: Karar) {
  const s = c.kd.k.sayilar;
  const am = c.d.aktifMesaj!;
  const hm = c.h.mesaj!;
  const tp = oyuncu(c, am.hedef);
  const k = karakter(c, tp);
  const oz = ozel(c, am.hedef);
  const istek = c.kd.istek.get(hm.istek)!;
  const ist = c.d.istatistik;
  const sonuc: string[] = [];
  const olta = hm.olta;

  if (oz.ilkTahmin) {
    const dogru = (oz.ilkTahmin === 'olta') === olta;
    am.ilkTahminDogru = dogru;
    oz.tahminGecmisi = [...oz.tahminGecmisi, { gun: c.d.gun, dogru, tur: istek.tur }];
    if (dogru) {
      const kargo = kargoMu(c.kd.bahane.get(hm.bahane), c.kd.gonderen.get(hm.gonderen));
      const adet = 1 + (kargo ? (k.yetenek_kod.kargo_ek_kelime ?? 0) : 0);
      kelimeVer(c, am.hedef, adet);
      sonuc.push(`kelime+${adet}`);
    }
  }

  if (deger === 'uy') {
    if (olta) {
      endeksDegis(c, -(am.hedefli ? s.hedefli_ceza : s.olta_ceza));
      sonuc.push(`endeks-${am.hedefli ? s.hedefli_ceza : s.olta_ceza}`);
      const acik = tp.hesaplar.filter((h) => !h.dustu);
      if (acik.length) {
        const h = sec(c.rng, acik);
        hesapDusur(c, tp, h);
        sonuc.push(`hesapDustu:${h.tur}`);
      }
      ist.oltaUyuldu++;
    } else {
      c.d.gorev += 1;
      sonuc.push('gorev+1');
      ist.gercekUyuldu++;
    }
  } else if (deger === 'dogrula') {
    const bedava = tp.bedava.dogrula > 0 && !!k.yetenek_kod.bedava_dogrula_kanal?.includes(am.kanal);
    if (bedava) {
      tp.bedava.dogrula -= 1;
      am.bedavaDogrula = true;
      sonuc.push('bedavaDogrula');
    } else {
      tp.yarinEksik += 1;
      sonuc.push('yarinEksik');
    }
    if (olta) ist.oltaDogrulandi++;
    else {
      c.d.gorev += 1;
      sonuc.push('gorev+1');
      ist.gercekDogrulandi++;
    }
    if (istek.gizli_iz) {
      const iz = { gorunen: istek.gizli_iz.gorunen, gercek: istek.gizli_iz.dogrulaninca };
      am.gizliIz = iz;
      oz.gizliIz = iz;
    }
  } else {
    c.d.bildirJetonu -= 1;
    if (olta) {
      const etki = gunEtki(c);
      const bonus = etki.ilk_bildir_bonus && !c.d.ilkBildirBonusuAlindi ? 1 + etki.ilk_bildir_bonus : 1;
      if (etki.ilk_bildir_bonus) c.d.ilkBildirBonusuAlindi = true;
      endeksDegis(c, bonus);
      sonuc.push(`endeks+${bonus}`);
      ist.oltaEngellendi++;
    } else {
      endeksDegis(c, -s.yanlis_alarm_ceza);
      sonuc.push(`endeks-${s.yanlis_alarm_ceza}`);
      ist.yanlisAlarm++;
    }
  }

  am.karar = deger;
  am.olta = olta;
  am.altinKural = hm.altinKural;
  am.sonuc = sonuc;
  am.adim = 'mercek';
  if (am.soru && am.soru.kime) ozel(c, am.soru.kime).soruIpucu = null;
  if (c.d.endeks <= 0) return bitir(c, 'kaybetti', 'endeks');
  sayacKur(c, 'mercek', SURE.mercek);
}

function devam(c: Ctx, id: string) {
  const am = aktifMesaj(c, 'mercek');
  sart(am.hedef === id || c.d.evSahibi === id, 'sirasiDegil');
  sonrakiMesaj(c);
}

function sonrakiMesaj(c: Ctx) {
  const am = c.d.aktifMesaj!;
  const oz = ozel(c, am.hedef);
  oz.mesaj = null;
  oz.ilkTahmin = null;
  oz.gizliIz = null;
  c.h.mesaj = null;
  mesajBaslat(c, am.no + 1);
}

// ------------------------------------------------------------------ night and end

function geceyeGec(c: Ctx) {
  const s = c.kd.k.sayilar;
  for (const p of c.d.oyuncular) {
    p.sessizAksam = c.d.aksamSirasi.includes(p.id) ? 0 : p.sessizAksam + 1;
    p.hazir = false;
  }
  c.d.aktifMesaj = null;
  c.d.evre = 'gece';
  const dusenler: { oyuncu: string; hesap: HesapTuru; tarama: string }[] = [];
  for (const tid of c.d.taramalar) {
    const t = c.kd.tarama.get(tid);
    if (!t) continue;
    for (const p of c.d.oyuncular) {
      const h = p.hesaplar.find((x) => x.tur === t.hesap);
      if (!h || h.dustu) continue;
      const acik =
        t.kosul === 'kilit' ? !h.kilit :
        t.kosul === 'parola' ? h.parola === 0 :
        p.vitrin.length > 0 && !h.kilit;
      if (acik) {
        hesapDusur(c, p, h);
        dusenler.push({ oyuncu: p.id, hesap: h.tur, tarama: tid });
      }
    }
  }
  const dusmusToplam = c.d.oyuncular.reduce((t, p) => t + p.hesaplar.filter((h) => h.dustu).length, 0);
  const once = c.d.endeks;
  endeksDegis(c, -(dusmusToplam + s.sehir_payi_gece));
  c.d.endeksGecmisi = [...c.d.endeksGecmisi, c.d.endeks];
  c.d.geceSonucu = { dusenler, dusmusToplam, endeksOnce: once, endeksSonra: c.d.endeks };
  if (c.d.endeks <= 0) return bitir(c, 'kaybetti', 'endeks');
  sayacKur(c, 'gece', SURE.gece);
}

function geceSonrasi(c: Ctx) {
  if (c.d.gun + 1 >= c.d.gunSayisi) {
    const kazandi = c.d.gorev >= c.d.gorevHedefi && c.d.endeks > 0;
    return bitir(c, kazandi ? 'kazandi' : 'kaybetti', kazandi ? 'tamam' : 'gorev');
  }
  c.d.gun += 1;
  sabahaGec(c);
}

function bitir(c: Ctx, sonuc: 'kazandi' | 'kaybetti', neden: 'endeks' | 'gorev' | 'tamam') {
  c.d.evre = 'bitis';
  c.d.sonuc = sonuc;
  c.d.bitisNedeni = neden;
  c.d.sayac = null;
}

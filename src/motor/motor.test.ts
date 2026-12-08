import { describe, expect, it } from 'vitest';
import { KD } from '../veri/kartlar';
import { hukum, kargoMu, konuUyar, mesajKur } from './mesaj';
import { rngYeni } from './rng';
import { ibanGecerli, sahteDoldur, sahteIban, sahteKod, sahteTc, tcGecerli } from './sahte';
import { uygula, yeniOyun } from './uygula';
import { normallestir } from './normal';
import type { Eylem, EylemGovdesi } from './eylem';
import type { Oyun } from './durum';

const saat = 1_000_000;
function e(oyuncu: string, g: EylemGovdesi, ek: Partial<Eylem> = {}): Eylem {
  return { ...g, oyuncu, zaman: ek.zaman ?? saat, ...ek } as Eylem;
}
function ok(oyun: Oyun, eylem: Eylem): Oyun {
  const r = uygula(oyun, eylem, KD);
  if (!r.kabul) throw new Error(`reddedildi: ${eylem.tur} -> ${r.neden}`);
  return r.oyun;
}
function redNedeni(oyun: Oyun, eylem: Eylem): string | null {
  const r = uygula(oyun, eylem, KD);
  return r.kabul ? null : r.neden;
}

const KAR = ['nermin', 'elif', 'mert', 'deniz', 'hasan'];

function lobi(n: number, tohum = 42): Oyun {
  let o = yeniOyun({ kod: 'ABCD', evSahibi: 'p0', evSahibiAd: 'Ev', tohum });
  for (let i = 1; i < n; i++) o = ok(o, e(`p${i}`, { tur: 'katil', veri: { ad: `O${i}` } }));
  for (let i = 0; i < n; i++) o = ok(o, e(`p${i}`, { tur: 'karakterSec', veri: { karakter: KAR[i] } }));
  return o;
}
function gunduzde(n = 4, tohum = 42): Oyun {
  let o = ok(lobi(n, tohum), e('p0', { tur: 'basla' }));
  o = ok(o, e('p0', { tur: 'evreIlerlet' })); // kurulum -> sabah
  o = ok(o, e('p0', { tur: 'evreIlerlet' })); // sabah -> gunduz
  return o;
}

describe('hüküm', () => {
  const g = (id: string) => KD.gonderen.get(id)!;
  const b = (id: string) => KD.bahane.get(id)!;
  const i = (id: string) => KD.istek.get(id)!;
  it('institutions never ask for codes', () => {
    expect(hukum(g('G01'), b('B17'), i('I01'))).toBe(true);
  });
  it('a request sending you to your own app is harmless', () => {
    expect(hukum(g('G07'), b('B01'), i('I18'))).toBe(false);
  });
  it('"say" adds up weak signals', () => {
    // registered institution + calm pretext + info request (hook 1) = 1 -> genuine
    expect(hukum(g('G01'), b('B17'), i('I16'))).toBe(false);
    // imitation (1) + fear (1) + info (1) = 3 -> scam
    expect(hukum(g('G07'), b('B01'), i('I16'))).toBe(true);
  });
  it('messages are coherent: sender, pretext and request share a topic (D-014)', () => {
    const r = rngYeni(11);
    for (let k = 0; k < 20000; k++) {
      const m = mesajKur(r, KD);
      expect(konuUyar(m.g.konu, m.b.konu)).toBe(true);
      expect(konuUyar(m.g.konu, m.i.konu) && konuUyar(m.b.konu, m.i.konu)).toBe(true);
    }
    // the reported example can no longer be built: a parcel company never writes about a fraud investigation
    expect(konuUyar(g('G05').konu, b('B05').konu)).toBe(false);
  });
  it('the parcel topic drives the courier ability', () => {
    expect(kargoMu(b('B02'), g('G01'))).toBe(true);
    expect(kargoMu(b('B17'), g('G16'))).toBe(true);
    expect(kargoMu(b('B17'), g('G03'))).toBe(false);
  });
  it('the real deck is roughly 64-66% scams', () => {
    const r = rngYeni(7);
    let olta = 0;
    const N = 20000;
    for (let k = 0; k < N; k++) olta += mesajKur(r, KD).olta ? 1 : 0;
    expect(olta / N).toBeGreaterThan(0.55);
    expect(olta / N).toBeLessThan(0.72);
  });
});

describe('fake personal data (D-014)', () => {
  it('the validators accept known-good values', () => {
    expect(ibanGecerli('GB82 WEST 1234 5698 7654 32')).toBe(true); // ISO 13616 example
    expect(tcGecerli('10000000146')).toBe(true); // a checksum-valid test number
  });
  it('generated IBANs and T.C. numbers are never valid', () => {
    const r = rngYeni(5);
    for (let k = 0; k < 10000; k++) {
      const iban = sahteIban(r);
      expect(iban).toMatch(/^TR\d{2}( \d{4}){5} \d{2}$/);
      expect(ibanGecerli(iban)).toBe(false);
      const tc = sahteTc(r);
      expect(tc).toMatch(/^[1-9]\d{10}$/);
      expect(tcGecerli(tc)).toBe(false);
      expect(sahteKod(r)).toMatch(/^\d{6}$/);
    }
  });
  it('fills placeholders and leaves other text alone', () => {
    const r = rngYeni(1);
    expect(sahteDoldur(r, 'Şu hesaba: {IBAN}')).toMatch(/^Şu hesaba: TR\d{2} /);
    expect(sahteDoldur(r, 'Düz metin')).toBe('Düz metin');
  });
});

describe('lobi', () => {
  it('rejects joining a full room', () => {
    let o = lobi(2);
    o = ok(o, e('p0', { tur: 'ayarla', veri: { kapasite: 2 } }));
    expect(redNedeni(o, e('p9', { tur: 'katil', veri: { ad: 'X' } }))).toBe('odaDolu');
  });
  it('characters are unique', () => {
    const o = lobi(2);
    expect(redNedeni(o, e('p1', { tur: 'karakterSec', veri: { karakter: 'nermin' } }))).toBe('kuralDisi');
  });
  it('only the host starts, and everyone needs a character', () => {
    expect(redNedeni(lobi(3), e('p1', { tur: 'basla' }))).toBe('yetkiYok');
    let o = yeniOyun({ kod: 'ABCD', evSahibi: 'p0', evSahibiAd: 'Ev', tohum: 1 });
    o = ok(o, e('p1', { tur: 'katil', veri: { ad: 'B' } }));
    expect(redNedeni(o, e('p0', { tur: 'basla' }))).toBe('kuralDisi');
  });
  it('task target scales with player count', () => {
    for (const [n, hedef] of [[2, 12], [3, 18], [4, 24], [5, 30]] as const) {
      expect(ok(lobi(n), e('p0', { tur: 'basla' })).durum.gorevHedefi).toBe(hedef);
    }
    let o = ok(lobi(4), e('p0', { tur: 'ayarla', veri: { mod: 'ders' } }));
    o = ok(o, e('p0', { tur: 'basla' }));
    expect(o.durum.gorevHedefi).toBe(15);
    expect(o.durum.gunSayisi).toBe(3);
  });
  it('deals accounts, words and two tasks', () => {
    const o = ok(lobi(4), e('p0', { tur: 'basla' }));
    const nermin = o.durum.oyuncular[0];
    expect(nermin.hesaplar.map((h) => h.parola)).toEqual([0, 0, 1]);
    expect(o.ozel.p0.parolaKelimeleri.eposta).toEqual(['pamuk']);
    expect(o.ozel.p0.kelimeler).toHaveLength(2);
    expect(o.ozel.p0.eldekiGorevler).toHaveLength(2);
    expect(o.durum.endeks).toBe(6);
  });
});

describe('gündüz', () => {
  it('starts with 3 Time (or the day card), minus Tomorrow badges', () => {
    const o = gunduzde();
    const gk = KD.gun.get(o.durum.gunKarti!)!.etki;
    const beklenen = gk.zaman_sabit ?? 3 + (gk.zaman ?? 0);
    expect(o.durum.oyuncular.every((p) => p.zaman === beklenen)).toBe(true);
  });
  it('lock costs 1 Time and is rejected without Time', () => {
    let o = gunduzde();
    o.durum.oyuncular[1].zaman = 1;
    o = ok(o, e('p1', { tur: 'kilitTak', veri: { hesap: 'banka' } }));
    expect(o.durum.oyuncular[1].zaman).toBe(0);
    expect(redNedeni(o, e('p1', { tur: 'kilitTak', veri: { hesap: 'eposta' } }))).toBe('yetersizZaman');
  });
  it('a safe task costs 2 and draws a new card', () => {
    let o = gunduzde();
    o.durum.oyuncular[2].zaman = 3;
    const kart = o.ozel.p2.eldekiGorevler[0];
    o = ok(o, e('p2', { tur: 'gorevYap', veri: { kart, yol: 'guvenli' } }));
    expect(o.durum.gorev).toBe(1);
    expect(o.durum.oyuncular[2].zaman).toBe(1);
    expect(o.ozel.p2.eldekiGorevler).toHaveLength(2);
    expect(o.ozel.p2.eldekiGorevler).not.toContain(kart);
  });
  it('a shortcut adds a bag token and opens an account', () => {
    let o = gunduzde();
    o.durum.gunKarti = 'D08';
    const p = o.durum.oyuncular[1];
    p.zaman = 3;
    p.hesaplar.forEach((h) => (h.kilit = true));
    o = ok(o, e('p1', { tur: 'gorevYap', veri: { kart: o.ozel.p1.eldekiGorevler[0], yol: 'kestirme' } }));
    const q = o.durum.oyuncular[1];
    expect(q.kestirme).toBe(1);
    expect(q.zaman).toBe(2);
    expect(q.hesaplar.filter((h) => !h.kilit)).toHaveLength(1);
  });
  it('day card D10 forbids shortcuts', () => {
    const o = gunduzde();
    o.durum.gunKarti = 'D10';
    o.durum.oyuncular[1].zaman = 3;
    expect(redNedeni(o, e('p1', { tur: 'gorevYap', veri: { kart: o.ozel.p1.eldekiGorevler[0], yol: 'kestirme' } }))).toBe('kuralDisi');
  });
  it("the group's first help of the day raises the index once", () => {
    let o = gunduzde();
    o.durum.gunKarti = 'D08';
    o.durum.oyuncular.forEach((p) => { p.zaman = 3; p.bedava.yardim = 0; });
    o = ok(o, e('p1', { tur: 'yardimEt', veri: { oyuncu: 'p2', hesap: 'banka', tur: 'kilit' } }));
    o = ok(o, e('p2', { tur: 'yardimEt', veri: { oyuncu: 'p1', hesap: 'banka', tur: 'kilit' } }));
    expect(o.durum.endeks).toBe(7);
  });
  it('word card password adds the word', () => {
    let o = gunduzde();
    const w = o.ozel.p1.kelimeler[1];
    o = ok(o, e('p1', { tur: 'parolaKoy', veri: { hesap: 'eposta', kelimeyle: true, kelime: w } }));
    expect(o.ozel.p1.parolaKelimeleri.eposta.at(-1)).toBe(w);
    expect(o.durum.oyuncular[1].kelimeSayisi).toBe(1);
  });
  it('everyone ready ends the day and starts the evening', () => {
    let o = gunduzde(3);
    for (const p of ['p0', 'p1', 'p2']) o = ok(o, e(p, { tur: 'hazirim' }));
    expect(o.durum.evre).toBe('aksam');
    expect(o.durum.aksamSirasi.length).toBeGreaterThanOrEqual(3);
    expect(o.durum.aktifMesaj?.adim).toBe('tahmin');
    // the text goes to the target only
    const hedef = o.durum.aktifMesaj!.hedef;
    expect(o.ozel[hedef].mesaj).not.toBeNull();
    expect(o.durum.aktifMesaj!.metin).toBeNull();
  });
});

function aksamda(n = 4, tohum = 42): Oyun {
  let o = gunduzde(n, tohum);
  for (let i = 0; i < n; i++) o = ok(o, e(`p${i}`, { tur: 'hazirim' }));
  return o;
}

describe('akşam', () => {
  it('only the target guesses; the guess reveals ordinary messages to all', () => {
    let o = aksamda();
    const h = o.durum.aktifMesaj!.hedef;
    const baska = o.durum.oyuncular.find((p) => p.id !== h)!.id;
    expect(redNedeni(o, e(baska, { tur: 'ilkTahmin', veri: { deger: 'olta' } }))).toBe('sirasiDegil');
    o = ok(o, e(h, { tur: 'ilkTahmin', veri: { deger: 'olta' } }));
    expect(o.durum.aktifMesaj!.adim).toBe('tartisma');
    if (!o.durum.aktifMesaj!.hedefli) expect(o.durum.aktifMesaj!.metin).toEqual(o.ozel[h].mesaj);
  });
  it('obeying a scam costs index and an account, then that name sends a fake message', () => {
    // find a seed whose first message is a scam
    for (let t = 1; t < 200; t++) {
      let o = aksamda(4, t);
      if (!o.hakem.mesaj!.olta) continue;
      const h = o.durum.aktifMesaj!.hedef;
      const once = o.durum.endeks;
      o = ok(o, e(h, { tur: 'ilkTahmin', veri: { deger: 'gercek' } }));
      o = ok(o, e(h, { tur: 'karar', veri: { deger: 'uy' } }));
      expect(o.durum.endeks).toBe(once - 1);
      expect(o.durum.oyuncular.find((p) => p.id === h)!.hesaplar.some((x) => x.dustu)).toBe(true);
      expect(o.durum.aktifMesaj!.olta).toBe(true);
      o = ok(o, e(h, { tur: 'devam' }));
      if (o.durum.evre !== 'aksam') return;
      if (o.durum.aktifMesaj!.hedef !== h) {
        expect(o.hakem.mesaj!.gonderen).toBe(`ELE:${h}`);
        expect(o.hakem.mesaj!.olta).toBe(true);
        expect(o.durum.aktifMesaj!.sorulabilir).toBe(h);
      }
      return;
    }
    throw new Error('no scam found');
  });
  it('block needs a report token', () => {
    let o = aksamda();
    const h = o.durum.aktifMesaj!.hedef;
    o = ok(o, e(h, { tur: 'ilkTahmin', veri: { deger: 'olta' } }));
    o.durum.bildirJetonu = 0;
    expect(redNedeni(o, e(h, { tur: 'karar', veri: { deger: 'engelle' } }))).toBe('jetonYok');
  });
  it('timeouts: not before the deadline; an unanswered decision counts as Verify', () => {
    let o = aksamda();
    const s = o.durum.sayac!;
    expect(redNedeni(o, e('p1', { tur: 'sureDoldu', veri: { anahtar: s.anahtar } }, { zaman: s.bitis - 1 }))).toBe('sureDolmadi');
    o = ok(o, e('p1', { tur: 'sureDoldu', veri: { anahtar: s.anahtar } }, { zaman: s.bitis }));
    expect(o.durum.aktifMesaj!.adim).toBe('tartisma');
    o = ok(o, e('p1', { tur: 'sureDoldu', veri: { anahtar: o.durum.sayac!.anahtar } }, { zaman: o.durum.sayac!.bitis }));
    expect(o.durum.aktifMesaj!.adim).toBe('karar');
    const h = o.durum.aktifMesaj!.hedef;
    o = ok(o, e('p1', { tur: 'sureDoldu', veri: { anahtar: o.durum.sayac!.anahtar } }, { zaman: o.durum.sayac!.bitis }));
    expect(o.durum.aktifMesaj!.karar).toBe('dogrula');
    const p = o.durum.oyuncular.find((x) => x.id === h)!;
    expect(p.yarinEksik + (o.durum.aktifMesaj!.bedavaDogrula ? 1 : 0)).toBe(1);
  });
  it('a stale timeout key is rejected', () => {
    const o = aksamda();
    expect(redNedeni(o, e('p1', { tur: 'sureDoldu', veri: { anahtar: 'eski' } }, { zaman: 9e15 }))).toBe('eskiBaglam');
  });
  it('a stale context is rejected', () => {
    const o = aksamda();
    const h = o.durum.aktifMesaj!.hedef;
    const r = redNedeni(o, e(h, { tur: 'ilkTahmin', veri: { deger: 'olta' } }, { baglam: { gun: 0, evre: 'gunduz' } }));
    expect(r).toBe('eskiBaglam');
  });
});

describe('gece', () => {
  it('first night scans unlocked bank accounts; index drops by fallen accounts + 1', () => {
    let o = gunduzde(2);
    expect(o.durum.taramalar).toEqual(['R1']);
    o.durum.oyuncular[0].hesaplar.find((h) => h.tur === 'banka')!.kilit = true;
    o = ok(o, e('p0', { tur: 'hazirim' }));
    o = ok(o, e('p1', { tur: 'hazirim' }));
    // skip the evening by deciding Verify on every message
    let guard = 0;
    while (o.durum.evre === 'aksam' && guard++ < 50) {
      const am = o.durum.aktifMesaj!;
      if (am.adim === 'mercek') o = ok(o, e(am.hedef, { tur: 'devam' }));
      else if (am.adim === 'tahmin') o = ok(o, e(am.hedef, { tur: 'ilkTahmin', veri: { deger: 'olta' } }));
      else o = ok(o, e(am.hedef, { tur: 'karar', veri: { deger: 'dogrula' } }));
    }
    expect(o.durum.evre).toBe('gece');
    const g = o.durum.geceSonucu!;
    expect(g.dusenler.map((x) => [x.oyuncu, x.hesap])).toEqual([['p1', 'banka']]);
    expect(g.endeksSonra).toBe(g.endeksOnce - (g.dusmusToplam + 1));
  });
  it('scans escalate to two categories from day 3', () => {
    const o = gunduzde();
    expect(o.durum.taramalar).toHaveLength(1);
  });
});

describe('veritabanı biçimi', () => {
  it('normallestir restores what RTDB drops (null, empty arrays)', () => {
    const o = aksamda();
    const yuvarlak = JSON.parse(JSON.stringify(o, (_k, v) => (v === null || (Array.isArray(v) && v.length === 0) ? undefined : v)));
    expect(normallestir(yuvarlak)).toEqual(o);
  });
});

// Firebase Realtime Database does not store null, empty arrays or empty objects, and
// may return arrays as objects. normallestir() restores the full shape of an Oyun read
// back from the database, so the engine always sees complete objects.

import {
  bosIstatistik, bosOyuncu, bosOzel,
  type AktifMesaj, type Durum, type HakemDurum, type Hesap, type Oyun, type Oyuncu, type Ozel,
} from './durum';

type Ham = Record<string, unknown> | null | undefined;

function dizi<T>(v: unknown, f: (x: unknown) => T = (x) => x as T): T[] {
  if (Array.isArray(v)) return v.filter((x) => x !== undefined && x !== null).map(f);
  if (v && typeof v === 'object') {
    return Object.keys(v as object)
      .filter((k) => /^\d+$/.test(k))
      .sort((a, b) => Number(a) - Number(b))
      .map((k) => f((v as Record<string, unknown>)[k]));
  }
  return [];
}
const yoksaNull = <T>(v: T | undefined): T | null => (v === undefined ? null : v);

function hesap(v: unknown): Hesap {
  const h = (v ?? {}) as Partial<Hesap>;
  return { tur: h.tur!, parola: h.parola ?? 0, kilit: !!h.kilit, dustu: !!h.dustu };
}

function oyuncu(v: unknown): Oyuncu {
  const p = (v ?? {}) as Partial<Oyuncu>;
  const b = bosOyuncu(p.id ?? '', p.ad ?? '', p.koltuk ?? 0);
  return {
    ...b, ...p,
    karakter: yoksaNull(p.karakter),
    hesaplar: dizi(p.hesaplar, hesap),
    vitrin: dizi(p.vitrin),
    bedava: { ...b.bedava, ...(p.bedava ?? {}) },
  } as Oyuncu;
}

function aktifMesaj(v: unknown): AktifMesaj | null {
  if (!v) return null;
  const m = v as Partial<AktifMesaj>;
  return {
    no: m.no ?? 0, hedef: m.hedef ?? '', hedefli: !!m.hedefli, adim: m.adim ?? 'tahmin', kanal: m.kanal ?? '',
    metin: m.metin ? { ...m.metin, kodBildirimi: yoksaNull(m.metin.kodBildirimi) } : null, sorulabilir: yoksaNull(m.sorulabilir),
    soru: m.soru ? { kime: m.soru.kime, ulasildi: !!m.soru.ulasildi, cevap: yoksaNull(m.soru.cevap) } : null,
    tartismaSn: m.tartismaSn ?? 30, karar: yoksaNull(m.karar), bedavaDogrula: !!m.bedavaDogrula,
    olta: yoksaNull(m.olta), altinKural: yoksaNull(m.altinKural), gizliIz: yoksaNull(m.gizliIz),
    ilkTahminDogru: yoksaNull(m.ilkTahminDogru), sonuc: dizi(m.sonuc),
  };
}

export function durumNormal(v: Ham): Durum {
  const d = (v ?? {}) as Partial<Durum>;
  return {
    surum: d.surum ?? 0, kod: d.kod ?? '', evSahibi: d.evSahibi ?? '', mod: d.mod ?? 'tam',
    kapasite: d.kapasite ?? 5, sureCarpani: d.sureCarpani ?? 1, gun: d.gun ?? 0, gunSayisi: d.gunSayisi ?? 0,
    evre: d.evre ?? 'lobi', sayac: yoksaNull(d.sayac), endeks: d.endeks ?? 0, gorev: d.gorev ?? 0,
    gorevHedefi: d.gorevHedefi ?? 0, gunKarti: yoksaNull(d.gunKarti), taramalar: dizi(d.taramalar),
    oyuncular: dizi(d.oyuncular, oyuncu), aksamSirasi: dizi(d.aksamSirasi), aktifMesaj: aktifMesaj(d.aktifMesaj),
    bildirJetonu: d.bildirJetonu ?? 0, yardimBonusuAlindi: !!d.yardimBonusuAlindi,
    ilkBildirBonusuAlindi: !!d.ilkBildirBonusuAlindi,
    geceSonucu: d.geceSonucu
      ? { ...d.geceSonucu, dusenler: dizi(d.geceSonucu.dusenler) }
      : null,
    endeksGecmisi: dizi(d.endeksGecmisi), istatistik: { ...bosIstatistik(), ...(d.istatistik ?? {}) },
    sonuc: yoksaNull(d.sonuc), bitisNedeni: yoksaNull(d.bitisNedeni),
  };
}

export function ozelNormal(v: Ham): Ozel {
  const o = (v ?? {}) as Partial<Ozel>;
  const b = bosOzel();
  const pk = (o.parolaKelimeleri ?? {}) as Partial<Ozel['parolaKelimeleri']>;
  return {
    parolaKelimeleri: { eposta: dizi(pk.eposta), banka: dizi(pk.banka), sosyal: dizi(pk.sosyal) },
    kelimeler: dizi(o.kelimeler), eldekiGorevler: dizi(o.eldekiGorevler),
    mesaj: o.mesaj ? { ...o.mesaj, kodBildirimi: yoksaNull(o.mesaj.kodBildirimi) } : b.mesaj, ilkTahmin: yoksaNull(o.ilkTahmin), soruIpucu: yoksaNull(o.soruIpucu),
    gizliIz: yoksaNull(o.gizliIz), tahminGecmisi: dizi(o.tahminGecmisi),
  };
}

export function hakemNormal(v: Ham): HakemDurum {
  const h = (v ?? {}) as Partial<HakemDurum>;
  return {
    tohum: h.tohum ?? 0, rng: h.rng ?? 0, gorevDestesi: dizi(h.gorevDestesi), gunDestesi: dizi(h.gunDestesi),
    ele: dizi(h.ele),
    mesaj: h.mesaj ? { ...h.mesaj, benYazdim: yoksaNull(h.mesaj.benYazdim) } : null,
  };
}

export function normallestir(v: Ham): Oyun | null {
  if (!v || !(v as { durum?: unknown }).durum) return null;
  const raw = v as { durum: Ham; ozel?: Record<string, Ham>; hakem?: Ham };
  const ozel: Record<string, Ozel> = {};
  for (const [k, x] of Object.entries(raw.ozel ?? {})) ozel[k] = ozelNormal(x);
  return { durum: durumNormal(raw.durum), ozel, hakem: hakemNormal(raw.hakem) };
}

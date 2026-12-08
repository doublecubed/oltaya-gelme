// Types for veri/kartlar.json. The engine receives the card data as a parameter
// (it never imports the JSON itself), so tests and a future Cloud Function can
// pass their own copy.

import type { HesapTuru, VitrinTuru } from './durum';

export type GonderenSinifi = 'kurum_k' | 'kurum_t' | 'bilinmeyen' | 'tanidik_k' | 'tanidik_y';
export type Uygun = 'kurum' | 'kisi' | 'hepsi';
export type Hukum = 'olta' | 'gercek' | 'say';
/** Topic tag (D-014). 'genel' matches every topic. */
export type Konu = 'banka' | 'kargo' | 'devlet' | 'sehir' | 'saglik' | 'okul' | 'sosyal' | 'odul' | 'kisi' | 'genel';

export type GonderenKarti = {
  id: string; sinif: GonderenSinifi; kanal: string; ad: string; alt: string; uygun: Uygun; zayif: number; konu: Konu[];
};
export type BahaneKarti = {
  id: string; uygun: Uygun; zayif: number; zayif_tur: string | null; hitap: VitrinTuru | null;
  metin_hedefli: string | null; metin: string; tema: string | null; konu: Konu[];
};
export type IstekKarti = {
  id: string; tur: string; uygun: Uygun; hesap: HesapTuru; metin: string; kanca: number;
  tablo: Record<GonderenSinifi, Hukum>; kalkan: boolean; konu: Konu[];
  gizli_iz?: { gorunen: string; dogrulaninca: string };
};
export type GorevKarti = {
  id: string; ad: string; hesap: HesapTuru; paylasim: VitrinTuru | null; kestirme: string; guvenli: string;
};
export type GunKarti = {
  id: string; ad: string; metin: string;
  etki: {
    zaman?: number; zaman_sabit?: number; kestirme_pul?: number; tartisma_sn?: number; cekilis?: number;
    bedava_parola?: number; bedava_yardim?: number; ilk_bildir_bonus?: number; kestirme_yok?: boolean;
  };
};
export type TaramaKarti = { id: string; kosul: 'kilit' | 'parola' | 'vitrin'; hesap: HesapTuru; metin: string };
export type CevapKarti = { id: string; ulasildi: boolean; metin: string };
export type KarakterKarti = {
  id: string; ad: string; yas: number; meslek: string; semt: string; iliski: string; yetenek: string;
  yetenek_kod: {
    bedava_dogrula_kanal?: string[]; gunluk?: number; bedava_parola?: number; kargo_ek_kelime?: number;
    tartisma_kanal?: string[]; sn?: number; bedava_yardim?: number;
  };
  parola: Record<HesapTuru, number>;
  vitrin: Record<VitrinTuru, string | null>;
};

export type Kartlar = {
  surum: string;
  sinif_adlari: Record<GonderenSinifi, string>;
  gonderen: GonderenKarti[];
  bahane: BahaneKarti[];
  istek: IstekKarti[];
  gorev: GorevKarti[];
  gun: GunKarti[];
  tarama: TaramaKarti[];
  cevap: CevapKarti[];
  karakter: KarakterKarti[];
  altin_kurallar: string[];
  kurtarma_adimlari: string[];
  kelimeler: string[];
  sayilar: {
    baslangic_endeks: number; endeks_tavan: number; gunluk_zaman: number; gun: number; ders_modu_gun: number;
    gorev_hedefi_4kisi: number; ders_modu_gorev: number; bildir_jetonu_aksam: number; tartisma_sn: number;
    hedefli_sn: number; aksam_kisi_basi_max_mesaj: number; sessiz_aksam_garantisi: number;
    tarama_artisi_gunden: number; baslangic_kelime: number; kelime_cek_adet: number;
    hedefli_ceza: number; olta_ceza: number; yanlis_alarm_ceza: number; sehir_payi_gece: number;
    maliyet: { gorev_guvenli: number; gorev_kestirme: number; kelime_cek: number; kilit_tak: number; yardim_et: number; kurtar: number };
  };
};

export const KART_SURUMU = '0.3.0';

/** Index cards by id for O(1) lookup. */
export type KartDizini = {
  k: Kartlar;
  gonderen: Map<string, GonderenKarti>;
  bahane: Map<string, BahaneKarti>;
  istek: Map<string, IstekKarti>;
  gorev: Map<string, GorevKarti>;
  gun: Map<string, GunKarti>;
  tarama: Map<string, TaramaKarti>;
  karakter: Map<string, KarakterKarti>;
};

export function dizinle(k: Kartlar): KartDizini {
  if (k.surum !== KART_SURUMU) throw new Error(`kartlar.json sürümü ${k.surum}, beklenen ${KART_SURUMU}`);
  const m = <T extends { id: string }>(a: T[]) => new Map(a.map((x) => [x.id, x]));
  return {
    k,
    gonderen: m(k.gonderen), bahane: m(k.bahane), istek: m(k.istek), gorev: m(k.gorev),
    gun: m(k.gun), tarama: m(k.tarama), karakter: m(k.karakter),
  };
}

// Message builder and verdict (GDD "Mesaj üretici", "Hüküm", "Hedefli mesaj").

import type { BahaneKarti, GonderenKarti, IstekKarti, KartDizini, Uygun } from './kartlar';
import type { MesajMetni, VitrinTuru } from './durum';
import { sec, sonraki, type Rng } from './rng';

export const uyar = (a: Uygun, c: Uygun): boolean => a === 'hepsi' || c === 'hepsi' || a === c;

export function hukum(g: GonderenKarti, b: BahaneKarti, i: IstekKarti): boolean {
  const r = i.tablo[g.sinif];
  if (r !== 'say') return r === 'olta';
  return g.zayif + b.zayif + i.kanca >= 2;
}

/**
 * Which Golden Rule explains the verdict (index into kartlar.altin_kurallar):
 * 0 institutions never ask for codes · 1 no institution asks for money by phone ·
 * 2 imitation domain · 3 weak signals add up · 4 sends you to your own app.
 */
export function altinKural(g: GonderenKarti, i: IstekKarti): number {
  if (i.kalkan) return 4;
  const r = i.tablo[g.sinif];
  if (r === 'say') return 3;
  if (i.tur === 'kod') return 0;
  if (i.tur === 'para') return g.sinif.startsWith('kurum') ? 1 : 3;
  if (i.tur === 'link_taklit' || i.tur === 'link') return 2;
  return 3;
}

export type KurulanMesaj = { g: GonderenKarti; b: BahaneKarti; i: IstekKarti; olta: boolean };

/** Sender first, then a matching pretext, then a request matching both. */
export function mesajKur(rng: Rng, kd: KartDizini): KurulanMesaj {
  const g = sec(rng, kd.k.gonderen);
  const b = sec(rng, kd.k.bahane.filter((x) => x.tema === null && uyar(g.uygun, x.uygun)));
  const i = sec(rng, kd.k.istek.filter((x) => uyar(g.uygun, x.uygun) && uyar(b.uygun, x.uygun)));
  return { g, b, i, olta: hukum(g, b, i) };
}

/** Whether a pretext with a form of address becomes a targeted message. */
export function hedefliMi(rng: Rng, b: BahaneKarti, acikVitrin: VitrinTuru[], degerler: Record<VitrinTuru, string | null>): boolean {
  if (!b.hitap || !b.metin_hedefli) return false;
  if (!acikVitrin.includes(b.hitap) || !degerler[b.hitap]) return false;
  return sonraki(rng) < Math.min(1, 0.35 * acikVitrin.length);
}

/** Fill {SAG} and {VITRIN}. Nothing is ever suffixed to a placeholder, so plain replacement is safe. */
export function doldur(metin: string, sag: string, vitrin: string | null): string {
  return metin.split('{SAG}').join(sag).split('{VITRIN}').join(vitrin ?? '');
}

export function metinOlustur(
  m: KurulanMesaj, sagAd: string, hedefli: boolean, vitrinDegeri: string | null,
): MesajMetni {
  return {
    kanal: m.g.kanal,
    gonderenAd: doldur(m.g.ad, sagAd, null),
    gonderenAlt: m.g.alt,
    bahane: hedefli && m.b.metin_hedefli ? doldur(m.b.metin_hedefli, sagAd, vitrinDegeri) : doldur(m.b.metin, sagAd, null),
    istek: doldur(m.i.metin, sagAd, null),
  };
}

// Hijack message (GDD Kurallar → Akşam): a compromised player's name asks for money
// from a new number. Always a scam.
export const ELE_BAHANE = 'B08';
export const ELE_ISTEKLER = ['I05', 'I07', 'I09'];
export const ELE_GONDEREN_ALT = '“Yeni numaram bu” · kayıtlı değil';

// Mert's ability: pretexts or senders about parcels / delivery.
// Not tagged in kartlar.json, so listed here (see open_issues.md).
export const KARGO_BAHANE = new Set(['B02', 'B16']);
export const KARGO_GONDEREN = new Set(['G05', 'G10', 'G16']);

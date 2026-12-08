// Message builder and verdict (GDD "Mesaj üretici", "Hüküm", "Hedefli mesaj").

import type { BahaneKarti, GonderenKarti, IstekKarti, KartDizini, Konu, Uygun } from './kartlar';
import type { MesajMetni, VitrinTuru } from './durum';
import { sec, sonraki, type Rng } from './rng';
import { sahteDoldur, sahteKod } from './sahte';

export const uyar = (a: Uygun, c: Uygun): boolean => a === 'hepsi' || c === 'hepsi' || a === c;

/** Two cards are on the same topic if either is 'genel' or they share a tag (D-014, OI-022). */
export const konuUyar = (a: Konu[], c: Konu[]): boolean =>
  a.includes('genel') || c.includes('genel') || a.some((x) => c.includes(x));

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

/**
 * Sender first, then a pretext on the same topic, then a request that fits both (D-014).
 * Mirrors mesaj_uret in veri/build_cards.py, whose checks guarantee the topic filters are
 * never empty; the fit-only fallback is there so a bad deck cannot crash a game.
 */
export function mesajKur(rng: Rng, kd: KartDizini): KurulanMesaj {
  const g = sec(rng, kd.k.gonderen);
  const bUyan = kd.k.bahane.filter((x) => x.tema === null && uyar(g.uygun, x.uygun));
  const bKonu = bUyan.filter((x) => konuUyar(g.konu, x.konu));
  const b = sec(rng, bKonu.length ? bKonu : bUyan);
  const iUyan = kd.k.istek.filter((x) => uyar(g.uygun, x.uygun) && uyar(b.uygun, x.uygun));
  const iKonu = iUyan.filter((x) => konuUyar(g.konu, x.konu) && konuUyar(b.konu, x.konu));
  const i = sec(rng, iKonu.length ? iKonu : iUyan);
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

const KOD_KAYNAGI: Record<string, string> = { banka: 'BANKAN', eposta: 'E-POSTA', sosyal: 'Instagram' };

/**
 * A code-stealing request comes with the real service's code SMS, so the player sees the
 * code the scammer is after (and the "never share it" line real services add).
 */
export function kodBildirimi(rng: Rng, i: IstekKarti): MesajMetni['kodBildirimi'] {
  if (i.tur !== 'kod') return null;
  const kimden = i.uygun === 'kisi' ? 'WhatsApp' : KOD_KAYNAGI[i.hesap] ?? 'Doğrulama';
  return { kimden, metin: `Doğrulama kodunuz: ${sahteKod(rng)}. Bu kodu kimseyle paylaşmayın.` };
}

export function metinOlustur(
  rng: Rng, m: KurulanMesaj, sagAd: string, hedefli: boolean, vitrinDegeri: string | null,
): MesajMetni {
  const bahane = hedefli && m.b.metin_hedefli ? doldur(m.b.metin_hedefli, sagAd, vitrinDegeri) : doldur(m.b.metin, sagAd, null);
  return {
    kanal: m.g.kanal,
    gonderenAd: doldur(m.g.ad, sagAd, null),
    gonderenAlt: m.g.alt,
    bahane: sahteDoldur(rng, bahane),
    istek: sahteDoldur(rng, doldur(m.i.metin, sagAd, null)),
    kodBildirimi: kodBildirimi(rng, m.i),
  };
}

// Hijack message (GDD Kurallar → Akşam): a compromised player's name asks for money
// from a new number. Always a scam.
export const ELE_BAHANE = 'B08';
export const ELE_ISTEKLER = ['I05', 'I07', 'I09'];
export const ELE_GONDEREN_ALT = '“Yeni numaram bu” · kayıtlı değil';

/** Mert's ability: the pretext or the sender is about parcels / delivery (topic 'kargo'). */
export const kargoMu = (b: BahaneKarti | undefined, g: GonderenKarti | undefined): boolean =>
  !!b?.konu.includes('kargo') || !!g?.konu.includes('kargo');

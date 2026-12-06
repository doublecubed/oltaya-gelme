// Action types (docs/technical_spec.md §7).

import type { Evre, HesapTuru, Karar, Tahmin } from './durum';

export type Baglam = { gun: number; evre: Evre; mesajNo?: number };

export type EylemGovdesi =
  // lobby
  | { tur: 'katil'; veri: { ad: string } }
  | { tur: 'ayril'; veri?: null }
  | { tur: 'koltukDiz'; veri: { sira: string[] } }
  | { tur: 'karakterSec'; veri: { karakter: string | null } }
  | { tur: 'ayarla'; veri: { mod?: 'tam' | 'ders'; kapasite?: number; sureCarpani?: number } }
  | { tur: 'basla'; veri?: null }
  // day
  | { tur: 'gorevYap'; veri: { kart: string; yol: 'guvenli' | 'kestirme' } }
  | { tur: 'gorevDegistir'; veri: { kart: string } }
  | { tur: 'kelimeCek'; veri?: null }
  | { tur: 'parolaKoy'; veri: { hesap: HesapTuru; kelimeyle: boolean; kelime?: string } }
  | { tur: 'kilitTak'; veri: { hesap: HesapTuru } }
  | { tur: 'yardimEt'; veri: { oyuncu: string; hesap: HesapTuru; tur: 'kilit' | 'parola' } }
  | { tur: 'kurtar'; veri: { hesap: HesapTuru } }
  | { tur: 'hazirim'; veri?: { deger?: boolean } | null }
  // evening
  | { tur: 'ilkTahmin'; veri: { deger: Tahmin } }
  | { tur: 'kararaGec'; veri?: null }
  | { tur: 'sor'; veri?: null }
  | { tur: 'cevapVer'; veri: { benYazdim: boolean } }
  | { tur: 'karar'; veri: { deger: Karar } }
  | { tur: 'devam'; veri?: null }
  // flow
  | { tur: 'evreIlerlet'; veri?: null }
  | { tur: 'sureDoldu'; veri: { anahtar: string } };

export type EylemTuru = EylemGovdesi['tur'];

export type Eylem = EylemGovdesi & {
  oyuncu: string; // uid of the sender
  zaman: number; // server timestamp (ms)
  baglam?: Baglam | null;
};

export type RedNedeni =
  | 'odaDolu' | 'yanlisEvre' | 'sirasiDegil' | 'yetersizZaman' | 'gecersizHedef' | 'jetonYok'
  | 'eskiBaglam' | 'sureDolmadi' | 'yetkiYok' | 'kuralDisi' | 'bilinmeyenEylem' | 'oyuncuYok';

export const EYLEM_TURLERI: readonly EylemTuru[] = [
  'katil', 'ayril', 'koltukDiz', 'karakterSec', 'ayarla', 'basla',
  'gorevYap', 'gorevDegistir', 'kelimeCek', 'parolaKoy', 'kilitTak', 'yardimEt', 'kurtar', 'hazirim',
  'ilkTahmin', 'kararaGec', 'sor', 'cevapVer', 'karar', 'devam', 'evreIlerlet', 'sureDoldu',
];

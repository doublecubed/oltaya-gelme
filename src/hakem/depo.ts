// Storage adapter: the only way the referee touches the database. Implemented by
// src/ag/depoIstemci.ts (browser, client SDK) now and by an Admin SDK adapter in a
// Cloud Function later (docs/architecture.md §6).

import type { RedNedeni } from '../motor/eylem';

export type Makbuz = { kabul: boolean; neden?: RedNedeni | 'hata'; surum: number };

export type LobiKaydi = {
  ad: string; oyuncuSayisi: number; kapasite: number; mod: 'tam' | 'ders'; olusturma: number; sonAktivite: number;
};

export type OdaMeta = {
  kod: string; olusturan: string; hakemModu: 'istemci' | 'sunucu'; hakemUid: string | null;
  gorunurluk: 'acik' | 'ozel'; asama: 'lobi' | 'oyunda' | 'bitti'; kapasite?: number; olusturma: number;
  semaSurumu?: number;
};

export interface Depo {
  /**
   * Atomic read-modify-write of odalar/{kod}/oyun. `f` receives the raw value (it may run
   * more than once) and returns the new raw value, or undefined to abort.
   */
  oyunuGuncelle(kod: string, f: (ham: unknown) => unknown): Promise<{ yazildi: boolean }>;
  metaOku(kod: string): Promise<OdaMeta | null>;
  metaGuncelle(kod: string, alanlar: Partial<OdaMeta>): Promise<void>;
  makbuzYaz(kod: string, eylemId: string, makbuz: Makbuz): Promise<void>;
  lobiYaz(kod: string, kayit: LobiKaydi | null): Promise<void>;
  uyeSil(kod: string, uid: string): Promise<void>;
}

/** RTDB rejects `undefined`; a JSON round trip drops it (and is cheap at this size). */
export function veritabaninaHazirla<T>(x: T): T {
  return JSON.parse(JSON.stringify(x));
}

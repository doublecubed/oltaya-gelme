// Subscriptions, sending actions, receipts and server time.
import {
  onValue, push, ref, serverTimestamp, set, type Unsubscribe,
} from 'firebase/database';
import { db } from './firebase';
import { benimUid } from './kimlik';
import { durumNormal, ozelNormal } from '../motor/normal';
import type { Durum, Ozel } from '../motor/durum';
import type { Baglam, EylemGovdesi } from '../motor/eylem';
import type { Makbuz, OdaMeta } from '../hakem/depo';

// ---------------------------------------------------------------- server time
let fark = 0;
onValue(ref(db, '.info/serverTimeOffset'), (s) => { fark = Number(s.val()) || 0; });
/** Best estimate of the server clock, for displaying countdowns only. */
export const sunucuSimdi = (): number => Date.now() + fark;

// ---------------------------------------------------------------- actions
export async function eylemGonder(kod: string, govde: EylemGovdesi, baglam?: Baglam | null): Promise<string> {
  const uid = benimUid();
  if (!uid) throw new Error('giriş yok');
  const r = push(ref(db, `odalar/${kod}/eylemler`));
  const { tur, veri } = govde as { tur: string; veri?: unknown };
  // JSON round trip drops undefined; RTDB stores no nulls anyway.
  const kayit = JSON.parse(JSON.stringify({ oyuncu: uid, tur, veri: veri ?? null, baglam: baglam ?? null }));
  await set(r, { ...kayit, zaman: serverTimestamp() });
  return r.key!;
}

/** Resolves with the referee's receipt for an action, or null after `ms`. */
export function makbuzBekle(kod: string, eylemId: string, ms = 10_000): Promise<Makbuz | null> {
  return new Promise((coz) => {
    let bitti = false;
    const birak = onValue(ref(db, `odalar/${kod}/islenen/${eylemId}`), (s) => {
      if (s.exists() && !bitti) { bitti = true; birak(); clearTimeout(zaman); coz(s.val() as Makbuz); }
    }, () => { if (!bitti) { bitti = true; clearTimeout(zaman); coz(null); } });
    const zaman = setTimeout(() => { if (!bitti) { bitti = true; birak(); coz(null); } }, ms);
  });
}

// ---------------------------------------------------------------- subscriptions
export function metaDinle(kod: string, cb: (m: OdaMeta | null) => void): Unsubscribe {
  return onValue(ref(db, `odalar/${kod}/meta`), (s) => cb(s.val()), () => cb(null));
}
export function durumDinle(kod: string, cb: (d: Durum | null) => void, hata?: (e: Error) => void): Unsubscribe {
  return onValue(ref(db, `odalar/${kod}/oyun/durum`), (s) => cb(s.exists() ? durumNormal(s.val()) : null), (e) => hata?.(e));
}
export function ozelDinle(kod: string, uid: string, cb: (o: Ozel) => void): Unsubscribe {
  return onValue(ref(db, `odalar/${kod}/oyun/ozel/${uid}`), (s) => cb(ozelNormal(s.val())), () => {});
}
export type Uye = { ad: string; katilma?: number; bagli?: boolean; sonGorulme?: number };
export function uyelerDinle(kod: string, cb: (u: Record<string, Uye>) => void): Unsubscribe {
  return onValue(ref(db, `odalar/${kod}/uyeler`), (s) => cb((s.val() as Record<string, Uye>) ?? {}), () => {});
}

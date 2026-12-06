// Create, join and leave rooms; the public lobby list.
import {
  get, limitToLast, onValue, orderByChild, query, ref, remove, runTransaction, serverTimestamp, set,
} from 'firebase/database';
import { db } from './firebase';
import { girisYap } from './kimlik';
import { eylemGonder, sunucuSimdi } from './kanal';
import { yeniOyun } from '../motor/uygula';
import { veritabaninaHazirla, type LobiKaydi, type OdaMeta } from '../hakem/depo';

// No 0, O, 1 or I (GDD "Oturum modeli").
export const KOD_ALFABESI = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const kodGecerli = (k: string) => /^[ABCDEFGHJKLMNPQRSTUVWXYZ2-9]{4}$/.test(k);

function rastgeleSayilar(n: number): Uint32Array {
  return crypto.getRandomValues(new Uint32Array(n));
}
function kodUret(): string {
  return Array.from(rastgeleSayilar(4), (x) => KOD_ALFABESI[x % KOD_ALFABESI.length]).join('');
}

export type OdaAyari = { ad: string; gorunurluk: 'acik' | 'ozel'; mod: 'tam' | 'ders'; kapasite: number };

export async function odaKur(a: OdaAyari): Promise<string> {
  const uid = await girisYap();
  for (let deneme = 0; deneme < 8; deneme++) {
    const kod = kodUret();
    const olusturma = Math.round(sunucuSimdi());
    const meta: OdaMeta = {
      kod, olusturan: uid, hakemModu: 'istemci', hakemUid: uid, gorunurluk: a.gorunurluk, asama: 'lobi',
      kapasite: a.kapasite, olusturma, semaSurumu: 1,
    };
    let r;
    try {
      r = await runTransaction(ref(db, `odalar/${kod}/meta`), (mevcut) => (mevcut === null ? meta : undefined));
    } catch {
      continue; // permission denied: the code belongs to someone else
    }
    if (!r.committed) continue;
    await set(ref(db, `odalar/${kod}/uyeler/${uid}`), { ad: a.ad, katilma: serverTimestamp(), bagli: true });
    const tohum = rastgeleSayilar(1)[0];
    const oyun = yeniOyun({ kod, evSahibi: uid, evSahibiAd: a.ad, tohum, mod: a.mod, kapasite: a.kapasite });
    await set(ref(db, `odalar/${kod}/oyun`), veritabaninaHazirla(oyun));
    if (a.gorunurluk === 'acik') {
      const kayit: LobiKaydi = { ad: a.ad, oyuncuSayisi: 1, kapasite: a.kapasite, mod: a.mod, olusturma, sonAktivite: olusturma };
      await set(ref(db, `lobi/${kod}`), kayit);
    }
    return kod;
  }
  throw new Error('Oda kodu üretilemedi');
}

export type KatilmaSonucu = 'katildi' | 'zatenUye' | 'yok' | 'basladi';

export async function odayaKatil(kod: string, ad: string): Promise<KatilmaSonucu> {
  const uid = await girisYap();
  const ms = await get(ref(db, `odalar/${kod}/meta`)).catch(() => null);
  const meta = ms?.val() as OdaMeta | null;
  if (!meta) return 'yok';
  // A member can read the game state; that is how a returning player is recognised.
  const uyeMi = await get(ref(db, `odalar/${kod}/oyun/durum/oyuncular`)).then((s) => {
    const liste = (s.val() ?? []) as { id: string }[];
    return Object.values(liste).some((p) => p?.id === uid);
  }).catch(() => false);
  if (uyeMi) {
    if (meta.asama === 'lobi') await eylemGonder(kod, { tur: 'katil', veri: { ad } });
    return 'zatenUye';
  }
  if (meta.asama !== 'lobi') return 'basladi';
  await set(ref(db, `odalar/${kod}/uyeler/${uid}`), { ad, katilma: serverTimestamp(), bagli: true });
  await eylemGonder(kod, { tur: 'katil', veri: { ad } });
  return 'katildi';
}

/** Leave a room in the lobby. The host closes the room instead. */
export async function odadanAyril(kod: string, evSahibiMi: boolean): Promise<void> {
  const uid = await girisYap();
  if (evSahibiMi) {
    await remove(ref(db, `lobi/${kod}`)).catch(() => {});
    await remove(ref(db, `odalar/${kod}`));
    return;
  }
  await eylemGonder(kod, { tur: 'ayril' }).catch(() => {});
  await remove(ref(db, `odalar/${kod}/uyeler/${uid}`)).catch(() => {});
}

export type LobiSatiri = LobiKaydi & { kod: string };
const LOBI_TAZE_MS = 15 * 60 * 1000;

export function lobiDinle(cb: (odalar: LobiSatiri[]) => void): () => void {
  const q = query(ref(db, 'lobi'), orderByChild('sonAktivite'), limitToLast(50));
  return onValue(q, (s) => {
    const simdi = sunucuSimdi();
    const liste: LobiSatiri[] = [];
    s.forEach((c) => {
      const v = c.val() as LobiKaydi;
      if (v && simdi - v.sonAktivite < LOBI_TAZE_MS && v.oyuncuSayisi < v.kapasite) liste.push({ ...v, kod: c.key! });
    });
    cb(liste.reverse());
  }, () => cb([]));
}


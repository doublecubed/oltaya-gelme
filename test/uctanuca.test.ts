// End-to-end: four signed-in clients play a whole game against the Auth and Database
// emulators, through the real security rules, transactions and referee loop.
// Run with `npm run test:rules`.
import { afterAll, describe, expect, it } from 'vitest';
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import {
  connectDatabaseEmulator, get, getDatabase, push, ref, runTransaction, serverTimestamp, set, type Database,
} from 'firebase/database';
import { hakemDongusu } from '../src/ag/hakemDongusu';
import { normallestir } from '../src/motor/normal';
import { yeniOyun } from '../src/motor/uygula';
import type { EylemGovdesi } from '../src/motor/eylem';
import type { Oyun } from '../src/motor/durum';
import { veritabaninaHazirla } from '../src/hakem/depo';
import { akilliOneri } from '../src/sim/oyna';
import { rngYeni } from '../src/motor/rng';
import { KD } from '../src/veri/kartlar';

const CONFIG = {
  apiKey: 'demo-key', authDomain: 'oltaya-gelme-234f8.firebaseapp.com', projectId: 'oltaya-gelme-234f8',
  databaseURL: 'http://127.0.0.1:9000?ns=oltaya-gelme-234f8-default-rtdb',
};

type Istemci = { app: FirebaseApp; db: Database; uid: string };
const istemciler: Istemci[] = [];

async function istemci(ad: string): Promise<Istemci> {
  const app = initializeApp(CONFIG, ad);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = getDatabase(app);
  connectDatabaseEmulator(db, '127.0.0.1', 9000);
  const { user } = await signInAnonymously(auth);
  const c = { app, db, uid: user.uid };
  istemciler.push(c);
  return c;
}

afterAll(async () => {
  for (const c of istemciler) await deleteApp(c.app).catch(() => {});
});

const KOD = 'E2E2';

async function gonder(c: Istemci, g: EylemGovdesi): Promise<{ kabul: boolean; neden?: string }> {
  const r = push(ref(c.db, `odalar/${KOD}/eylemler`));
  const { tur, veri } = g as { tur: string; veri?: unknown };
  await set(r, { ...JSON.parse(JSON.stringify({ oyuncu: c.uid, tur, veri: veri ?? null })), zaman: serverTimestamp() });
  for (let i = 0; i < 200; i++) {
    const s = await get(ref(c.db, `odalar/${KOD}/islenen/${r.key}`));
    if (s.exists()) return s.val();
    await new Promise((z) => setTimeout(z, 25));
  }
  throw new Error(`makbuz gelmedi: ${tur}`);
}

describe('end to end against the emulators', () => {
  it('four clients create, join and play a full game', async () => {
    const [ev, ...digerleri] = await Promise.all(['ev', 'b', 'c', 'd'].map(istemci));
    const herkes = [ev, ...digerleri];

    // the host creates the room (same steps as src/ag/oda.ts)
    const meta = {
      kod: KOD, olusturan: ev.uid, hakemModu: 'istemci', hakemUid: ev.uid, gorunurluk: 'acik', asama: 'lobi',
      kapasite: 4, olusturma: 1, semaSurumu: 1,
    };
    const tx = await runTransaction(ref(ev.db, `odalar/${KOD}/meta`), (m) => (m === null ? meta : undefined));
    expect(tx.committed).toBe(true);
    await set(ref(ev.db, `odalar/${KOD}/uyeler/${ev.uid}`), { ad: 'Ev', katilma: serverTimestamp(), bagli: true });
    await set(ref(ev.db, `odalar/${KOD}/oyun`), veritabaninaHazirla(yeniOyun({ kod: KOD, evSahibi: ev.uid, evSahibiAd: 'Ev', tohum: 77, kapasite: 4 })));
    const dur = hakemDongusu(ev.db, KOD);

    try {
      // others join: own member entry, then the join action
      for (const [i, c] of digerleri.entries()) {
        await set(ref(c.db, `odalar/${KOD}/uyeler/${c.uid}`), { ad: `O${i}`, katilma: serverTimestamp(), bagli: true });
        expect((await gonder(c, { tur: 'katil', veri: { ad: `O${i}` } })).kabul).toBe(true);
      }
      expect((await get(ref(digerleri[0].db, 'lobi'))).val()[KOD].oyuncuSayisi).toBe(4);

      const karakterler = ['nermin', 'elif', 'mert', 'deniz'];
      for (const [i, c] of herkes.entries()) {
        expect((await gonder(c, { tur: 'karakterSec', veri: { karakter: karakterler[i] } })).kabul).toBe(true);
      }
      // a non-host cannot start
      expect((await gonder(digerleri[0], { tur: 'basla' })).neden).toBe('yetkiYok');
      expect((await gonder(ev, { tur: 'basla' })).kabul).toBe(true);
      expect((await get(ref(ev.db, `odalar/${KOD}/meta/asama`))).val()).toBe('oyunda');
      expect((await get(ref(ev.db, `lobi/${KOD}`))).exists()).toBe(false);

      // players see their own private state but not each other's
      await expect(get(ref(digerleri[0].db, `odalar/${KOD}/oyun/ozel/${digerleri[0].uid}`))).resolves.toBeTruthy();
      await expect(get(ref(digerleri[0].db, `odalar/${KOD}/oyun/ozel/${ev.uid}`))).rejects.toThrow();

      // play with the careful bot; each action is sent by the player it belongs to
      const bot = rngYeni(5);
      const kim = new Map(herkes.map((c) => [c.uid, c]));
      let adim = 0;
      let reddedilen = 0;
      for (;;) {
        const oyun = normallestir((await get(ref(ev.db, `odalar/${KOD}/oyun`))).val()) as Oyun;
        if (oyun.durum.evre === 'bitis') break;
        if (++adim > 800) throw new Error(`oyun bitmedi: ${oyun.durum.evre}`);
        const oneri = akilliOneri(oyun, KD, bot, { tohum: 0, n: 4, strateji: 'akilli' });
        if (!oneri) throw new Error(`bot önerisi yok: ${oyun.durum.evre} ${oyun.durum.aktifMesaj?.adim}`);
        const { oyuncu, ...govde } = oneri;
        const m = await gonder(kim.get(oyuncu)!, govde as EylemGovdesi);
        if (!m.kabul) {
          reddedilen++;
          // the bot can propose something stale; nudge the phase on instead
          await gonder(kim.get(oyuncu)!, { tur: 'hazirim' });
        }
      }
      const son = normallestir((await get(ref(ev.db, `odalar/${KOD}/oyun`))).val())!;
      expect(son.durum.evre).toBe('bitis');
      expect(son.durum.sonuc).toMatch(/kazandi|kaybetti/);
      expect((await get(ref(ev.db, `odalar/${KOD}/meta/asama`))).val()).toBe('bitti');
      expect(reddedilen).toBeLessThan(20);
      console.log(`uçtan uca: ${adim} eylem, sonuç ${son.durum.sonuc}, görev ${son.durum.gorev}/${son.durum.gorevHedefi}, endeks ${son.durum.endeks}`);
    } finally {
      dur();
    }
  }, 180_000);
});

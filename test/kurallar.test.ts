// Security-rule tests (technical_spec.md §10). Run with `npm run test:rules`,
// which starts the Database emulator.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';

const TS = { '.sv': 'timestamp' };
let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'oltaya-gelme-234f8',
    database: { rules: readFileSync('database.rules.json', 'utf8'), host: '127.0.0.1', port: 9000 },
  });
});
afterAll(async () => env?.cleanup());

const db = (uid: string | null) => (uid ? env.authenticatedContext(uid).database() : env.unauthenticatedContext().database());

const meta = (hakem: string, asama = 'lobi') => ({
  kod: 'ABCD', olusturan: hakem, hakemModu: 'istemci', hakemUid: hakem, gorunurluk: 'acik', asama,
  kapasite: 4, olusturma: 1, semaSurumu: 1,
});

/** Room ABCD with host 'ev' and member 'uye'. */
async function odaKur(asama = 'lobi') {
  await env.withSecurityRulesDisabled(async (c) => {
    await c.database().ref('odalar/ABCD').set({
      meta: meta('ev', asama),
      uyeler: { ev: { ad: 'Ev', katilma: 1, bagli: true }, uye: { ad: 'Üye', katilma: 1, bagli: true } },
      oyun: { durum: { evre: 'lobi' }, ozel: { ev: { x: 1 }, uye: { x: 2 } }, hakem: { tohum: 5 } },
    });
  });
}

beforeEach(async () => {
  await env.clearDatabase();
});

describe('root and lobby', () => {
  it('nothing is readable without sign-in', async () => {
    await assertFails(db(null).ref('lobi').get());
    await assertFails(db(null).ref('odalar/ABCD/meta').get());
  });
  it('signed-in users can list the lobby; only the referee writes its entry', async () => {
    await odaKur();
    await assertSucceeds(db('yabanci').ref('lobi').get());
    const kayit = { ad: 'Ev', oyuncuSayisi: 2, kapasite: 4, mod: 'tam', olusturma: 1, sonAktivite: 1 };
    await assertSucceeds(db('ev').ref('lobi/ABCD').set(kayit));
    await assertFails(db('uye').ref('lobi/ABCD').set(kayit));
  });
  it('root is not readable even when signed in', async () => {
    await assertFails(db('ev').ref('/').get());
    await assertFails(db('ev').ref('odalar').get());
  });
});

describe('rooms', () => {
  it('a user can create a room as its referee, but not for someone else', async () => {
    await assertSucceeds(db('ev').ref('odalar/ABCD/meta').set(meta('ev')));
    await assertFails(db('kotu').ref('odalar/WXYZ/meta').set({ ...meta('baska'), kod: 'WXYZ' }));
  });
  it('an existing room cannot be taken over', async () => {
    await odaKur();
    await assertFails(db('kotu').ref('odalar/ABCD/meta').set(meta('kotu')));
    await assertFails(db('uye').ref('odalar/ABCD/meta/hakemUid').set('uye'));
  });
  it('meta is readable by any signed-in user (needed to join by code)', async () => {
    await odaKur();
    await assertSucceeds(db('yabanci').ref('odalar/ABCD/meta').get());
  });
  it('only the referee deletes the room', async () => {
    await odaKur();
    await assertFails(db('uye').ref('odalar/ABCD').remove());
    await assertSucceeds(db('ev').ref('odalar/ABCD').remove());
  });
});

describe('members', () => {
  it('anyone can join while the room is in the lobby, as themself only', async () => {
    await odaKur();
    await assertSucceeds(db('yeni').ref('odalar/ABCD/uyeler/yeni').set({ ad: 'Yeni', katilma: 2, bagli: true }));
    await assertFails(db('yeni').ref('odalar/ABCD/uyeler/baska').set({ ad: 'Sahte' }));
  });
  it('nobody new can join once the game started; members still update presence', async () => {
    await odaKur('oyunda');
    await assertFails(db('gec').ref('odalar/ABCD/uyeler/gec').set({ ad: 'Geç' }));
    await assertSucceeds(db('uye').ref('odalar/ABCD/uyeler/uye/bagli').set(false));
  });
  it('the referee can remove a member (room full)', async () => {
    await odaKur();
    await assertSucceeds(db('ev').ref('odalar/ABCD/uyeler/uye').remove());
  });
  it('the member list is visible to members only', async () => {
    await odaKur();
    await assertSucceeds(db('uye').ref('odalar/ABCD/uyeler').get());
    await assertFails(db('yabanci').ref('odalar/ABCD/uyeler').get());
  });
});

describe('action queue', () => {
  it('a member appends an action in their own name with the server time', async () => {
    await odaKur();
    await assertSucceeds(Promise.resolve(db('uye').ref('odalar/ABCD/eylemler').push({ oyuncu: 'uye', tur: 'hazirim', zaman: TS })));
  });
  it('rejects forged sender, client clock, non-members and edits', async () => {
    await odaKur();
    const q = db('uye').ref('odalar/ABCD/eylemler');
    await assertFails(Promise.resolve(q.push({ oyuncu: 'ev', tur: 'basla', zaman: TS })));
    await assertFails(Promise.resolve(q.push({ oyuncu: 'uye', tur: 'hazirim', zaman: 123 })));
    await assertFails(Promise.resolve(db('yabanci').ref('odalar/ABCD/eylemler').push({ oyuncu: 'yabanci', tur: 'katil', zaman: TS })));
    await env.withSecurityRulesDisabled((c) => c.database().ref('odalar/ABCD/eylemler/e1').set({ oyuncu: 'uye', tur: 'hazirim', zaman: 1 }));
    await assertFails(db('uye').ref('odalar/ABCD/eylemler/e1').set({ oyuncu: 'uye', tur: 'basla', zaman: TS }));
    await assertFails(db('uye').ref('odalar/ABCD/eylemler/e1').remove());
  });
  it('only the referee reads the queue', async () => {
    await odaKur();
    await assertSucceeds(db('ev').ref('odalar/ABCD/eylemler').get());
    await assertFails(db('uye').ref('odalar/ABCD/eylemler').get());
  });
});

describe('game state', () => {
  it('only the referee writes state and receipts', async () => {
    await odaKur();
    await assertSucceeds(db('ev').ref('odalar/ABCD/oyun/durum/evre').set('kurulum'));
    await assertSucceeds(db('ev').ref('odalar/ABCD/islenen/e1').set({ kabul: true, surum: 1 }));
    await assertFails(db('uye').ref('odalar/ABCD/oyun/durum/endeks').set(12));
    await assertFails(db('uye').ref('odalar/ABCD/oyun/ozel/uye/kelimeler').set(['a']));
    await assertFails(db('uye').ref('odalar/ABCD/islenen/e1').set({ kabul: true }));
  });
  it('members read public state and their own private state only', async () => {
    await odaKur();
    await assertSucceeds(db('uye').ref('odalar/ABCD/oyun/durum').get());
    await assertSucceeds(db('uye').ref('odalar/ABCD/oyun/ozel/uye').get());
    await assertFails(db('uye').ref('odalar/ABCD/oyun/ozel/ev').get());
    await assertFails(db('uye').ref('odalar/ABCD/oyun/hakem').get());
    await assertFails(db('uye').ref('odalar/ABCD/oyun').get());
    await assertFails(db('yabanci').ref('odalar/ABCD/oyun/durum').get());
  });
  it('the referee reads the whole game node (for transactions)', async () => {
    await odaKur();
    await assertSucceeds(db('ev').ref('odalar/ABCD/oyun').get());
  });
});

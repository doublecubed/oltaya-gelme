// The referee loop (client-referee mode): process queued actions one at a time, in
// push-key order, skipping those that already have a receipt. No DOM here, so tests can
// run it under Node against the emulator.
import { get, onChildAdded, onValue, orderByKey, query, ref, type Database } from 'firebase/database';
import { depoOlustur } from './depoIstemci';
import { eylemiIsle } from '../hakem/hakem';
import { KD } from '../veri/kartlar';

export function hakemDongusu(db: Database, kod: string): () => void {
  const depo = depoOlustur(db);
  let durdu = false;
  let zincir: Promise<unknown> = Promise.resolve();
  const islenmis = new Set<string>();
  const birakilacak: (() => void)[] = [];

  // Keep the game node cached so transactions start from the real value.
  birakilacak.push(onValue(ref(db, `odalar/${kod}/oyun`), () => {}));

  (async () => {
    const s = await get(ref(db, `odalar/${kod}/islenen`)).catch(() => null);
    Object.keys(s?.val() ?? {}).forEach((k) => islenmis.add(k));
    if (durdu) return;
    birakilacak.push(onChildAdded(query(ref(db, `odalar/${kod}/eylemler`), orderByKey()), (snap) => {
      const id = snap.key!;
      if (islenmis.has(id)) return;
      islenmis.add(id);
      zincir = zincir
        .then(() => (durdu ? null : eylemiIsle(depo, KD, kod, id, snap.val())))
        .catch((h) => console.error('hakem', id, h));
    }));
  })();

  return () => {
    durdu = true;
    birakilacak.forEach((f) => f());
  };
}

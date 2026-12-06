// Depo (storage adapter) for the client SDK. Used by the host's referee loop.
import { get, ref, remove, runTransaction, set, update, type Database } from 'firebase/database';
import { veritabaninaHazirla, type Depo, type OdaMeta } from '../hakem/depo';

export function depoOlustur(db: Database): Depo {
  return {
    async oyunuGuncelle(kod, f) {
      const r = await runTransaction(ref(db, `odalar/${kod}/oyun`), (mevcut) => f(mevcut), { applyLocally: false });
      return { yazildi: r.committed };
    },
    async metaOku(kod) {
      const s = await get(ref(db, `odalar/${kod}/meta`));
      return (s.val() as OdaMeta | null) ?? null;
    },
    async metaGuncelle(kod, alanlar) {
      await update(ref(db, `odalar/${kod}/meta`), veritabaninaHazirla(alanlar));
    },
    async makbuzYaz(kod, eylemId, makbuz) {
      await set(ref(db, `odalar/${kod}/islenen/${eylemId}`), veritabaninaHazirla(makbuz));
    },
    async lobiYaz(kod, kayit) {
      if (kayit) await set(ref(db, `lobi/${kod}`), kayit);
      else await remove(ref(db, `lobi/${kod}`));
    },
    async uyeSil(kod, uid) {
      await remove(ref(db, `odalar/${kod}/uyeler/${uid}`));
    },
  };
}

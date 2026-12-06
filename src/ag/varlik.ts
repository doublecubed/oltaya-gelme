// Presence: uyeler/{uid}/bagli follows the connection, via onDisconnect.
import { onDisconnect, onValue, ref, serverTimestamp, update } from 'firebase/database';
import { db } from './firebase';

export function varlikBaslat(kod: string, uid: string): () => void {
  const yer = ref(db, `odalar/${kod}/uyeler/${uid}`);
  const birak = onValue(ref(db, '.info/connected'), async (s) => {
    if (s.val() !== true) return;
    try {
      await onDisconnect(yer).update({ bagli: false, sonGorulme: serverTimestamp() });
      await update(yer, { bagli: true, sonGorulme: serverTimestamp() });
    } catch {
      // not a member (any more): nothing to track
    }
  });
  return () => {
    birak();
    onDisconnect(yer).cancel().catch(() => {});
  };
}

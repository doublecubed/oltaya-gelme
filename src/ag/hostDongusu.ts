// Host side: the referee loop plus keeping the screen on.
import { db } from './firebase';
import { hakemDongusu } from './hakemDongusu';

export function hakemBaslat(kod: string): () => void {
  const dur = hakemDongusu(db, kod);
  const kilit = ekranKilidi();
  return () => { dur(); kilit(); };
}

/** Keep the host's screen on (Screen Wake Lock API), re-acquiring when the tab returns. */
function ekranKilidi(): () => void {
  type Kilit = { release(): Promise<void> };
  const nav = navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<Kilit> } };
  if (!nav.wakeLock) return () => {};
  let k: Kilit | null = null;
  const al = () => { nav.wakeLock!.request('screen').then((x) => (k = x)).catch(() => {}); };
  const gorunur = () => { if (document.visibilityState === 'visible') al(); };
  al();
  document.addEventListener('visibilitychange', gorunur);
  return () => {
    document.removeEventListener('visibilitychange', gorunur);
    k?.release().catch(() => {});
  };
}

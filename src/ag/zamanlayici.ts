// Timeouts are actions (D-005): when a countdown passes, a client sends sureDoldu.
// The host sends it right away; others wait a few seconds in case the host is slow.
import type { Durum } from '../motor/durum';
import { eylemGonder, sunucuSimdi } from './kanal';

export function zamanlayici(kod: string, evSahibiMiyim: boolean) {
  let zaman: ReturnType<typeof setTimeout> | null = null;
  let son: string | null = null;
  let mevcut: Durum | null = null;
  const gecikme = evSahibiMiyim ? 250 : 3000;

  const kur = () => {
    if (zaman) clearTimeout(zaman);
    zaman = null;
    const s = mevcut?.sayac;
    if (!s || mevcut?.evre === 'bitis') return;
    const kalan = s.bitis - sunucuSimdi() + gecikme;
    zaman = setTimeout(() => {
      if (mevcut?.sayac?.anahtar !== s.anahtar) return;
      if (son === s.anahtar && !evSahibiMiyim) return;
      son = s.anahtar;
      eylemGonder(kod, { tur: 'sureDoldu', veri: { anahtar: s.anahtar } }).catch(() => {});
      // if it got lost, try again a little later
      zaman = setTimeout(kur, 5000);
    }, Math.max(0, kalan));
  };
  const gorunur = () => { if (document.visibilityState === 'visible') kur(); };
  document.addEventListener('visibilitychange', gorunur);
  return {
    guncelle(d: Durum | null) {
      const degisti = d?.sayac?.anahtar !== mevcut?.sayac?.anahtar || d?.sayac?.bitis !== mevcut?.sayac?.bitis;
      mevcut = d;
      if (degisti) kur();
    },
    durdur() {
      if (zaman) clearTimeout(zaman);
      document.removeEventListener('visibilitychange', gorunur);
    },
  };
}

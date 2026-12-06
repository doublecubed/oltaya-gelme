// Room container: joins, subscribes, runs the referee loop on the host, and shows the
// screen for the current phase.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { girisYap } from '../ag/kimlik';
import { odayaKatil } from '../ag/oda';
import { durumDinle, eylemGonder, makbuzBekle, metaDinle, ozelDinle, uyelerDinle, type Uye } from '../ag/kanal';
import { varlikBaslat } from '../ag/varlik';
import { hakemBaslat } from '../ag/hostDongusu';
import { zamanlayici } from '../ag/zamanlayici';
import { bosOzel, type Durum, type Ozel } from '../motor/durum';
import type { EylemGovdesi } from '../motor/eylem';
import type { OdaMeta } from '../hakem/depo';
import { AD_ANAHTARI, SON_ODA } from './Giris';
import { git } from './yol';
import { HakemUyarisi, OdaCtx, tost, type OdaBaglami } from './ortak';
import { RED_METNI } from './metinler';
import { Lobi } from './Lobi';
import { Kurulum } from './Kurulum';
import { Sabah } from './Sabah';
import { Gunduz } from './Gunduz';
import { Aksam } from './Aksam';
import { Gece } from './Gece';
import { HaftaFisi } from './HaftaFisi';
import { kalici } from '../ag/kalici';

type Asama = 'yukleniyor' | 'adGerek' | 'icerde' | 'yok' | 'basladi' | 'dolu' | 'kapandi' | 'hata';

export function Oda({ kod }: { kod: string }) {
  const [asama, setAsama] = useState<Asama>('yukleniyor');
  const [uid, setUid] = useState<string | null>(null);
  const [meta, setMeta] = useState<OdaMeta | null>(null);
  const [durum, setDurum] = useState<Durum | null>(null);
  const [ozel, setOzel] = useState<Ozel>(bosOzel());
  const [uyeler, setUyeler] = useState<Record<string, Uye>>({});
  const [mesgul, setMesgul] = useState(false);
  const [ad, setAd] = useState(() => kalici.getItem(AD_ANAHTARI) ?? '');

  const katil = async (isim: string) => {
    setAsama('yukleniyor');
    try {
      const u = await girisYap();
      setUid(u);
      const r = await odayaKatil(kod, isim);
      if (r === 'yok') return setAsama('yok');
      if (r === 'basladi') return setAsama('basladi');
      kalici.setItem(SON_ODA, kod);
      setAsama('icerde');
    } catch (h) {
      console.error(h);
      setAsama('hata');
    }
  };

  useEffect(() => {
    const isim = kalici.getItem(AD_ANAHTARI);
    if (isim) katil(isim);
    else setAsama('adGerek');
  }, [kod]);

  // subscriptions once inside
  useEffect(() => {
    if (asama !== 'icerde' || !uid) return;
    const birak = [
      metaDinle(kod, (m) => { setMeta(m); if (!m) setAsama('kapandi'); }),
      durumDinle(kod, setDurum, () => setAsama((a) => (a === 'icerde' ? 'dolu' : a))),
      ozelDinle(kod, uid, setOzel),
      uyelerDinle(kod, setUyeler),
      varlikBaslat(kod, uid),
    ];
    return () => birak.forEach((f) => f());
  }, [asama, uid, kod]);

  // the referee loop runs on the host's device
  const hakemBenim = !!meta && !!uid && meta.hakemUid === uid && asama === 'icerde';
  useEffect(() => {
    if (!hakemBenim) return;
    return hakemBaslat(kod);
  }, [hakemBenim, kod]);

  // timeouts
  const zam = useRef<ReturnType<typeof zamanlayici> | null>(null);
  useEffect(() => {
    if (asama !== 'icerde' || !meta || !uid) return;
    zam.current = zamanlayici(kod, meta.hakemUid === uid);
    return () => { zam.current?.durdur(); zam.current = null; };
  }, [asama, meta?.hakemUid, uid, kod]);
  useEffect(() => { zam.current?.guncelle(durum); }, [durum]);

  // a member removed from a full room loses read access
  useEffect(() => {
    if (asama === 'dolu') kalici.removeItem(SON_ODA);
  }, [asama]);

  const baglam = useMemo<OdaBaglami | null>(() => {
    if (!uid || !meta || !durum) return null;
    const ben = durum.oyuncular.find((p) => p.id === uid) ?? null;
    return {
      kod, uid, meta, durum, ozel, uyeler, ben, mesgul,
      evSahibiMiyim: durum.evSahibi === uid,
      gonder: async (g: EylemGovdesi, baglamli = false) => {
        setMesgul(true);
        try {
          const b = baglamli ? { gun: durum.gun, evre: durum.evre, ...(durum.aktifMesaj ? { mesajNo: durum.aktifMesaj.no } : {}) } : null;
          const id = await eylemGonder(kod, g, b);
          const m = await makbuzBekle(kod, id);
          if (!m) tost('Ev sahibinden yanıt gelmedi. Bağlantıyı kontrol et.');
          else if (!m.kabul) tost(RED_METNI[m.neden ?? 'hata'] ?? RED_METNI.hata);
          return m;
        } catch (h) {
          console.error(h);
          tost('Gönderilemedi. Bağlantını kontrol et.');
          return null;
        } finally {
          setMesgul(false);
        }
      },
    };
  }, [uid, meta, durum, ozel, uyeler, mesgul, kod]);

  if (asama === 'adGerek') {
    return (
      <div class="ekran kagit">
        <h1 class="baslik-oyun h1">Oltaya Gelme!</h1>
        <p class="soluk">Odaya katılıyorsun: <b>{kod}</b></p>
        <label class="kucuk soluk" for="ad">Adın</label>
        <input id="ad" class="girdi" maxLength={20} value={ad} onInput={(e) => setAd((e.target as HTMLInputElement).value)} />
        <button class="btn kirmizi buyuk tam mt" disabled={!ad.trim()} onClick={() => {
          kalici.setItem(AD_ANAHTARI, ad.trim().slice(0, 20));
          katil(ad.trim().slice(0, 20));
        }}>Katıl</button>
        <button class="baglanti mt" onClick={() => git('/')}>Ana sayfa</button>
      </div>
    );
  }
  if (asama !== 'icerde' && asama !== 'yukleniyor') {
    const metin: Record<string, string> = {
      yok: `${kod} kodlu bir oda yok. Kodu kontrol et.`,
      basladi: 'Bu odada oyun başlamış. Yeni oyunculara kapalı.',
      dolu: 'Oda dolu ya da odadan çıkarıldın.',
      kapandi: 'Ev sahibi odayı kapattı.',
      hata: 'Bağlantı kurulamadı. Sayfayı yenileyip tekrar dene.',
    };
    return (
      <div class="ekran kagit">
        <h1 class="baslik-oyun h1">Oltaya Gelme!</h1>
        <p>{metin[asama]}</p>
        <button class="btn koyu tam mt" onClick={() => { kalici.removeItem(SON_ODA); git('/'); }}>Ana sayfa</button>
      </div>
    );
  }
  if (!baglam || !baglam.ben) {
    return (
      <div class="ekran kagit">
        <h1 class="baslik-oyun h1">Oltaya Gelme!</h1>
        <p class="soluk">{asama === 'yukleniyor' ? 'Bağlanıyor…' : 'Odaya katılıyorsun… Ev sahibinin onayı bekleniyor.'}</p>
        <button class="baglanti" onClick={() => git('/')}>Vazgeç</button>
      </div>
    );
  }

  const e = baglam.durum.evre;
  return (
    <OdaCtx.Provider value={baglam}>
      {e === 'lobi' && <Lobi />}
      {e === 'kurulum' && <Kurulum />}
      {e === 'sabah' && <Sabah />}
      {e === 'gunduz' && <Gunduz />}
      {e === 'aksam' && <Aksam />}
      {e === 'gece' && <Gece />}
      {e === 'bitis' && <HaftaFisi />}
      <div style={{ position: 'fixed', top: 'calc(env(safe-area-inset-top) + 54px)', left: 0, right: 0, maxWidth: 440, margin: '0 auto', padding: '0 12px', zIndex: 30 }}>
        <HakemUyarisi />
      </div>
    </OdaCtx.Provider>
  );
}

// Home: name, create a room, join by code, public lobby.
import { useEffect, useState } from 'preact/hooks';
import { kodGecerli, lobiDinle, odaKur, type LobiSatiri } from '../ag/oda';
import { girisYap } from '../ag/kimlik';
import { git } from './yol';
import { Ikon, tost } from './ortak';
import { kalici } from '../ag/kalici';

export const AD_ANAHTARI = 'oltaya.ad';
export const SON_ODA = 'oltaya.sonOda';

export function Giris() {
  const [ad, setAd] = useState(() => kalici.getItem(AD_ANAHTARI) ?? '');
  const [kod, setKod] = useState('');
  const [gorunurluk, setGorunurluk] = useState<'ozel' | 'acik'>('ozel');
  const [mod, setMod] = useState<'tam' | 'ders'>('tam');
  const [kapasite, setKapasite] = useState(4);
  const [odalar, setOdalar] = useState<LobiSatiri[]>([]);
  const [mesgul, setMesgul] = useState(false);
  const sonOda = kalici.getItem(SON_ODA);

  useEffect(() => {
    let birak: (() => void) | null = null;
    girisYap().then(() => { birak = lobiDinle(setOdalar); }).catch(() => tost('Bağlantı kurulamadı.'));
    return () => birak?.();
  }, []);

  const adTamam = ad.trim().length > 0;
  const adKaydet = () => kalici.setItem(AD_ANAHTARI, ad.trim().slice(0, 20));

  const kur = async () => {
    if (!adTamam) return tost('Önce adını yaz.');
    adKaydet();
    setMesgul(true);
    try {
      const k = await odaKur({ ad: ad.trim().slice(0, 20), gorunurluk, mod, kapasite });
      kalici.setItem(SON_ODA, k);
      git(`/oda/${k}`);
    } catch (h) {
      console.error(h);
      tost('Oda kurulamadı. Bağlantını kontrol et.');
    } finally {
      setMesgul(false);
    }
  };
  const katil = (k: string) => {
    if (!adTamam) return tost('Önce adını yaz.');
    if (!kodGecerli(k)) return tost('Kod dört harf ya da rakam.');
    adKaydet();
    git(`/oda/${k}`);
  };

  return (
    <div class="ekran kagit">
      <div class="satir arasi">
        <h1 class="baslik-oyun h1">Oltaya Gelme!</h1>
        <span style={{ color: 'var(--kirmizi)' }}>{Ikon.olta(30)}</span>
      </div>
      <p class="soluk" style={{ marginTop: 0 }}>Birlikte oynanan bir siber güvenlik oyunu. 2-5 kişi, herkes kendi telefonundan.</p>

      <label class="kucuk soluk" for="ad">Adın</label>
      <input id="ad" class="girdi" maxLength={20} value={ad} placeholder="Örneğin: Elif" autocomplete="nickname"
        onInput={(e) => setAd((e.target as HTMLInputElement).value)} />

      {sonOda && (
        <button class="btn hafif tam mt" onClick={() => git(`/oda/${sonOda}`)}>Son odana dön: {sonOda}</button>
      )}

      <h2 class="h2">Koda katıl</h2>
      <div class="satir">
        <input class="girdi kod esnek" maxLength={4} value={kod} placeholder="KOD" autocapitalize="characters" autocomplete="off"
          onInput={(e) => setKod((e.target as HTMLInputElement).value.toLocaleUpperCase('en').replace(/[^A-Z0-9]/g, ''))}
          onKeyDown={(e) => { if (e.key === 'Enter') katil(kod); }} />
        <button class="btn koyu" style={{ minHeight: 50 }} onClick={() => katil(kod)}>Katıl</button>
      </div>

      <h2 class="h2">Oda kur</h2>
      <div class="dikey">
        <div class="secici" role="radiogroup" aria-label="Görünürlük">
          <button class={gorunurluk === 'ozel' ? 'secili' : ''} onClick={() => setGorunurluk('ozel')}>Özel · kodla</button>
          <button class={gorunurluk === 'acik' ? 'secili' : ''} onClick={() => setGorunurluk('acik')}>Herkese açık</button>
        </div>
        <div class="secici" role="radiogroup" aria-label="Oyun">
          <button class={mod === 'tam' ? 'secili' : ''} onClick={() => setMod('tam')}>Tam oyun · 5 gün</button>
          <button class={mod === 'ders' ? 'secili' : ''} onClick={() => setMod('ders')}>Ders modu · 3 gün</button>
        </div>
        <div class="secici" role="radiogroup" aria-label="Oyuncu sayısı">
          {[2, 3, 4, 5].map((n) => (
            <button key={n} class={kapasite === n ? 'secili' : ''} onClick={() => setKapasite(n)}>{n} kişi</button>
          ))}
        </div>
        <button class="btn kirmizi buyuk tam" disabled={mesgul} onClick={kur}>{mesgul ? 'Kuruluyor…' : 'Oda kur'}</button>
      </div>

      <h2 class="h2">Açık odalar</h2>
      {odalar.length === 0 && <p class="soluk kucuk">Şu an açık oda yok. Arkadaşlarınla oynamak için özel oda kurup kodu paylaş.</p>}
      <div class="dikey">
        {odalar.map((o) => (
          <div class="oyuncu-satiri" key={o.kod}>
            <div class="esnek">
              <b>{o.ad}</b> <span class="soluk kucuk">· {o.kod}</span>
              <div class="soluk kucuk">{o.mod === 'tam' ? 'Tam oyun' : 'Ders modu'} · {o.oyuncuSayisi}/{o.kapasite} kişi</div>
            </div>
            <button class="btn koyu" onClick={() => katil(o.kod)}>Katıl</button>
          </div>
        ))}
      </div>
      <div class="bosluk" />
      <p class="soluk kucuk ortala mt2">Oyun içi sohbet yok: mesajları sesli okuyup tartışmak oyunun parçası. Aynı odada değilseniz sesli aramada oynayın.</p>
    </div>
  );
}

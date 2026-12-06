// Night: dark lock screen with the scan result and the index change.
import { GUN_AD, HESAP_AD, taramaMetni } from './metinler';
import { Ikon, UstHap, oyuncuAdi, useOda } from './ortak';

export function Gece() {
  const { durum, ben, gonder, mesgul, evSahibiMiyim, uid } = useOda();
  const g = durum.geceSonucu;
  if (!ben || !g) return null;
  const sonGun = durum.gun + 1 >= durum.gunSayisi;
  const hazirSayisi = durum.oyuncular.filter((p) => p.hazir).length;
  const eskiDusmus = g.dusmusToplam - g.dusenler.length;
  return (
    <div class="ekran gece">
      <UstHap />
      <div class="kilit-ust">
        {Ikon.ay(20)}
        <div class="kilit-gun">{GUN_AD[durum.gun]} gecesi · Gün {durum.gun + 1}</div>
        <div class="kilit-saat">23:00</div>
      </div>
      <div class="buzlu">
        <div class="satir arasi"><span>Şehir Güven Endeksi</span><b style={{ fontSize: 22 }}>{g.endeksOnce} → {g.endeksSonra}</b></div>
        <div class="endeks-cubugu" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => <i key={i} class={i < g.endeksSonra ? 'dolu' : i < g.endeksOnce ? 'kayip' : ''} />)}
        </div>
        <div class="soluk kucuk">Görev {durum.gorev} / {durum.gorevHedefi}</div>
      </div>
      <div class="bosluk" />
      <div class="dikey">
        <div class="bildirim">
          <div class="ikon">{Ikon.ay()}</div>
          <div class="esnek"><b>Tarama yapıldı</b><span>{durum.taramalar.map(taramaMetni).join(' · ')}</span></div>
        </div>
        {g.dusenler.length === 0 && (
          <div class="bildirim"><div class="ikon yesil">{Ikon.tik()}</div><div class="esnek"><b>Taramada hesap düşmedi</b><span>Hesaplarınız bu gece güvende.</span></div></div>
        )}
        {g.dusenler.map((d, i) => (
          <div class="bildirim" key={i}>
            <div class="ikon kirmizi">{Ikon.kilitAcik()}</div>
            <div class="esnek">
              <b>{HESAP_AD[d.hesap]} hesabı ele geçirildi: {d.oyuncu === uid ? 'senin' : oyuncuAdi(durum, d.oyuncu)}</b>
              <span>Yarın bu adla sahte mesaj gelebilir. Kurtar: 2 Zaman.</span>
            </div>
          </div>
        ))}
        {eskiDusmus > 0 && (
          <div class="bildirim"><div class="ikon kirmizi">{Ikon.carpi()}</div><div class="esnek"><b>Kurtarılmamış hesaplar: {eskiDusmus}</b><span>Her biri endeksi 1 düşürdü.</span></div></div>
        )}
        <div class="bildirim">
          <div class="ikon">{Ikon.banka()}</div>
          <div class="esnek"><b>Şehir payı: endeks −1</b><span>Şehirde başka yerlerde de oltaya gelenler var.</span></div>
        </div>
      </div>
      <button class="btn acik buyuk tam mt2" style={{ color: 'var(--murekkep)' }} disabled={mesgul || ben.hazir}
        onClick={() => gonder({ tur: 'hazirim' }, true)}>
        {ben.hazir ? `Bekleniyor · ${hazirSayisi}/${durum.oyuncular.length}` : sonGun ? 'Hafta Fişi' : 'Sabaha geç'}
      </button>
      {evSahibiMiyim && <button class="baglanti" style={{ color: '#9cc7ff' }} disabled={mesgul} onClick={() => gonder({ tur: 'evreIlerlet' }, true)}>Herkesi bekleme</button>}
    </div>
  );
}

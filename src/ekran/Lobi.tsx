// Lobby: room code + QR, seat order, characters, settings, start.
import qrcode from 'qrcode-generator';
import { useMemo, useState } from 'preact/hooks';
import { odadanAyril } from '../ag/oda';
import { KARTLAR } from '../veri/kartlar';
import { git } from './yol';
import { Avatar, Ikon, useOda, tost } from './ortak';
import { Portre } from './gorseller';
import { SON_ODA } from './Giris';
import { kalici } from '../ag/kalici';

export function davetBaglantisi(kod: string) {
  return `${location.origin}${location.pathname}#/oda/${kod}`;
}

function Qr({ metin }: { metin: string }) {
  const svg = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(metin);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  }, [metin]);
  return <div class="qr" aria-label="Katılma bağlantısının QR kodu" dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function Lobi() {
  const { kod, durum, uid, uyeler, evSahibiMiyim, gonder, mesgul, meta } = useOda();
  const [ayrilma, setAyrilma] = useState(false);
  const ps = durum.oyuncular;
  const n = ps.length;
  const link = davetBaglantisi(kod);
  const hazir = n >= 2 && ps.every((p) => p.karakter);

  const tasi = (i: number, yon: -1 | 1) => {
    const j = i + yon;
    if (j < 0 || j >= n) return;
    const sira = ps.map((p) => p.id);
    [sira[i], sira[j]] = [sira[j], sira[i]];
    gonder({ tur: 'koltukDiz', veri: { sira } });
  };

  const paylas = async () => {
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (nav.share) { await nav.share({ title: 'Oltaya Gelme!', text: `Oda kodu: ${kod}`, url: link }).catch(() => {}); return; }
    await navigator.clipboard?.writeText(link).then(() => tost('Bağlantı kopyalandı.')).catch(() => tost(link));
  };

  const ayril = async () => {
    setAyrilma(true);
    await odadanAyril(kod, evSahibiMiyim).catch(() => {});
    kalici.removeItem(SON_ODA);
    git('/');
  };

  const benimKarakter = ps.find((p) => p.id === uid)?.karakter ?? null;

  return (
    <div class="ekran kagit">
      <div class="satir arasi">
        <h1 class="baslik-oyun h1">Oltaya Gelme!</h1>
        <span class="soluk">Lobi</span>
      </div>

      <div class="kart satir mt kod-satir" style={{ alignItems: 'flex-start' }}>
        <div class="esnek">
          <div class="soluk kucuk">Oda kodu · {meta.gorunurluk === 'acik' ? 'herkese açık' : 'özel'}</div>
          <div class="kod-kutular mt" aria-label={`Oda kodu ${kod.split('').join(' ')}`}>
            {kod.split('').map((h, i) => <span key={i}>{h}</span>)}
          </div>
          <button class="baglanti" style={{ paddingLeft: 0 }} onClick={paylas}>Davet bağlantısını paylaş</button>
        </div>
        <Qr metin={link} />
      </div>

      <div class="satir arasi">
        <h2 class="h2">Masadaki sırayla dizin</h2>
        <span class="soluk">{n} / {durum.kapasite}</span>
      </div>
      <p class="soluk kucuk" style={{ marginTop: 0 }}>
        Tanıdık mesajları sıradaki oyuncunun adıyla gelir. {evSahibiMiyim ? 'Okları kullanarak sırayı değiştir.' : 'Sırayı ev sahibi ayarlar.'}
      </p>
      <div class="dikey">
        {ps.map((p, i) => {
          const sag = ps[(i + 1) % n];
          const k = p.karakter ? KARTLAR.karakter.find((x) => x.id === p.karakter) : null;
          return (
            <div class="oyuncu-satiri" key={p.id}>
              <Avatar ad={p.ad} koltuk={i} karakter={p.karakter} bagli={uyeler[p.id]?.bagli !== false} />
              <div class="esnek">
                <b>{p.ad}</b>
                {p.id === durum.evSahibi && <span class="soluk" style={{ fontSize: 13 }}> ev sahibi</span>}
                {p.id === uid && <span class="soluk kucuk"> · sen</span>}
                <div class="soluk kucuk">{k ? k.ad : 'Karakter seçmedi'}{n > 1 ? ` · Sağındaki: ${sag.ad}` : ''}</div>
              </div>
              {evSahibiMiyim && n > 1 && (
                <div class="satir" style={{ gap: 4 }}>
                  <button class="ok" aria-label="Yukarı" disabled={i === 0 || mesgul} onClick={() => tasi(i, -1)}>▲</button>
                  <button class="ok" aria-label="Aşağı" disabled={i === n - 1 || mesgul} onClick={() => tasi(i, 1)}>▼</button>
                </div>
              )}
            </div>
          );
        })}
        {n < 2 && <p class="soluk kucuk">En az iki oyuncu gerekiyor. Kodu ya da QR'ı paylaş.</p>}
      </div>

      <h2 class="h2">Karakterini seç</h2>
      <div class="karakterler">
        {KARTLAR.karakter.map((k) => {
          const sahip = ps.find((p) => p.karakter === k.id);
          const benim = sahip?.id === uid;
          return (
            <button key={k.id} class={`karakter${benim ? ' secili' : ''}${sahip && !benim ? ' alinmis' : ''}`}
              disabled={mesgul || (!!sahip && !benim)}
              onClick={() => gonder({ tur: 'karakterSec', veri: { karakter: benim ? null : k.id } })}>
              <div class="satir" style={{ gap: 8 }}><Portre karakter={k.id} boyut={44} /><b>{k.ad}</b></div>
              <small>{k.yas} · {k.meslek}</small>
              <small>{k.yetenek}</small>
              {sahip && <small style={{ color: benim ? 'var(--murekkep)' : undefined, fontWeight: 600 }}>{benim ? 'Senin karakterin' : `Seçti: ${sahip.ad}`}</small>}
            </button>
          );
        })}
      </div>

      <h2 class="h2">Oyun</h2>
      {evSahibiMiyim ? (
        <div class="dikey">
          <div class="secici">
            <button class={durum.mod === 'tam' ? 'secili' : ''} disabled={mesgul} onClick={() => gonder({ tur: 'ayarla', veri: { mod: 'tam' } })}>Tam oyun · 5 gün</button>
            <button class={durum.mod === 'ders' ? 'secili' : ''} disabled={mesgul} onClick={() => gonder({ tur: 'ayarla', veri: { mod: 'ders' } })}>Ders modu · 3 gün</button>
          </div>
          <div class="secici">
            {[2, 3, 4, 5].map((k) => (
              <button key={k} class={durum.kapasite === k ? 'secili' : ''} disabled={mesgul || k < n}
                onClick={() => gonder({ tur: 'ayarla', veri: { kapasite: k } })}>{k} kişi</button>
            ))}
          </div>
          <div class="secici">
            <button class={durum.sureCarpani === 1 ? 'secili' : ''} disabled={mesgul} onClick={() => gonder({ tur: 'ayarla', veri: { sureCarpani: 1 } })}>Normal süreler</button>
            <button class={durum.sureCarpani !== 1 ? 'secili' : ''} disabled={mesgul} onClick={() => gonder({ tur: 'ayarla', veri: { sureCarpani: 1.5 } })}>Uzun süreler ×1,5</button>
          </div>
        </div>
      ) : (
        <p class="soluk">{durum.mod === 'tam' ? 'Tam oyun · 5 gün' : 'Ders modu · 3 gün'}{durum.sureCarpani !== 1 ? ' · uzun süreler' : ''}</p>
      )}

      <div class="bosluk" />
      {evSahibiMiyim ? (
        <>
          <p class="satir soluk kucuk mt2">{Ikon.telefon(18)} Oyunu bu cihaz yönetiyor. Oyun boyunca bu sekme açık, ekran açık kalsın.</p>
          <button class="btn koyu buyuk tam" disabled={!hazir || mesgul} onClick={() => gonder({ tur: 'basla' })}>Oyunu başlat</button>
          {!hazir && <p class="soluk kucuk ortala">{n < 2 ? 'En az iki oyuncu gerekiyor.' : 'Herkes bir karakter seçmeli.'}</p>}
        </>
      ) : (
        <p class="ortala soluk mt2">{benimKarakter ? 'Ev sahibi başlatınca oyun açılacak.' : 'Bir karakter seç.'}</p>
      )}
      <button class="baglanti" disabled={ayrilma} onClick={ayril}>{evSahibiMiyim ? 'Odayı kapat' : 'Odadan ayrıl'}</button>
    </div>
  );
}

// End: the Week Receipt.
import { KARTLAR } from '../veri/kartlar';
import { ISTEK_TUR_AD } from './metinler';
import { git } from './yol';
import { useOda } from './ortak';
import { SON_ODA } from './Giris';
import { kalici } from '../ag/kalici';

export function HaftaFisi() {
  const { durum, ozel, ben } = useOda();
  const ist = durum.istatistik;
  const kazandi = durum.sonuc === 'kazandi';
  const neden = durum.bitisNedeni === 'endeks' ? 'Şehir Güven Endeksi sıfıra indi.'
    : durum.bitisNedeni === 'gorev' ? 'Görev hedefi tutmadı.' : 'Görev hedefi tuttu, şehir ayakta.';
  const gunler = Array.from({ length: durum.gunSayisi }, (_, g) => {
    const t = ozel.tahminGecmisi.filter((x) => x.gun === g);
    return { g, dogru: t.filter((x) => x.dogru).length, toplam: t.length };
  });
  const yanlislar: Record<string, number> = {};
  ozel.tahminGecmisi.filter((x) => !x.dogru).forEach((x) => { yanlislar[x.tur] = (yanlislar[x.tur] ?? 0) + 1; });
  const enCok = Object.entries(yanlislar).sort((a, b) => b[1] - a[1])[0];
  const yakalanan = ist.oltaEngellendi + ist.oltaDogrulandi;
  return (
    <div class="ekran kagit">
      <div class="fis mt">
        <h2>HAFTA FİŞİ</h2>
        <div class="ortala soluk">Oltaya Gelme! · oda {durum.kod}</div>
        <div class="cizgi" />
        <div class={`sonuc ${kazandi ? 'kazandi' : 'kaybetti'}`}>{kazandi ? 'KAZANDINIZ' : 'KAYBETTİNİZ'}</div>
        <div class="ortala">{neden}</div>
        <div class="cizgi" />
        <div class="s"><span>Endeks</span><b>{durum.endeks} / 12</b></div>
        <div class="s"><span>Görev</span><b>{durum.gorev} / {durum.gorevHedefi}</b></div>
        <div class="s"><span>Gün</span><b>{Math.min(durum.gun + 1, durum.gunSayisi)} / {durum.gunSayisi}</b></div>
        <div class="s"><span>Endeks gün gün</span><b>{[6, ...durum.endeksGecmisi].join(' › ')}</b></div>
        <div class="cizgi" />
        <div class="s"><span>Gelen mesaj</span><b>{ist.mesaj}</b></div>
        <div class="s"><span>Olta</span><b>{ist.olta}</b></div>
        <div class="s"><span>Yakalanan olta</span><b>{yakalanan}</b></div>
        <div class="s"><span>Uyulan olta</span><b>{ist.oltaUyuldu}</b></div>
        <div class="s"><span>Yanlış alarm</span><b>{ist.yanlisAlarm}</b></div>
        <div class="s"><span>Hedefli mesaj</span><b>{ist.hedefli}</b></div>
        <div class="s"><span>Düşen hesap</span><b>{ist.dusenHesap}</b></div>
        <div class="cizgi" />
        <div><b>{ben?.ad}</b> · ilk tahmin isabeti</div>
        {gunler.map((x) => (
          <div class="s" key={x.g}><span>Gün {x.g + 1}</span><b>{x.toplam ? `${x.dogru} / ${x.toplam}` : '—'}</b></div>
        ))}
        {enCok && <div class="mt">En çok yanıldığın: <b>{ISTEK_TUR_AD[enCok[0]] ?? enCok[0]}</b></div>}
        <div class="cizgi" />
        <div><b>Altın kurallar</b></div>
        <ol style={{ paddingLeft: 18, margin: '6px 0' }}>{KARTLAR.altin_kurallar.map((k, i) => <li key={i}>{k}</li>)}</ol>
        <div><b>Hesabın ele geçirilirse</b></div>
        <ol style={{ paddingLeft: 18, margin: '6px 0' }}>{KARTLAR.kurtarma_adimlari.map((k, i) => <li key={i}>{k}</li>)}</ol>
        <div class="cizgi" />
        <div class="ortala soluk">Teşekkürler · tekrar bekleriz</div>
      </div>
      <button class="btn koyu buyuk tam mt2" onClick={() => { kalici.removeItem(SON_ODA); git('/'); }}>Yeni oyun</button>
    </div>
  );
}

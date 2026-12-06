// Morning: lock screen with the day card, tonight's scans and your exposed accounts.
import type { Oyuncu } from '../motor/durum';
import { KARTLAR } from '../veri/kartlar';
import { GUN_AD, HESAP_AD, taramaMetni } from './metinler';
import { Ikon, UstHap, useOda } from './ortak';

/** Accounts of `p` that tonight's scans would take, with what would protect them. */
export function acikHesaplar(p: Oyuncu, taramalar: string[]) {
  const sonuc: { hesap: string; tur: string; cozum: string }[] = [];
  for (const tid of taramalar) {
    const t = KARTLAR.tarama.find((x) => x.id === tid);
    if (!t) continue;
    const h = p.hesaplar.find((x) => x.tur === t.hesap);
    if (!h || h.dustu) continue;
    if (t.kosul === 'kilit' && !h.kilit) sonuc.push({ hesap: HESAP_AD[h.tur], tur: h.tur, cozum: 'Kilit tak: 1 Zaman.' });
    if (t.kosul === 'parola' && h.parola === 0) sonuc.push({ hesap: HESAP_AD[h.tur], tur: h.tur, cozum: 'Parola koy: 1 kelime kartı ya da 1 Zaman.' });
    if (t.kosul === 'vitrin' && p.vitrin.length > 0 && !h.kilit) sonuc.push({ hesap: HESAP_AD[h.tur], tur: h.tur, cozum: 'Kilit tak: 1 Zaman.' });
  }
  return sonuc;
}

function EndeksHalkasi({ deger }: { deger: number }) {
  const y = (deger / 12) * 100;
  return (
    <div style={{ width: 62, height: 62, borderRadius: '50%', display: 'grid', placeItems: 'center', background: `conic-gradient(var(--murekkep) ${y}%, rgba(0,0,0,.12) 0)` }}>
      <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#f6e3cd', display: 'grid', placeItems: 'center', lineHeight: 1 }}>
        <b style={{ fontSize: 20 }}>{deger}</b><span style={{ fontSize: 9 }}>endeks</span>
      </div>
    </div>
  );
}

export function Sabah() {
  const { durum, ben, gonder, mesgul, evSahibiMiyim } = useOda();
  if (!ben) return null;
  const gk = KARTLAR.gun.find((g) => g.id === durum.gunKarti);
  const acik = acikHesaplar(ben, durum.taramalar);
  const hazirSayisi = durum.oyuncular.filter((p) => p.hazir).length;
  return (
    <div class="ekran sabah">
      <UstHap />
      <div class="kilit-ust">
        {Ikon.kilit(20)}
        <div class="kilit-gun">{GUN_AD[durum.gun]} · Gün {durum.gun + 1}</div>
        <div class="kilit-saat">08:00</div>
      </div>
      <div class="widgetlar">
        <div class="widget"><EndeksHalkasi deger={durum.endeks} /></div>
        <div class="widget"><div><b>{durum.gorev}<span style={{ fontSize: 16 }}>/{durum.gorevHedefi}</span></b>görev</div></div>
        <div class="widget"><div>{Ikon.ay()}<br />{durum.taramalar.length} tarama<br />bu gece</div></div>
      </div>
      <div class="bosluk" />
      <div class="dikey">
        {gk && (
          <div class="bildirim">
            <div class="ikon">{Ikon.olta()}</div>
            <div class="esnek"><b>Gün kartı: {gk.ad}</b><span>{gk.metin}</span></div>
            <span class="zaman">şimdi</span>
          </div>
        )}
        <div class="bildirim">
          <div class="ikon">{Ikon.ay()}</div>
          <div class="esnek">
            <b>{durum.taramalar.length > 1 ? 'Bu gece iki tarama var' : 'Bu gece bir tarama var'}</b>
            <span>{durum.taramalar.map((t) => taramaMetni(t)).map((s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1)).join('. ')}.</span>
          </div>
          <span class="zaman">şimdi</span>
        </div>
        {acik.map((a, i) => (
          <div class="bildirim kirmizi-cerceve" key={i}>
            <div class="ikon kirmizi">{Ikon.kilitAcik()}</div>
            <div class="esnek"><b>{a.hesap} hesabın açıkta</b><span>Bu gece düşebilir. {a.cozum}</span></div>
          </div>
        ))}
        {ben.hesaplar.some((h) => h.dustu) && (
          <div class="bildirim kirmizi-cerceve">
            <div class="ikon kirmizi">{Ikon.carpi()}</div>
            <div class="esnek"><b>Düşmüş hesabın var</b><span>Her gece endeksi düşürür. Kurtar: 2 Zaman.</span></div>
          </div>
        )}
      </div>
      <button class="btn acik buyuk tam mt2" disabled={mesgul || ben.hazir} onClick={() => gonder({ tur: 'hazirim' }, true)}>
        {ben.hazir ? `Bekleniyor · ${hazirSayisi}/${durum.oyuncular.length} hazır` : 'Kilidi aç, gündüz başlasın'}
      </button>
      {evSahibiMiyim && <button class="baglanti" disabled={mesgul} onClick={() => gonder({ tur: 'evreIlerlet' }, true)}>Herkesi bekleme, gündüzü başlat</button>}
    </div>
  );
}

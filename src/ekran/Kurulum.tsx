// Setup: your character card (styled as a social media profile) and how to play.
import { useState } from 'preact/hooks';
import type { Oyuncu, Ozel } from '../motor/durum';
import { KARTLAR } from '../veri/kartlar';
import { HESAP_AD, NASIL_OYNANIR, PAROLA_AD, PAROLA_RENK, VITRIN_AD, VITRIN_SIRASI } from './metinler';
import { Avatar, Ikon, UstHap, useOda } from './ortak';
import { Portre, VitrinIkon } from './gorseller';

export function Profil({ p, ozel }: { p: Oyuncu; ozel: Ozel | null }) {
  const k = KARTLAR.karakter.find((x) => x.id === p.karakter)!;
  const kullanici = k.ad.toLocaleLowerCase('tr').replace(/\s+/g, '.').replace(/[^a-zçğıöşü.]/g, '');
  const acikVitrin = p.vitrin.length;
  return (
    <div class="kart dikey" style={{ gap: 12 }}>
      <div class="profil-ust">
        <div class="profil-foto" style={{ background: '#efe7f7', overflow: 'hidden' }}><Portre karakter={k.id} boyut={76} /></div>
        <div class="esnek">
          <b>{kullanici}</b>
          <div class="profil-sayilar mt">
            <div><b>{k.yas}</b>yaş</div>
            <div><b>3</b>hesap</div>
            <div><b>{acikVitrin}</b>Vitrin</div>
          </div>
        </div>
      </div>
      <div>
        <b>{k.ad}</b> <span class="soluk">· {k.meslek}, {k.semt}</span>
        <div class="soluk kucuk">{k.iliski}</div>
      </div>
      <div class="sabit"><span class="etiket" style={{ color: '#8a6d1d' }}>📌 Yetenek</span><br />{k.yetenek} <span class="soluk kucuk">(playtest'te ayarlanacak)</span></div>
      <div>
        <div class="etiket soluk">Vitrin</div>
        <div class="vitrin">
          {VITRIN_SIRASI.map((v) => {
            const deger = k.vitrin[v];
            const acik = p.vitrin.includes(v);
            return (
              <div key={v}>
                <div class={`daire${acik ? ' acik' : ''}${deger ? '' : ' yok'}`}>
                  <VitrinIkon tur={v} boyut={22} />
                  {deger && !acik && <span class="kilit-rozet">{Ikon.kilit(11)}</span>}
                </div>
                {VITRIN_AD[v]}
                {acik && <b class="vitrin-deger">{deger}</b>}
              </div>
            );
          })}
        </div>
      </div>
      <div class="hesaplar">
        {p.hesaplar.map((h) => (
          <div class={`hesap${h.dustu ? ' dustu' : ''}`} key={h.tur}>
            <b>{HESAP_AD[h.tur]}</b>
            <div class="guc">{[0, 1, 2, 3].map((i) => <i key={i} style={{ background: i <= h.parola ? PAROLA_RENK[h.parola] : undefined }} />)}</div>
            <span class="kucuk">{PAROLA_AD[h.parola]}</span>
            {ozel && <span class="parola">{ozel.parolaKelimeleri[h.tur].join('-')}</span>}
            <span class="kucuk" style={{ color: h.dustu ? 'var(--kirmizi)' : h.kilit ? 'var(--yesil)' : '#8a6d1d' }}>
              {h.dustu ? 'Düştü' : h.kilit ? 'Kilitli' : 'Kilitsiz'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Kurulum() {
  const { durum, ben, ozel, gonder, mesgul, evSahibiMiyim, uyeler } = useOda();
  const [kurallar, setKurallar] = useState(true);
  if (!ben) return null;
  const hazirSayisi = durum.oyuncular.filter((p) => p.hazir).length;
  return (
    <div class="ekran kagit">
      <UstHap />
      <h1 class="baslik-oyun h1">Senin kartın</h1>
      <p class="soluk" style={{ marginTop: 0 }}>Parola kelimelerini ve kelime kartlarını yalnız sen görürsün. Hesapların herkese açık.</p>
      <Profil p={ben} ozel={ozel} />
      <div class="mt">
        <div class="etiket soluk">Kelime kartların</div>
        <div class="kelimeler mt">{ozel.kelimeler.map((w, i) => <span class="kelime" key={i}>{w}</span>)}</div>
      </div>

      <div class="kart mt2">
        <button class="satir arasi" style={{ width: '100%' }} onClick={() => setKurallar(!kurallar)}>
          <b>Nasıl oynanır?</b><span>{kurallar ? '−' : '+'}</span>
        </button>
        {kurallar && <ol style={{ paddingLeft: 20, margin: '10px 0 0', lineHeight: 1.45 }}>{NASIL_OYNANIR.map((s, i) => <li key={i} style={{ marginBottom: 6 }}>{s}</li>)}</ol>}
      </div>

      <h2 class="h2">Masa</h2>
      <div class="dikey">
        {durum.oyuncular.map((p) => (
          <div class="oyuncu-satiri" key={p.id}>
            <Avatar ad={p.ad} koltuk={p.koltuk} karakter={p.karakter} bagli={uyeler[p.id]?.bagli !== false} />
            <div class="esnek"><b>{p.ad}</b><div class="soluk kucuk">{KARTLAR.karakter.find((k) => k.id === p.karakter)?.ad}</div></div>
            {p.hazir && <span style={{ color: 'var(--murekkep)' }}>{Ikon.tik()}</span>}
          </div>
        ))}
      </div>
      <div class="bosluk" />
      <button class={`btn buyuk tam mt2 ${ben.hazir ? 'hafif' : 'koyu'}`} disabled={mesgul}
        onClick={() => gonder({ tur: 'hazirim', veri: { deger: !ben.hazir } }, true)}>
        {ben.hazir ? `Hazırsın · ${hazirSayisi}/${durum.oyuncular.length}` : 'Hazırım'}
      </button>
      {evSahibiMiyim && <button class="baglanti" disabled={mesgul} onClick={() => gonder({ tur: 'evreIlerlet' }, true)}>Herkesi bekleme, sabaha geç</button>}
    </div>
  );
}

// Day: tasks, account actions, Time. Everyone plays at once.
import { useState } from 'preact/hooks';
import type { HesapTuru, Oyuncu } from '../motor/durum';
import type { EylemGovdesi } from '../motor/eylem';
import { KARTLAR } from '../veri/kartlar';
import { HESAP_AD, HESAP_KISA, PAROLA_AD, VITRIN_AD, taramaMetni } from './metinler';
import { HESAP_IKON, Ikon, Sayfa, UstHap, useOda } from './ortak';
import { acikHesaplar } from './Sabah';

type Acik = null | 'kilit' | 'parola' | 'yardim' | { hesap: HesapTuru };

export function Gunduz() {
  const { durum, ben, ozel, gonder, mesgul, uid, evSahibiMiyim } = useOda();
  const [acik, setAcik] = useState<Acik>(null);
  const [parolaHesap, setParolaHesap] = useState<HesapTuru | null>(null);
  if (!ben) return null;
  const etki = KARTLAR.gun.find((g) => g.id === durum.gunKarti)?.etki ?? {};
  const k = KARTLAR.karakter.find((x) => x.id === ben.karakter)!;
  const zamanKutusu = Math.max(3, ben.zaman);
  const ilerleme = Math.min(100, (durum.gorev / Math.max(1, durum.gorevHedefi)) * 100);
  const tehlike = acikHesaplar(ben, durum.taramalar);
  const hazirSayisi = durum.oyuncular.filter((p) => p.hazir).length;
  const kapat = () => { setAcik(null); setParolaHesap(null); };
  const yap = async (g: EylemGovdesi) => { const m = await gonder(g, true); if (m?.kabul) kapat(); };

  const bedavalar = [
    ben.bedava.parola > 0 && `${ben.bedava.parola} bedava parola`,
    ben.bedava.yardim > 0 && `${ben.bedava.yardim} bedava yardım`,
  ].filter(Boolean);

  return (
    <div class="ekran gunduz">
      <UstHap />
      <div class="satir arasi" style={{ alignItems: 'flex-end' }}>
        <div>
          <div class="soluk" style={{ fontWeight: 600 }}>Gün {durum.gun + 1} · Gündüz</div>
          <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: -0.6 }}>Görevler</h1>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div class="jetonlar" aria-label={`${ben.zaman} Zaman`}>
            {Array.from({ length: zamanKutusu }, (_, i) => <span key={i} class={`jeton${i < ben.zaman ? '' : ' bos'}`}>{i < ben.zaman ? '⧗' : ''}</span>)}
          </div>
          <div class="soluk kucuk mt">{ben.zaman} Zaman kaldı</div>
        </div>
      </div>
      <div class="satir mt" style={{ gap: 12 }}>
        <div class="ilerleme esnek"><div style={{ width: `${ilerleme}%` }} /></div>
        <b class="kucuk">{durum.gorev} / {durum.gorevHedefi} görev</b>
      </div>

      <div class="tarama-seridi mt">
        {Ikon.ay(20)}
        <div class="esnek">
          <b>Bu gece:</b> {durum.taramalar.map(taramaMetni).join(' · ')}
          {tehlike.length > 0 && <div style={{ color: '#ffb3bc' }}>Açıkta: {tehlike.map((t) => t.hesap).join(', ')}</div>}
        </div>
      </div>
      {(bedavalar.length > 0 || etki.kestirme_yok || etki.kestirme_pul) && (
        <div class="soluk kucuk mt">
          {bedavalar.length > 0 && <>Bugün: {bedavalar.join(', ')}. </>}
          {etki.kestirme_yok && <>Bugün kestirme yok. </>}
          {etki.kestirme_pul && <>Bugün kestirme torbaya {etki.kestirme_pul} pul atar.</>}
        </div>
      )}

      <div class="dikey mt">
        {ozel.eldekiGorevler.map((kid, i) => {
          const g = KARTLAR.gorev.find((x) => x.id === kid);
          if (!g) return null;
          const vitrinDeger = g.paylasim ? k.vitrin[g.paylasim] : null;
          return (
            <div class="gorev" key={kid}>
              <div class="satir" style={{ alignItems: 'flex-start' }}>
                <div class="bayrak">{Ikon.bayrak()}</div>
                <div class="esnek">
                  <div class="satir arasi"><span class="etiket">Görev · {HESAP_KISA[g.hesap]}</span><span class="soluk kucuk">{i === 0 ? 'yeni' : 'sırada'}</span></div>
                  <h4>{g.ad}</h4>
                  {g.paylasim && (
                    <span class="vitrin-etiket">
                      {vitrinDeger ? `Vitrin'e açılır: ${VITRIN_AD[g.paylasim]}` : `Paylaşım ister (${VITRIN_AD[g.paylasim]} bilgin yok)`}
                    </span>
                  )}
                </div>
              </div>
              <div class="butonlar">
                <button class="btn cizgi kirmizi-c" disabled={mesgul || ben.zaman < 1 || !!etki.kestirme_yok}
                  onClick={() => gonder({ tur: 'gorevYap', veri: { kart: kid, yol: 'kestirme' } }, true)}>Kestirme · 1 Zaman</button>
                <button class="btn yesil" disabled={mesgul || ben.zaman < 2}
                  onClick={() => gonder({ tur: 'gorevYap', veri: { kart: kid, yol: 'guvenli' } }, true)}>Güvenli · 2 Zaman</button>
              </div>
              <div class="aciklama">
                {i === 0 ? `Kestirme: ${g.kestirme} Torbaya pul girer, bir hesabının kilidi açılır, parolası zayıflar.` : `Güvenli: ${g.guvenli}`}
              </div>
              {g.paylasim && (
                <button class="baglanti kucuk" style={{ paddingLeft: 0 }} disabled={mesgul}
                  onClick={() => gonder({ tur: 'gorevDegistir', veri: { kart: kid } }, true)}>Paylaşmak istemiyorum, destenin altına koy</button>
              )}
            </div>
          );
        })}
        {ozel.eldekiGorevler.length === 0 && <div class="gorev soluk">Görev destesi bitti.</div>}
      </div>

      <div class="bosluk" />
      <div class="eylemler">
        <button disabled={mesgul} onClick={() => setAcik('kilit')}>{Ikon.kilit()}Kilit tak</button>
        <button disabled={mesgul} onClick={() => setAcik('parola')}>{Ikon.anahtar()}Parola koy</button>
        <button disabled={mesgul || ben.zaman < 1} onClick={() => gonder({ tur: 'kelimeCek' }, true)}>{Ikon.kartlar()}Kelime çek</button>
        <button disabled={mesgul} onClick={() => setAcik('yardim')}>{Ikon.kalp()}Yardım et</button>
      </div>
      <div class="dock">
        {ben.hesaplar.map((h) => (
          <button key={h.tur} class={`uyg ${h.tur}${h.dustu ? ' dustu' : ''}`} aria-label={`${HESAP_AD[h.tur]}: ${h.dustu ? 'düştü' : h.kilit ? 'kilitli' : 'kilitsiz'}`}
            onClick={() => setAcik({ hesap: h.tur })}>
            {HESAP_IKON[h.tur](26)}
            <span class={`rozet${!h.kilit || h.dustu ? ' acik' : ''}`}>{h.dustu ? Ikon.carpi(12) : h.kilit ? Ikon.kilit(12) : Ikon.kilitAcik(12)}</span>
          </button>
        ))}
        <button class={`btn esnek ${ben.hazir ? 'hafif' : 'koyu'}`} style={{ minHeight: 50, borderRadius: 25 }} disabled={mesgul}
          onClick={() => gonder({ tur: 'hazirim', veri: { deger: !ben.hazir } }, true)}>
          {ben.hazir ? `Hazırsın ${hazirSayisi}/${durum.oyuncular.length}` : 'Hazırım'}
        </button>
      </div>
      {evSahibiMiyim && <button class="baglanti kucuk" disabled={mesgul} onClick={() => gonder({ tur: 'evreIlerlet' }, true)}>Herkesi bekleme, akşama geç</button>}

      {/* ---- sheets ---- */}
      <Sayfa acik={acik === 'kilit'} kapat={kapat} baslik="Kilit tak · 1 Zaman">
        <p class="soluk kucuk" style={{ marginTop: 0 }}>İki adımlı doğrulama kilitsiz hesapları hedefleyen taramalardan korur.</p>
        <div class="liste">
          {ben.hesaplar.map((h) => (
            <button key={h.tur} disabled={mesgul || h.dustu || h.kilit || ben.zaman < 1} onClick={() => yap({ tur: 'kilitTak', veri: { hesap: h.tur } })}>
              {HESAP_IKON[h.tur]()} {HESAP_AD[h.tur]}<span class="sag">{h.dustu ? 'düştü' : h.kilit ? 'kilitli' : 'kilitsiz'}</span>
            </button>
          ))}
        </div>
      </Sayfa>

      <Sayfa acik={acik === 'parola'} kapat={kapat} baslik={parolaHesap ? `Parola koy · ${HESAP_AD[parolaHesap]}` : 'Parola koy'}>
        {!parolaHesap ? (
          <div class="liste">
            {ben.hesaplar.map((h) => (
              <button key={h.tur} disabled={h.dustu || h.parola >= 3} onClick={() => setParolaHesap(h.tur)}>
                {HESAP_IKON[h.tur]()} {HESAP_AD[h.tur]}<span class="sag">{h.dustu ? 'düştü' : PAROLA_AD[h.parola]}</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <p class="soluk kucuk" style={{ marginTop: 0 }}>Parolaya bir kelime eklenir, parola bir kademe güçlenir. Şimdiki: <span class="parola">{ozel.parolaKelimeleri[parolaHesap].join('-')}</span></p>
            <div class="liste">
              {ozel.kelimeler.map((w, i) => (
                <button key={`${w}-${i}`} disabled={mesgul} onClick={() => yap({ tur: 'parolaKoy', veri: { hesap: parolaHesap, kelimeyle: true, kelime: w } })}>
                  <span class="kelime">{w}</span><span class="sag">kelime kartıyla</span>
                </button>
              ))}
              <button disabled={mesgul || (ben.bedava.parola < 1 && ben.zaman < 1)} onClick={() => yap({ tur: 'parolaKoy', veri: { hesap: parolaHesap, kelimeyle: false } })}>
                Rastgele kelime<span class="sag">{ben.bedava.parola > 0 ? 'bedava' : '1 Zaman'}</span>
              </button>
            </div>
          </>
        )}
      </Sayfa>

      <Sayfa acik={acik === 'yardim'} kapat={kapat} baslik={`Yardım et · ${ben.bedava.yardim > 0 ? 'bedava' : '1 Zaman'}`}>
        <p class="soluk kucuk" style={{ marginTop: 0 }}>
          Başka bir oyuncunun hesabına kilit ya da parola. {durum.yardimBonusuAlindi ? 'Bugünkü yardım bonusu alındı.' : 'Grubun bugünkü ilk yardımı endeksi 1 artırır.'}
        </p>
        <div class="dikey">
          {durum.oyuncular.filter((p) => p.id !== uid).map((p) => <YardimSatiri key={p.id} p={p} yap={yap} ucretsiz={ben.bedava.yardim > 0} zaman={ben.zaman} />)}
        </div>
      </Sayfa>

      {acik && typeof acik === 'object' && (() => {
        const h = ben.hesaplar.find((x) => x.tur === acik.hesap)!;
        return (
          <Sayfa acik kapat={kapat} baslik={HESAP_AD[h.tur]}>
            <div class="liste">
              <div>Parola<span class="sag">{PAROLA_AD[h.parola]} · <span class="parola">{ozel.parolaKelimeleri[h.tur].join('-')}</span></span></div>
              <div>İki adımlı doğrulama<span class="sag">{h.kilit ? 'kilitli' : 'kilitsiz'}</span></div>
              <div>Durum<span class="sag" style={{ color: h.dustu ? 'var(--kirmizi)' : undefined }}>{h.dustu ? 'ele geçirildi' : 'güvende'}</span></div>
            </div>
            {h.dustu && (
              <>
                <p class="soluk kucuk">Düşmüş her hesap her gece endeksi 1 düşürür ve adınla sahte mesaj gönderilebilir. Kurtarılan hesap kilitli döner.</p>
                <button class="btn kirmizi tam" disabled={mesgul || ben.zaman < 2} onClick={() => yap({ tur: 'kurtar', veri: { hesap: h.tur } })}>Kurtar · 2 Zaman</button>
              </>
            )}
          </Sayfa>
        );
      })()}
    </div>
  );
}

function YardimSatiri({ p, yap, ucretsiz, zaman }: { p: Oyuncu; yap: (g: EylemGovdesi) => void; ucretsiz: boolean; zaman: number }) {
  const { durum, mesgul } = useOda();
  const tehlike = acikHesaplar(p, durum.taramalar).map((t) => t.tur);
  const olur = ucretsiz || zaman >= 1;
  return (
    <div class="kart" style={{ padding: 12 }}>
      <b>{p.ad}</b>
      <div class="dikey mt" style={{ gap: 6 }}>
        {p.hesaplar.map((h) => (
          <div class="satir" key={h.tur} style={{ fontSize: 14 }}>
            <span class="esnek" style={{ color: tehlike.includes(h.tur) ? 'var(--kirmizi)' : undefined }}>
              {HESAP_AD[h.tur]} · {h.dustu ? 'düştü' : `${h.kilit ? 'kilitli' : 'kilitsiz'}, ${PAROLA_AD[h.parola].toLocaleLowerCase('tr')}`}
              {tehlike.includes(h.tur) && ' · bu gece açıkta'}
            </span>
            <button class="btn hafif" style={{ minHeight: 36, padding: '0 10px', fontSize: 13 }} disabled={mesgul || !olur || h.dustu || h.kilit}
              onClick={() => yap({ tur: 'yardimEt', veri: { oyuncu: p.id, hesap: h.tur, tur: 'kilit' } })}>Kilit</button>
            <button class="btn hafif" style={{ minHeight: 36, padding: '0 10px', fontSize: 13 }} disabled={mesgul || !olur || h.dustu || h.parola >= 3}
              onClick={() => yap({ tur: 'yardimEt', veri: { oyuncu: p.id, hesap: h.tur, tur: 'parola' } })}>Parola</button>
          </div>
        ))}
      </div>
    </div>
  );
}

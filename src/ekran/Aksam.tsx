// Evening: the message loop. Target, other players and the asked player see different screens.
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { AktifMesaj, MesajMetni, Oyuncu } from '../motor/durum';
import { KARTLAR } from '../veri/kartlar';
import { KANAL_AD, sonucSatirlari } from './metinler';
import { Avatar, Ikon, UstHap, oyuncuAdi, sureYaz, useKalan, useOda } from './ortak';

const KARAR_AD = { uy: 'Uy', dogrula: 'Doğrula', engelle: 'Engelle' } as const;

function SohbetUst({ m }: { m: MesajMetni | null }) {
  return (
    <div class="sohbet-ust">
      <div class="yuz">{m ? m.gonderenAd.replace(/[^\p{L}]/gu, '').charAt(0).toLocaleUpperCase('tr') || '?' : '?'}</div>
      <div class="ad">{m ? m.gonderenAd : 'Gizli mesaj'}</div>
      <div class="alt">{m ? m.gonderenAlt : 'Yalnız hedef görüyor'}</div>
    </div>
  );
}

function Baloncuklar({ m, iz }: { m: MesajMetni; iz?: { gorunen: string; gercek: string } | null }) {
  return (
    <>
      {m.kodBildirimi && (
        <div class="kod-bildirimi" role="note">
          <div class="ikon">{Ikon.kilit(16)}</div>
          <div><b>{m.kodBildirimi.kimden}</b> · şimdi<br />{m.kodBildirimi.metin}</div>
        </div>
      )}
      <div class="zaman-damgasi">{KANAL_AD[m.kanal] ?? m.kanal}<br />Bugün 19:{String(10 + (m.bahane.length % 49)).padStart(2, '0')}</div>
      <div class="balon">{m.bahane}</div>
      <div class="balon">
        {m.istek}
        {iz && <span class="iz">Doğrula: bağlantının gerçek adresi <b>{iz.gercek}</b></span>}
      </div>
    </>
  );
}

function AksamSirasi() {
  const { durum } = useOda();
  const am = durum.aktifMesaj;
  return (
    <div class="kucuk soluk ortala" style={{ padding: '8px 16px' }}>
      Bu akşam: {durum.aksamSirasi.map((id, i) => (
        <span key={i} style={{ fontWeight: am?.no === i ? 700 : 400, textDecoration: am?.no === i ? 'underline' : undefined }}>
          {i > 0 && ' · '}{oyuncuAdi(durum, id)}
        </span>
      ))}
      {' '}· bildir jetonu {durum.bildirJetonu}
    </div>
  );
}

export function Aksam() {
  const { durum, uid, ozel } = useOda();
  const am = durum.aktifMesaj;
  if (!am) return null;
  const hedefBenim = am.hedef === uid;
  const sorulanBenim = am.soru?.kime === uid && am.soru.ulasildi && am.soru.cevap === null && !hedefBenim;
  if (sorulanBenim && ozel.soruIpucu) return <ArayanEkran am={am} />;
  if (am.adim === 'mercek') return <Mercek am={am} />;
  return hedefBenim ? <HedefEkrani am={am} /> : <IzleyiciEkrani am={am} />;
}

// ---------------------------------------------------------------- target
function HedefEkrani({ am }: { am: AktifMesaj }) {
  const { ozel, gonder, mesgul, durum } = useOda();
  const [kararAcik, setKararAcik] = useState(false);
  const kalan = useKalan();
  const m = ozel.mesaj;
  useEffect(() => { if (am.adim === 'karar') setKararAcik(true); }, [am.adim]);
  const sag = am.adim === 'tahmin' ? 'Senin sıran' : undefined;

  return (
    <div class="ekran sohbet">
      <UstHap sag={sag} />
      <SohbetUst m={m} />
      <div class="sohbet-govde">
        {m && <Baloncuklar m={m} />}
        <div class="bosluk" />
        {am.adim === 'tahmin' && <div class="ipucu">Önce kendin oku ve ilk tahminini ver.<br />Sonra mesaj herkesin ekranına gelir.</div>}
        {am.adim !== 'tahmin' && am.hedefli && <div class="ipucu" style={{ color: 'var(--murekkep)', fontWeight: 600 }}>Bu mesaj sana özel bilgini kullanıyor. Konuşmak yasak: tek başına karar ver.</div>}
      </div>
      {am.adim === 'tahmin' ? (
        <div class="tahmin-alani">
          <div class="baslik">İlk tahminin? <span>(yalnız sen görüyorsun)</span></div>
          <div class="tahmin-tuslari">
            <button class="olta" disabled={mesgul} onClick={() => gonder({ tur: 'ilkTahmin', veri: { deger: 'olta' } }, true)}>{Ikon.olta(22)}<span>Olta</span></button>
            <button class="gercek" disabled={mesgul} onClick={() => gonder({ tur: 'ilkTahmin', veri: { deger: 'gercek' } }, true)}>{Ikon.tik(22)}<span>Gerçek</span></button>
          </div>
        </div>
      ) : (
        <div class="sohbet-alt">
          <div class="satir arasi">
            <span>{am.adim === 'tartisma' ? (am.hedefli ? 'Sessiz düşün' : 'Masa tartışıyor') : 'Karar zamanı'}</span>
            <b style={{ fontVariantNumeric: 'tabular-nums' }}>{kalan !== null ? sureYaz(kalan) : ''}</b>
          </div>
          <SoruDurumu am={am} />
          {am.adim === 'tartisma' && am.sorulabilir && !am.soru && !am.hedefli && (
            <button class="btn hafif tam" disabled={mesgul} onClick={() => gonder({ tur: 'sor' }, true)}>
              Sor: {oyuncuAdi(durum, am.sorulabilir)}
            </button>
          )}
          <button class="btn koyu buyuk tam" disabled={mesgul} onClick={() => setKararAcik(true)}>Karar ver</button>
        </div>
      )}
      {kararAcik && am.adim !== 'tahmin' && <KararPenceresi am={am} kapat={am.adim === 'karar' ? null : () => setKararAcik(false)} />}
    </div>
  );
}

function SoruDurumu({ am }: { am: AktifMesaj }) {
  const { durum } = useOda();
  if (!am.soru) return null;
  const ad = oyuncuAdi(durum, am.soru.kime);
  let metin: string;
  if (!am.soru.ulasildi) metin = `Ulaşılamadı: ${ad} · “Toplantıdayım, sonra dönerim.” Kendi okumanla karar ver.`;
  else if (!am.soru.cevap) metin = `Arandı: ${ad} · cevap bekleniyor…`;
  else metin = `${ad}: “${am.soru.cevap === 'yazdim' ? 'Ben yazdım.' : 'Ben yazmadım!'}”`;
  return <div class="kart" style={{ padding: '10px 12px', fontSize: 15 }}>{metin}</div>;
}

function KararPenceresi({ am, kapat }: { am: AktifMesaj; kapat: (() => void) | null }) {
  const { gonder, mesgul, durum, ben } = useOda();
  const kalan = useKalan();
  const toplam = am.adim === 'karar' ? 20 * durum.sureCarpani : am.tartismaSn * durum.sureCarpani;
  const yuzde = kalan !== null ? Math.max(0, Math.min(100, (kalan / toplam) * 100)) : 100;
  const k = KARTLAR.karakter.find((x) => x.id === ben?.karakter);
  const bedava = !!ben && ben.bedava.dogrula > 0 && !!k?.yetenek_kod.bedava_dogrula_kanal?.includes(am.kanal);
  const sec = (deger: 'uy' | 'dogrula' | 'engelle') => gonder({ tur: 'karar', veri: { deger } }, true);
  return (
    <div class="uyari-perde">
      <div class="uyari" role="alertdialog" aria-label="Karar">
        <div class="ust">
          <div class="sayac-halka" style={{ '--y': yuzde } as never}><span>{kalan ?? ''}</span></div>
          <b>Bu mesajla ne yapacaksın?</b>
          <small>Mercek, karardan sonra açılır.</small>
        </div>
        <button class="uy" disabled={mesgul} onClick={() => sec('uy')}><b>{Ikon.tik(18)} Uy</b><small>Gerçek sayıyorsun · olta ise endeks −1 ve bir hesabın düşer</small></button>
        <button class="dogrula" disabled={mesgul} onClick={() => sec('dogrula')}>
          <b>{Ikon.mercek(18)} Doğrula</b><small>{bedava ? 'Zarar yok · bugün bedava (yetenek)' : 'Zarar yok, yarın 1 Zaman eksik'}</small>
        </button>
        <button class="engelle" disabled={mesgul || durum.bildirJetonu < 1} onClick={() => sec('engelle')}>
          <b>{Ikon.bayrak(18)} Engelle ve bildir</b><small>Olta sayıyorsun · olta ise endeks +1, gerçekse −1 · {durum.bildirJetonu} jeton kaldı</small>
        </button>
        {kapat && <button class="vazgec" onClick={kapat}><b>Biraz daha tartış</b></button>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- everyone else
/**
 * Another player's phone, shown as a screen share (or, in the lens, a screenshot) so it
 * never looks like a message on your own phone (team feedback item 6).
 */
function PaylasimCercevesi({ hedef, tur, children }: { hedef: Oyuncu | undefined; tur: 'yayin' | 'goruntu'; children: ComponentChildren }) {
  return (
    <div class="paylasim">
      <div class="paylasim-ust">
        {hedef && <Avatar ad={hedef.ad} koltuk={hedef.koltuk} karakter={hedef.karakter} boyut={26} />}
        <span>{tur === 'yayin' ? <><i class="canli" />Ekran paylaşımı</> : 'Ekran görüntüsü'}</span>
        <b>{hedef?.ad}</b>
      </div>
      <div class="paylasim-telefon">{children}</div>
    </div>
  );
}

function IzleyiciEkrani({ am }: { am: AktifMesaj }) {
  const { durum, uid } = useOda();
  const kalan = useKalan();
  const hedef = durum.oyuncular.find((p) => p.id === am.hedef);
  const sorulanBen = am.soru?.kime === uid;

  if (am.adim === 'tahmin') {
    return (
      <div class="ekran sabah">
        <UstHap sag="Okuyor" />
        <div class="bosluk" />
        <div class="bildirim">
          <div class="ikon">{Ikon.zarf()}</div>
          <div class="esnek"><b>Mesaj geldi: {hedef?.ad}</b><span>Okuyor ve gizlice ilk tahminini veriyor. Mesaj birazdan herkesin ekranına gelecek.</span></div>
          <span class="zaman">şimdi</span>
        </div>
        <div class="bosluk" />
        <AksamSirasi />
      </div>
    );
  }
  return (
    <div class="ekran izleyici">
      <UstHap />
      {am.hedefli ? (
        <div class="sessiz">
          <div class="buyuk">Sessiz</div>
          <p>Hedefli mesaj: {hedef?.ad} için kişisel bilgiyle yazılmış. Konuşmak yasak.</p>
          <b style={{ fontSize: 40, fontVariantNumeric: 'tabular-nums' }}>{kalan !== null ? kalan : ''}</b>
          <p class="soluk kucuk">saniye</p>
        </div>
      ) : (
        <PaylasimCercevesi hedef={hedef} tur="yayin">
          <SohbetUst m={am.metin} />
          <div class="sohbet-govde">
            {am.metin && <Baloncuklar m={am.metin} />}
          </div>
        </PaylasimCercevesi>
      )}
      <div class="izleyici-alt">
        <div class="satir arasi">
          <span class="satir">{hedef && <Avatar ad={hedef.ad} koltuk={hedef.koltuk} karakter={hedef.karakter} boyut={30} />} {am.adim === 'karar' ? `Karar veriyor: ${hedef?.ad}` : am.hedefli ? `Düşünüyor: ${hedef?.ad}` : 'Tartışın: olta mı, gerçek mi?'}</span>
          <b style={{ fontVariantNumeric: 'tabular-nums' }}>{kalan !== null ? sureYaz(kalan) : ''}</b>
        </div>
        <SoruDurumu am={am} />
        {sorulanBen && am.soru?.cevap === null && am.soru.ulasildi && <p class="kucuk soluk">Seni arıyor…</p>}
        <AksamSirasi />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the asked player ("Sor")
function ArayanEkran({ am }: { am: AktifMesaj }) {
  const { durum, ozel, gonder, mesgul } = useOda();
  const hedef = oyuncuAdi(durum, am.hedef);
  const yazdim = !!ozel.soruIpucu?.benYazdim;
  return (
    <div class="ekran arama">
      <UstHap sag="Arama" />
      <div class="yuz">{hedef.charAt(0)}</div>
      <div style={{ fontSize: 28, fontWeight: 600 }}>{hedef}</div>
      <div class="soluk">arıyor…</div>
      <div class="gizli">
        <div class="etiket" style={{ color: 'var(--lila)' }}>Mercek · yalnız sen görüyorsun</div>
        <p style={{ fontSize: 17, margin: '8px 0 0' }}>Senin adınla gelen mesajı <b>{yazdim ? 'sen yazdın' : 'sen yazmadın'}</b>.</p>
        <p class="kucuk" style={{ opacity: .8 }}>Masaya doğruyu söyle.</p>
      </div>
      {am.metin && (
        <div style={{ textAlign: 'left', background: 'rgba(255,255,255,.08)', borderRadius: 14, padding: 12, fontSize: 14 }}>
          <b>{am.metin.gonderenAd}</b> · {am.metin.gonderenAlt}<br />{am.metin.bahane} {am.metin.istek}
        </div>
      )}
      <div class="bosluk" />
      <div class="tuslar">
        <button style={{ background: '#fff', color: 'var(--murekkep)' }} disabled={mesgul} onClick={() => gonder({ tur: 'cevapVer', veri: { benYazdim: true } }, true)}>Ben yazdım</button>
        <button style={{ background: 'transparent', border: '2px solid #fff' }} disabled={mesgul} onClick={() => gonder({ tur: 'cevapVer', veri: { benYazdim: false } }, true)}>Ben yazmadım</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- lens
const KARAR_TON = { uy: 'yesil', dogrula: 'gri', engelle: 'kirmizi' } as const;

function Mercek({ am }: { am: AktifMesaj }) {
  const { durum, uid, ozel, gonder, mesgul, evSahibiMiyim } = useOda();
  const [acik, setAcik] = useState(false);
  const hedefBen = am.hedef === uid;
  const m = am.metin ?? (hedefBen ? ozel.mesaj : null);
  const hedefOyuncu = durum.oyuncular.find((p) => p.id === am.hedef);
  const hedef = oyuncuAdi(durum, am.hedef);
  const satirlar = sonucSatirlari(am, hedefBen);
  const kural = am.altinKural !== null ? KARTLAR.altin_kurallar[am.altinKural] : null;

  const sohbet = (
    <>
      <SohbetUst m={m} />
      <div class="sohbet-govde">
        {m ? <Baloncuklar m={m} iz={acik ? am.gizliIz : null} /> : <div class="ipucu">Hedefli mesajdı: metni yalnız {hedef} gördü.</div>}
        {acik && <div class={`damga ${am.olta ? 'olta' : 'gercek'}`}>{am.olta ? 'OLTA' : 'GERÇEK'}</div>}
        {!acik && (
          <button class="mercek-katman" onClick={() => setAcik(true)} aria-label="Merceği aç: öğrenmek için tıkla">
            <span class="mercek-ikon">{Ikon.mercek(112)}</span>
            <b>Öğrenmek için tıkla</b>
          </button>
        )}
      </div>
    </>
  );

  return (
    <div class={`ekran ${hedefBen ? 'sohbet' : 'izleyici'}`}>
      <UstHap sag={am.karar ? KARAR_AD[am.karar] : ''} ton={am.karar ? KARAR_TON[am.karar] : ''} />
      {hedefBen ? sohbet : <PaylasimCercevesi hedef={hedefOyuncu} tur="goruntu">{sohbet}</PaylasimCercevesi>}
      <div class="mercek-panel">
        {!acik ? (
          <button class="baglanti" onClick={() => setAcik(true)}>Öğrenmek için tıkla</button>
        ) : (
          <>
            {kural && (
              <div class="kural-kart">
                <div class="yildiz">{Ikon.yildiz()}</div>
                <div><div class="etiket">Altın kural</div>{kural}</div>
              </div>
            )}
            <div class="sonuclar">
              {satirlar.map((s, i) => <div key={i}><span>{s.sol}</span><span class={s.ton}>{s.sag}</span></div>)}
            </div>
          </>
        )}
        {(hedefBen || evSahibiMiyim) ? (
          <button class="btn koyu tam" disabled={mesgul} onClick={() => gonder({ tur: 'devam' }, true)}>
            {am.no + 1 < durum.aksamSirasi.length ? 'Sonraki mesaj' : 'Geceye geç'}
          </button>
        ) : (
          <p class="soluk kucuk ortala" style={{ margin: 0 }}>Sıradaki mesaj birazdan.</p>
        )}
      </div>
    </div>
  );
}

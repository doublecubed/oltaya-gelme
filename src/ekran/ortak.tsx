// Shared UI pieces: room context, hooks, icons, top pill, sheet, toast.
import { createContext, type ComponentChildren } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';
import type { Durum, Oyuncu, Ozel } from '../motor/durum';
import type { EylemGovdesi } from '../motor/eylem';
import type { Makbuz, OdaMeta } from '../hakem/depo';
import type { Uye } from '../ag/kanal';
import { sunucuSimdi } from '../ag/kanal';
import { EVRE_AD } from './metinler';
import { Portre } from './gorseller';

export type OdaBaglami = {
  kod: string;
  uid: string;
  meta: OdaMeta;
  durum: Durum;
  ozel: Ozel;
  uyeler: Record<string, Uye>;
  ben: Oyuncu | null;
  evSahibiMiyim: boolean;
  /** Send an action; with `baglamli` it carries the current day/phase/message. */
  gonder: (g: EylemGovdesi, baglamli?: boolean) => Promise<Makbuz | null>;
  mesgul: boolean;
};

export const OdaCtx = createContext<OdaBaglami | null>(null);
export function useOda(): OdaBaglami {
  const c = useContext(OdaCtx);
  if (!c) throw new Error('OdaCtx yok');
  return c;
}

/** Re-render every `ms`; returns the server-clock estimate. */
export function useSimdi(ms = 250): number {
  const [t, setT] = useState(sunucuSimdi());
  useEffect(() => {
    const i = setInterval(() => setT(sunucuSimdi()), ms);
    return () => clearInterval(i);
  }, [ms]);
  return t;
}

/** Seconds left on the current countdown (null if none). */
export function useKalan(): number | null {
  const { durum } = useOda();
  const simdi = useSimdi();
  if (!durum.sayac) return null;
  return Math.max(0, Math.ceil((durum.sayac.bitis - simdi) / 1000));
}

export const sureYaz = (sn: number) => `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`;

export const oyuncuAdi = (d: Durum, id: string | null | undefined) => d.oyuncular.find((p) => p.id === id)?.ad ?? '?';

const AVATAR_RENK = ['#B9A9D0', '#BBD0DA', '#F0DC9E', '#C9D8B6', '#E9C3B5'];
/** A player's avatar: the character's portrait once chosen, otherwise the name's initial. */
export function Avatar({ ad, koltuk, bagli, boyut = 44, karakter }: { ad: string; koltuk: number; bagli?: boolean; boyut?: number; karakter?: string | null }) {
  const portre = <Portre karakter={karakter} boyut={boyut} />;
  return (
    <div class="avatar" style={{ background: AVATAR_RENK[koltuk % 5], width: boyut, height: boyut }}>
      {karakter ? portre : ad.charAt(0).toLocaleUpperCase('tr')}
      {bagli !== undefined && <i class={`nokta${bagli ? '' : ' yok'}`} />}
    </div>
  );
}

// ---------------------------------------------------------------- icons (24px grid, stroke)
const S = (p: { children: ComponentChildren; boyut?: number }) => (
  <svg width={p.boyut ?? 22} height={p.boyut ?? 22} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{p.children}</svg>
);
export const Ikon = {
  olta: (b?: number) => <S boyut={b}><path d="M15 3v10a5 5 0 0 1-10 0v-2" /><path d="M5 11l-2 2" /></S>,
  kilit: (b?: number) => <S boyut={b}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></S>,
  kilitAcik: (b?: number) => <S boyut={b}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 7.5-2" /></S>,
  anahtar: (b?: number) => <S boyut={b}><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M17 6l2 2M15 8l2 2" /></S>,
  kartlar: (b?: number) => <S boyut={b}><rect x="4" y="7" width="12" height="14" rx="2" /><path d="M8 3h10a2 2 0 0 1 2 2v12" /></S>,
  kalp: (b?: number) => <S boyut={b}><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" /></S>,
  bayrak: (b?: number) => <S boyut={b}><path d="M6 21V4h10l-2 4 2 4H6" /></S>,
  ay: (b?: number) => <S boyut={b}><path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z" /></S>,
  zarf: (b?: number) => <S boyut={b}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></S>,
  banka: (b?: number) => <S boyut={b}><path d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18" /></S>,
  kamera: (b?: number) => <S boyut={b}><rect x="3" y="6" width="18" height="14" rx="4" /><circle cx="12" cy="13" r="3.5" /><circle cx="17.5" cy="9" r=".5" /></S>,
  yildiz: (b?: number) => <svg width={b ?? 20} height={b ?? 20} viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z" /></svg>,
  tik: (b?: number) => <S boyut={b}><path d="M5 12l5 5L20 7" /></S>,
  carpi: (b?: number) => <S boyut={b}><path d="M6 6l12 12M18 6L6 18" /></S>,
  mercek: (b?: number) => <S boyut={b}><circle cx="10" cy="10" r="6.5" /><path d="M15 15l6 6" /><path d="M7 8.5a3.5 3.5 0 0 1 3-2" /></S>,
  telefon: (b?: number) => <S boyut={b}><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></S>,
};
export const HESAP_IKON = { eposta: Ikon.zarf, banka: Ikon.banka, sosyal: Ikon.kamera };

// ---------------------------------------------------------------- top pill
export type HapTonu = '' | 'uyari' | 'yesil' | 'gri' | 'kirmizi';
export function UstHap({ sag, ton }: { sag?: string; ton?: HapTonu }) {
  const { durum } = useOda();
  const kalan = useKalan();
  let metin = sag;
  let renk: HapTonu = ton ?? '';
  if (metin === undefined) {
    if (kalan !== null && durum.evre !== 'lobi') { metin = sureYaz(kalan); if (kalan <= 10) renk = 'uyari'; }
    else metin = durum.evre === 'lobi' ? 'Lobi' : `Gün ${durum.gun + 1}`;
  }
  return (
    <div class="hap" role="status" aria-label={`Endeks ${durum.endeks}, ${EVRE_AD[durum.evre]}`}>
      <span class="sol"><span style={{ color: 'var(--lila)' }}>{Ikon.olta(16)}</span>Endeks {durum.endeks}</span>
      <span class={`sag ${renk}`}>{metin}</span>
    </div>
  );
}

// ---------------------------------------------------------------- sheet
export function Sayfa({ acik, kapat, baslik, children }: { acik: boolean; kapat: () => void; baslik?: string; children: ComponentChildren }) {
  if (!acik) return null;
  return (
    <div class="perde" onClick={kapat}>
      <div class="sayfa" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={baslik}>
        <div class="tutamak" />
        {baslik && <h3>{baslik}</h3>}
        {children}
        <button class="btn tam mt" onClick={kapat}>Kapat</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- toast
let tostAyarla: ((m: string | null) => void) | null = null;
export function tost(m: string) { tostAyarla?.(m); }
export function TostAlani() {
  const [m, setM] = useState<string | null>(null);
  useEffect(() => {
    tostAyarla = setM;
    return () => { tostAyarla = null; };
  }, []);
  useEffect(() => {
    if (!m) return;
    const t = setTimeout(() => setM(null), 2800);
    return () => clearTimeout(t);
  }, [m]);
  return m ? <div class="tost" role="alert">{m}</div> : null;
}

/** Banner when the host (the referee) has dropped off. */
export function HakemUyarisi() {
  const { meta, uyeler, uid, durum } = useOda();
  const h = meta.hakemUid ? uyeler[meta.hakemUid] : null;
  if (!h || h.bagli !== false || meta.hakemUid === uid || durum.evre === 'bitis') return null;
  return <div class="uyari-seridi">Ev sahibinin bağlantısı koptu. Oyun, ev sahibi dönünce kaldığı yerden sürecek.</div>;
}

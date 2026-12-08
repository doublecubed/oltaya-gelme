// Character portraits and Vitrin icons (team feedback item 1, D-014). Original flat
// illustrations drawn in code: no photos, no real people, no image files to load.
import type { JSX } from 'preact';
import type { VitrinTuru } from '../motor/durum';

const MUREKKEP = '#2B2A28';

/** Shared parts on a 64 × 64 canvas: shoulders, neck, head, simple face. */
function Govde({ ten, ust, arka }: { ten: string; ust: string; arka: string }) {
  return (
    <>
      <rect width="64" height="64" fill={arka} />
      <path d="M6 64C6 49 18 43 32 43s26 6 26 21z" fill={ust} />
      <rect x="27" y="33" width="10" height="11" rx="3" fill={ten} />
    </>
  );
}
function Yuz({ ten }: { ten: string }) {
  return (
    <>
      <ellipse cx="32" cy="26" rx="11" ry="12.5" fill={ten} />
      <circle cx="27.8" cy="26" r="1.3" fill={MUREKKEP} />
      <circle cx="36.2" cy="26" r="1.3" fill={MUREKKEP} />
      <path d="M28.5 32.2q3.5 2.6 7 0" stroke={MUREKKEP} stroke-width="1.4" fill="none" stroke-linecap="round" />
    </>
  );
}

const PORTRE: Record<string, () => JSX.Element> = {
  // Nermin Teyze: grey bun, round glasses, cardigan.
  nermin: () => (
    <>
      <Govde ten="#E8B796" ust="#8A6D9E" arka="#E9C3B5" />
      <circle cx="32" cy="10" r="6" fill="#C9C6C2" />
      <ellipse cx="32" cy="22" rx="12.5" ry="10" fill="#C9C6C2" />
      <Yuz ten="#E8B796" />
      <circle cx="27.8" cy="26" r="3.6" stroke={MUREKKEP} stroke-width="1.2" fill="none" />
      <circle cx="36.2" cy="26" r="3.6" stroke={MUREKKEP} stroke-width="1.2" fill="none" />
      <path d="M31.4 26h1.2" stroke={MUREKKEP} stroke-width="1.2" />
      <path d="M26 46l6 8 6-8" stroke="#fff" stroke-width="2" fill="none" />
    </>
  ),
  // Elif: long dark hair, dark blazer, white collar.
  elif: () => (
    <>
      <rect width="64" height="64" fill="#BBD0DA" />
      <path d="M18 28c0-12 6-18 14-18s14 6 14 18v20H18z" fill="#4A2F22" />
      <path d="M6 64C6 49 18 43 32 43s26 6 26 21z" fill={MUREKKEP} />
      <path d="M26 44l6 9 6-9z" fill="#fff" />
      <rect x="27" y="33" width="10" height="11" rx="3" fill="#E3A983" />
      <Yuz ten="#E3A983" />
      <path d="M21 24c2-9 8-12 11-12s10 3 11 12c-6-1-13-4-15-8-1 4-4 7-7 8z" fill="#4A2F22" />
    </>
  ),
  // Mert: courier cap and high-visibility jacket.
  mert: () => (
    <>
      <Govde ten="#C68B65" ust="#E0A526" arka="#F0DC9E" />
      <path d="M14 56h36" stroke="#fff" stroke-width="3" />
      <Yuz ten="#C68B65" />
      <path d="M20.5 22c0-8 5-12.5 11.5-12.5S43.5 14 43.5 22z" fill="#2F6FDF" />
      <path d="M40 21.5h9a2 2 0 0 1 0 3h-9z" fill="#1E4FA8" />
      <path d="M27 36.5q5 2.5 10 0" stroke="#3A2A20" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".55" />
    </>
  ),
  // Deniz: short hair, headphones, hoodie.
  deniz: () => (
    <>
      <Govde ten="#E8B796" ust="#B03A72" arka="#C9D8B6" />
      <path d="M26 44q6 6 12 0" stroke="#fff" stroke-width="1.6" fill="none" />
      <Yuz ten="#E8B796" />
      <path d="M20.5 24c-1-9 5-14 11.5-14 7 0 12.5 4 11.5 14-3-4-8-6-12-5-4 1-8 2-11 5z" fill="#3B2A20" />
      <path d="M19 27a13 13 0 0 1 26 0" stroke={MUREKKEP} stroke-width="2.4" fill="none" />
      <rect x="16.5" y="24" width="5" height="9" rx="2.5" fill={MUREKKEP} />
      <rect x="42.5" y="24" width="5" height="9" rx="2.5" fill={MUREKKEP} />
    </>
  ),
  // Hasan Usta: grey sides, moustache, shop apron.
  hasan: () => (
    <>
      <Govde ten="#D9A07C" ust="#F4EDE1" arka="#B9A9D0" />
      <path d="M20 64V50q12-4 24 0v14z" fill="#8A6D1D" />
      <path d="M24 50l-4-6M40 50l4-6" stroke="#8A6D1D" stroke-width="2" />
      <Yuz ten="#D9A07C" />
      <path d="M21 26c0-5 1-8 3-10M43 26c0-5-1-8-3-10" stroke="#8E8A86" stroke-width="3.5" stroke-linecap="round" fill="none" />
      <path d="M26.5 31.5q5.5-3.5 11 0q-2 2-5.5 1q-3.5 1-5.5-1z" fill="#3A2A20" />
    </>
  ),
};

/** A character's portrait, or null for an unknown id (callers fall back to the initial). */
export function Portre({ karakter, boyut = 44 }: { karakter: string | null | undefined; boyut?: number }) {
  const ciz = karakter ? PORTRE[karakter] : undefined;
  if (!ciz) return null;
  return (
    <span class="portre" style={{ width: boyut, height: boyut }}>
      <svg width={boyut} height={boyut} viewBox="0 0 64 64" aria-hidden="true">{ciz()}</svg>
    </span>
  );
}

// ---------------------------------------------------------------- Vitrin icons (24 grid, stroke)
const VITRIN_YOL: Record<VitrinTuru, JSX.Element> = {
  okul: <><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c3 2.5 9 2.5 12 0v-5" /><path d="M22 9v6" /></>,
  semt: <><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  is_yeri: <><rect x="3" y="8" width="18" height="12" rx="2" /><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></>,
  dogum_gunu: <><rect x="4" y="12" width="16" height="8" rx="2" /><path d="M4 16c2 1.5 4 1.5 5.3 0s4 -1.5 5.4 0 4 1.5 5.3 0M8 12V9M12 12V9M16 12V9" /><path d="M8 6.5v.5M12 6.5v.5M16 6.5v.5" /></>,
  evcil: <><ellipse cx="12" cy="16" rx="4.5" ry="3.8" /><circle cx="6" cy="10.5" r="1.8" /><circle cx="18" cy="10.5" r="1.8" /><circle cx="9.3" cy="6.5" r="1.8" /><circle cx="14.7" cy="6.5" r="1.8" /></>,
  takim: <><circle cx="12" cy="12" r="9" /><path d="M12 7.5l4.3 3.1-1.6 5h-5.4l-1.6-5z" /><path d="M12 3v4.5M21 10.6l-4.7 0M18 19.3l-3.3-3.7M6 19.3l3.3-3.7M3 10.6l4.7 0" /></>,
};

export function VitrinIkon({ tur, boyut = 18 }: { tur: VitrinTuru; boyut?: number }) {
  return (
    <svg width={boyut} height={boyut} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {VITRIN_YOL[tur]}
    </svg>
  );
}

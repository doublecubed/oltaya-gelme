// Fake personal data for message texts (team feedback item 2, D-014): IBANs, T.C. identity
// numbers and one-time codes look real but can never be valid. Every value comes from the
// game's seeded RNG, so a game still replays from its seed.

import { tamsayi, type Rng } from './rng';

const rakamlar = (r: Rng, n: number): string => Array.from({ length: n }, () => tamsayi(r, 10)).join('');

/** ISO 13616 check: an IBAN is valid when its rearranged numeric form is 1 mod 97. */
export function ibanGecerli(iban: string): boolean {
  const s = iban.replace(/\s/g, '').toUpperCase();
  const duzen = s.slice(4) + s.slice(0, 4);
  let kalan = 0;
  for (const ch of duzen) {
    const v = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) kalan = (kalan * 10 + Number(d)) % 97;
  }
  return kalan === 1;
}

/** A Turkish-format IBAN (TR + 24 digits) whose check digits are deliberately wrong. */
export function sahteIban(r: Rng): string {
  const bban = rakamlar(r, 5) + '0' + rakamlar(r, 16);
  let kk = tamsayi(r, 100);
  for (;;) {
    const aday = `TR${String(kk).padStart(2, '0')}${bban}`;
    if (!ibanGecerli(aday)) return aday.replace(/(.{4})/g, '$1 ').trim();
    kk = (kk + 1) % 100;
  }
}

/** T.C. identity number algorithm: digit 10 and digit 11 are checksums of the others. */
export function tcGecerli(tc: string): boolean {
  if (!/^[1-9]\d{10}$/.test(tc)) return false;
  const d = tc.split('').map(Number);
  const tek = d[0] + d[2] + d[4] + d[6] + d[8];
  const cift = d[1] + d[3] + d[5] + d[7];
  const on = (((tek * 7 - cift) % 10) + 10) % 10;
  const onbir = d.slice(0, 10).reduce((a, b) => a + b, 0) % 10;
  return d[9] === on && d[10] === onbir;
}

/** An 11-digit number in T.C. format whose last digit breaks the checksum. */
export function sahteTc(r: Rng): string {
  const ilk = String(1 + tamsayi(r, 9)) + rakamlar(r, 8);
  const d = ilk.split('').map(Number);
  const on = (((d[0] + d[2] + d[4] + d[6] + d[8]) * 7 - (d[1] + d[3] + d[5] + d[7])) % 10 + 10) % 10;
  const dogruOnbir = (d.reduce((a, b) => a + b, 0) + on) % 10;
  const onbir = (dogruOnbir + 1 + tamsayi(r, 9)) % 10;
  return `${ilk}${on}${onbir}`;
}

/** A 6-digit one-time code. A code has no validity rule, so any value is fake. */
export const sahteKod = (r: Rng): string => String(100000 + tamsayi(r, 900000));

const URETICI: Record<string, (r: Rng) => string> = { IBAN: sahteIban, TC: sahteTc, KOD: sahteKod };

/** Replace {IBAN}, {TC} and {KOD} with fresh fake values. Draws from the RNG only if one is present. */
export function sahteDoldur(r: Rng, metin: string): string {
  return metin.replace(/\{(IBAN|TC|KOD)\}/g, (_, ad: string) => URETICI[ad](r));
}

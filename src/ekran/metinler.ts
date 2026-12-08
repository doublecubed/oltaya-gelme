// UI strings (Turkish). Rule: never attach a suffix to a variable such as a player's
// name ("Sıra sende, Elif", not "Elif'in sırası") — GDD "Türkçe ekler".

import type { AktifMesaj, Evre, HesapTuru, VitrinTuru } from '../motor/durum';
import { KARTLAR } from '../veri/kartlar';

export const EVRE_AD: Record<Evre, string> = {
  lobi: 'Lobi', kurulum: 'Kurulum', sabah: 'Sabah', gunduz: 'Gündüz', aksam: 'Akşam', gece: 'Gece', bitis: 'Hafta Fişi',
};
export const GUN_AD = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

export const HESAP_AD: Record<HesapTuru, string> = { eposta: 'E-posta', banka: 'Banka', sosyal: 'Sosyal medya' };
export const HESAP_KISA: Record<HesapTuru, string> = { eposta: 'E-POSTA', banka: 'BANKA', sosyal: 'SOSYAL' };

export const VITRIN_AD: Record<VitrinTuru, string> = {
  okul: 'okul', semt: 'semt', is_yeri: 'iş yeri', dogum_gunu: 'doğum günü', evcil: 'evcil hayvan', takim: 'takım',
};
export const VITRIN_SIRASI: VitrinTuru[] = ['semt', 'okul', 'is_yeri', 'dogum_gunu', 'evcil', 'takim'];

export const PAROLA_AD = ['Zayıf', 'Orta', 'Güçlü', 'Çok güçlü'];
export const PAROLA_RENK = ['var(--p-zayif)', 'var(--p-orta)', 'var(--p-guclu)', 'var(--p-guclu)'];

export const KANAL_AD: Record<string, string> = {
  sms: 'Kısa Mesaj', whatsapp: 'WhatsApp', instagram: 'Instagram', eposta: 'E-posta', arama: 'Gelen arama',
  qr: 'QR kod', bildirim: 'Uygulama bildirimi',
};

export const ISTEK_TUR_AD: Record<string, string> = {
  kod: 'kod isteyen mesajlar', para: 'para isteyen mesajlar', link_taklit: 'taklit bağlantılı mesajlar',
  link: 'bağlantılı mesajlar', bilgi: 'kişisel bilgi isteyen mesajlar', uygulama: 'uygulamaya yönlendiren mesajlar',
  zararsiz: 'zararsız mesajlar',
};

export const RED_METNI: Record<string, string> = {
  odaDolu: 'Oda dolu.',
  yanlisEvre: 'Şu an bunu yapamazsın.',
  sirasiDegil: 'Sıra sende değil.',
  yetersizZaman: 'Yeterli Zaman yok.',
  gecersizHedef: 'Bu seçim olmaz.',
  jetonYok: 'Bu akşam bildir jetonu kalmadı.',
  eskiBaglam: 'Oyun ilerledi, ekran güncellendi.',
  sureDolmadi: 'Süre henüz dolmadı.',
  yetkiYok: 'Bunu yalnız ev sahibi yapabilir.',
  kuralDisi: 'Kurallara uygun değil.',
  bilinmeyenEylem: 'Bilinmeyen eylem.',
  oyuncuYok: 'Bu odada değilsin.',
  hata: 'Bir şeyler ters gitti.',
};

export function taramaMetni(id: string): string {
  const t = KARTLAR.tarama.find((x) => x.id === id);
  return t ? t.metin.replace(/^Gece taraması:\s*/, '') : id;
}
export const buyukHarf = (s: string) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

export type SonucSatiri = { sol: string; sag: string; ton: 'iyi' | 'kotu' | 'mavi' | '' };

/** Result rows for the lens panel, from the engine's result codes. */
export function sonucSatirlari(am: AktifMesaj, hedefBenMiyim: boolean): SonucSatiri[] {
  const s: SonucSatiri[] = [];
  const olta = !!am.olta;
  const sen = hedefBenMiyim;
  if (am.karar === 'uy') s.push(olta ? { sol: sen ? 'Uydun, mesaj oltaydı' : 'Uyuldu, mesaj oltaydı', sag: 'Endeks −1', ton: 'kotu' }
    : { sol: sen ? 'Uydun, mesaj gerçekti' : 'Uyuldu, mesaj gerçekti', sag: '+1 görev', ton: 'iyi' });
  if (am.karar === 'dogrula') {
    s.push(olta ? { sol: sen ? 'Doğruladın, zarar yok' : 'Doğrulandı, zarar yok', sag: '', ton: '' }
      : { sol: sen ? 'Doğruladın, mesaj gerçekti' : 'Doğrulandı, mesaj gerçekti', sag: '+1 görev', ton: 'iyi' });
  }
  if (am.karar === 'engelle') {
    const art = am.sonuc.find((x) => x.startsWith('endeks+'));
    s.push(olta ? { sol: 'Engellendi ve bildirildi', sag: `Endeks +${art?.slice(7) ?? 1}`, ton: 'iyi' }
      : { sol: 'Yanlış alarm', sag: 'Endeks −1', ton: 'kotu' });
  }
  for (const k of am.sonuc) {
    if (k.startsWith('hesapDustu:')) {
      const h = k.split(':')[1] as HesapTuru;
      s.push({ sol: `${HESAP_AD[h]} hesabı ele geçirildi`, sag: 'düştü', ton: 'kotu' });
    }
    if (k === 'yarinEksik') s.push({ sol: 'Doğrulamak zaman aldı', sag: 'Yarın −1 Zaman', ton: 'mavi' });
    if (k === 'bedavaDogrula') s.push({ sol: 'Nermin Teyze yeteneği', sag: 'Bedava Doğrula', ton: 'iyi' });
  }
  if (am.ilkTahminDogru === true) {
    const k = am.sonuc.find((x) => x.startsWith('kelime+'));
    s.push({ sol: 'İlk tahmin doğru', sag: `+${k?.slice(7) ?? 1} kelime kartı`, ton: 'iyi' });
  } else if (am.ilkTahminDogru === false) {
    s.push({ sol: 'İlk tahmin yanlış', sag: '', ton: '' });
  }
  return s;
}

export const NASIL_OYNANIR = [
  'Beş gün boyunca hep birlikte oynuyorsunuz: ya hep birlikte kazanırsınız ya hep birlikte kaybedersiniz.',
  'Gündüz Zaman harcayıp görev yaparsınız, hesaplarınızı kilitler ve parolalarınızı güçlendirirsiniz. Sabah duyurulan gece taramasına göre plan yapın.',
  'Akşam telefonlara mesaj gelir. Mesaj kime geldiyse önce kendisi okur ve gizlice ilk tahminini verir; sonra mesaj herkesin ekranına gelir ve masa tartışır.',
  'Mesajı alan karar verir: Uy, Doğrula ya da Engelle ve bildir. Mercek açılınca mesajın olta mı gerçek mi olduğu görünür.',
  'Beşinci gecenin sonunda görev hedefi tuttuysa ve Şehir Güven Endeksi 0\'ın üstündeyse kazanırsınız. Endeks 0\'a inerse oyun biter.',
];

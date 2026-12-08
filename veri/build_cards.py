"""Builds kartlar.json for Oltaya Gelme! v0.3 and checks it.

Run: python3 build_cards.py  -> writes kartlar.json and prints the checks.
Every card text is Turkish game content. Field names are ASCII so code can use them directly.
"""
import json, random, re, sys
from collections import Counter

SINIF_ZAYIF = {'kurum_k': 0, 'kurum_t': 1, 'bilinmeyen': 1, 'tanidik_k': 0, 'tanidik_y': 1}
SINIF_AD = {'kurum_k': 'Kurum, kayıtlı', 'kurum_t': 'Kurum taklidi', 'bilinmeyen': 'Bilinmeyen',
            'tanidik_k': 'Tanıdık, kayıtlı numara', 'tanidik_y': 'Tanıdık, yeni numara'}
VITRIN_TURLERI = ['okul', 'semt', 'is_yeri', 'dogum_gunu', 'evcil', 'takim']

# ------------------------------------------------------------------ Gönderen (24)
G = [
    # id, sinif, kanal, ad, alt, uygun
    ('G01', 'kurum_k', 'sms', 'e-Devlet', 'SMS başlığı: e-DEVLET · kayıtlı', 'kurum'),
    ('G02', 'kurum_k', 'sms', 'İBB Beyaz Masa', '153 · kayıtlı', 'kurum'),
    ('G03', 'kurum_k', 'sms', 'Bankan', 'SMS başlığı: BANKAN · kayıtlı', 'kurum'),
    ('G04', 'kurum_k', 'sms', 'MHRS', 'SMS başlığı: MHRS · kayıtlı', 'kurum'),
    ('G05', 'kurum_k', 'sms', 'Kargo firması', 'SMS başlığı: KARGO · kayıtlı', 'kurum'),
    ('G06', 'kurum_k', 'bildirim', 'e-Okul VBS', 'Uygulama bildirimi', 'kurum'),
    ('G07', 'kurum_t', 'sms', 'e-Devlet Destek', '+90 850 304 •• •• · kayıtlı değil', 'kurum'),
    ('G08', 'kurum_t', 'sms', 'IBB-Mezarlik', 'Bilinmeyen SMS başlığı', 'kurum'),
    ('G09', 'kurum_t', 'arama', 'Banka Güvenlik Birimi', '0212 9•• •• •• · kayıtlı değil', 'kurum'),
    ('G10', 'kurum_k', 'eposta', 'Kargo firması', 'bildirim@kargofirmasi.com.tr · daha önce yazıştığın adres', 'kurum'),
    ('G11', 'kurum_t', 'qr', 'İSPARK Ödeme', 'Otopark direğine yapıştırılmış QR etiketi', 'kurum'),
    ('G12', 'bilinmeyen', 'whatsapp', '+90 5•• ••• •• ••', 'Kayıtlı değil, profil fotoğrafı yok', 'hepsi'),
    ('G13', 'bilinmeyen', 'whatsapp', '+44 7••• ••••••', 'Yurt dışı numara', 'hepsi'),
    ('G14', 'tanidik_k', 'instagram', '{SAG}', 'Yıllardır takip ettiğin hesap', 'kisi'),
    ('G15', 'bilinmeyen', 'arama', '"Savcılıktan arıyorum"', 'Gizli numara', 'kurum'),
    ('G16', 'bilinmeyen', 'sms', 'Kurye', '+90 5•• ••• •• •• · kayıtlı değil', 'hepsi'),
    ('G17', 'tanidik_k', 'whatsapp', '{SAG}', 'Kayıtlı numara', 'kisi'),
    ('G18', 'tanidik_k', 'whatsapp', '{SAG}', 'Kayıtlı numara', 'kisi'),
    ('G19', 'tanidik_k', 'whatsapp', '{SAG}', 'Kayıtlı numara · aile grubundan', 'kisi'),
    ('G20', 'tanidik_k', 'sms', '{SAG}', 'Kayıtlı numara', 'kisi'),
    ('G21', 'tanidik_y', 'whatsapp', '{SAG}', '"Yeni numaram bu" · kayıtlı değil', 'kisi'),
    ('G22', 'tanidik_y', 'whatsapp', '{SAG}', 'Arkadaşının telefonundan yazıyor', 'kisi'),
    ('G23', 'tanidik_y', 'instagram', '{SAG}', 'Yeni açılmış hesap, aynı fotoğraf', 'kisi'),
    ('G24', 'tanidik_y', 'arama', '{SAG}', 'İş yerinin telefonundan arıyor', 'kisi'),
    # Added 2026-12-08 (D-014): a home for the social-media pretexts.
    ('G28', 'kurum_k', 'bildirim', 'Instagram', 'Uygulama bildirimi', 'kurum'),
    ('G29', 'kurum_t', 'instagram', 'Instagram Destek', 'Doğrulanmamış hesap · mesaj isteği', 'kurum'),
]

# ------------------------------------------------------------------ Bahane (30 + temalar)
# id, uygun, zayif_tur (None = zayıf işaret yok), hitap, metin (hedefli: {VITRIN} ile), genel metin (hitap varsa)
B = [
    ('B01', 'kurum', 'korku', None, 'Hesabınızda şüpheli bir giriş var. 30 dakika içinde işlem yapmazsanız hesabınız kapatılacak.', None),
    ('B02', 'kurum', 'acele', 'semt', '{VITRIN} adresinize gelen kargonuz adres eksikliği nedeniyle iade ediliyor. Bugün son gün.', 'Kargonuz adres eksikliği nedeniyle iade ediliyor. Bugün son gün.'),
    ('B03', 'kurum', 'korku', None, 'Mezarlık yer tahsis bedeliniz gecikmede, ödenmezse kayıt iptal edilecek.', None),
    ('B04', 'kurum', 'fazla_iyi', None, 'Kartınıza 2.750 TL iade tanımlandı. Bugün onaylamazsanız iptal olacak.', None),
    ('B05', 'kurum', 'korku', None, 'T.C. kimlik no {TC} adına açılan bir hesap dolandırıcılık soruşturmasında kullanılmış.', None),
    ('B06', 'kurum', 'korku', None, 'Trafik cezanız ödenmezse ehliyetiniz askıya alınacak.', None),
    ('B07', 'hepsi', 'fazla_iyi', None, 'Tebrikler! Çekilişte son model telefon kazandınız.', None),
    ('B08', 'kisi', 'acele', None, 'Telefonum suya düştü, çok acil bir şey lazım.', None),
    ('B09', 'kisi', 'korku', None, 'Kaza geçirdim, hastanedeyim. Kimseye söyleme, merak etmesinler.', None),
    ('B10', 'kurum', 'fazla_iyi', None, 'Mavi tık başvurunuz onaylandı, son bir adım kaldı.', None),
    ('B11', 'kurum', 'acele', 'okul', '{VITRIN} velilerinin dikkatine: servis ücreti bugün yatmazsa öğrenci servise alınmayacak.', 'Sayın velimiz: servis ücreti bugün yatmazsa öğrenci servise alınmayacak.'),
    ('B12', 'kurum', 'korku', 'semt', '{VITRIN} bölgesindeki abonelerimize: borcunuz nedeniyle suyunuz yarın kesilecek.', 'Sayın abonemiz: borcunuz nedeniyle suyunuz yarın kesilecek.'),
    ('B13', 'hepsi', 'fazla_iyi', 'takim', '{VITRIN} taraftarına özel: derbi bileti yarı fiyatına, yalnızca bir saat!', 'Taraftara özel: derbi bileti yarı fiyatına, yalnızca bir saat!'),
    ('B14', 'kurum', 'fazla_iyi', 'dogum_gunu', 'Doğum gününüz {VITRIN} için size 500 TL hediye çeki tanımlandı, bugün son gün.', 'Size özel 500 TL hediye çeki tanımlandı, bugün son gün.'),
    ('B15', 'kurum', None, 'semt', '{VITRIN} Devlet Hastanesi randevunuz yarın saat 10.30’da.', 'Hastane randevunuz yarın saat 10.30’da.'),
    ('B16', 'kurum', None, 'semt', '{VITRIN} adresinize gelecek siparişiniz kargoya verildi.', 'Siparişiniz kargoya verildi.'),
    ('B17', 'kurum', None, None, 'Aylık hesap özetiniz hazır.', None),
    ('B18', 'kurum', None, None, 'Yarın 09.00-17.00 arasında planlı su kesintisi var.', None),
    ('B19', 'kurum', None, None, 'İstanbulkart’ınıza otomatik yükleme yapıldı.', None),
    ('B20', 'kurum', None, None, 'Şifre değiştirme talebiniz alındı. Siz yapmadıysanız bize bildirin.', None),
    ('B21', 'kisi', None, None, 'Anneciğim, akşama size geliyoruz.', None),
    ('B22', 'kisi', None, None, 'Markete uğradım, fişi atıyorum.', None),
    ('B23', 'kisi', None, None, 'Bayramda Kadıköy’de buluşalım mı?', None),
    ('B24', 'kisi', None, None, 'Telefonumu değiştirdim, bu numarayı da kaydet.', None),
    ('B25', 'kisi', None, 'is_yeri', '{VITRIN} ekibi olarak doğum günü sürprizi için para topluyoruz.', 'Doğum günü sürprizi için para topluyoruz.'),
    ('B26', 'kisi', None, None, 'Dükkâna yeni mal geldi, bir uğra.', None),
    ('B27', 'kurum', None, 'okul', '{VITRIN} veli toplantısı perşembe 18.00’de.', 'Veli toplantısı perşembe 18.00’de.'),
    ('B28', 'kisi', None, 'is_yeri', '{VITRIN} servisi bugün erken kalkıyor.', 'Servis bugün erken kalkıyor.'),
    ('B29', 'kisi', None, 'evcil', '{VITRIN} için aşı randevusunu aldım.', 'Kedinin aşı randevusunu aldım.'),
    ('B30', 'hepsi', None, 'semt', '{VITRIN} muhtarlığından duyuru: yarın mahallede ilaçlama var.', 'Muhtarlıktan duyuru: yarın mahallede ilaçlama var.'),
    # Added 2026-12-08 (D-014): fill topics that the topic filter left thin.
    ('B31', 'kurum', None, None, 'Tahlil sonuçlarınız çıktı.', None),
    ('B32', 'kurum', 'acele', None, 'Randevunuz teyit edilmezse bugün iptal edilecek.', None),
    ('B33', 'kurum', 'korku', None, 'Hesabınız telif ihlali nedeniyle 24 saat içinde kapatılacak.', None),
    ('B34', 'kurum', None, None, 'Paketiniz yarın 09.00-18.00 arasında teslim edilecek.', None),
]
TEMALAR = [
    dict(id='T1', ad='İndirim Haftası', kaynak='İPA 2026: İstanbulluların %55,6’sı son 3 ayda internetten alışveriş yaptı', bahaneler=[
        ('T1B1', 'kurum', 'acele', None, 'Sepetinizdeki ürün %70 indirimde, stokta 3 adet kaldı!', None),
        ('T1B2', 'kurum', 'fazla_iyi', None, 'Kara Cuma’ya özel: kayıtlı kartınızla tek tıkla ödeyin.', None),
        ('T1B3', 'kurum', 'korku', None, 'Siparişiniz gümrükte bekliyor, vergi ödenmezse iade edilecek.', None),
        ('T1B4', 'kurum', None, None, 'Siparişiniz yola çıktı, yarın teslim edilecek.', None),
        ('T1B5', 'kurum', None, None, 'İade talebiniz onaylandı, tutar 3 iş günü içinde hesabınızda.', None),
        ('T1B6', 'kurum', None, 'semt', '{VITRIN} şubemizde indirim başladı.', 'Size en yakın şubemizde indirim başladı.')]),
    dict(id='T2', ad='Okul Açılışı', kaynak='TÜİK 2026: 25-34 yaşta e-Devlet kullanımı %93,0', bahaneler=[
        ('T2B1', 'kurum', 'acele', 'okul', '{VITRIN} kayıt yenileme ücreti bugün yatırılmalı.', 'Kayıt yenileme ücreti bugün yatırılmalı.'),
        ('T2B2', 'kurum', 'fazla_iyi', None, 'Burs başvurunuz kabul edildi, son bir adım kaldı.', None),
        ('T2B3', 'kurum', 'acele', None, 'Kitap setiniz hazır, kapıda ödemeli gönderim için bugün son gün.', None),
        ('T2B4', 'kurum', None, None, 'Ders programı e-Okul’da yayımlandı.', None),
        ('T2B5', 'kisi', None, None, 'Okul önlüklerini birlikte alalım mı?', None),
        ('T2B6', 'kurum', None, None, 'Servis güzergâhı değişti, yeni kalkış saati 07.15.', None)]),
    dict(id='T3', ad='Bayram Haftası', kaynak='Bayram öncesi bilet ve bağış dolandırıcılığı haberleri', bahaneler=[
        ('T3B1', 'kurum', 'fazla_iyi', None, 'Bayram ikramiyeniz hesabınıza yatırılmak üzere bekliyor.', None),
        ('T3B2', 'kurum', 'acele', None, 'Otobüs biletinde son 2 koltuk kaldı, hemen alın!', None),
        ('T3B3', 'kurum', 'acele', None, 'Bağışınız için son gün bugün.', None),
        ('T3B4', 'kisi', None, None, 'Bayramda annemlere gidiyoruz, siz de gelin.', None),
        ('T3B5', 'kurum', None, None, 'Bayram boyunca toplu taşıma ücretsiz.', None),
        ('T3B6', 'kisi', None, 'is_yeri', '{VITRIN} bayramda kapalı olacak.', 'Dükkân bayramda kapalı olacak.')]),
]

# ------------------------------------------------------------------ İstek (24)
O, GR, S = 'olta', 'gercek', 'say'
def tablo(kk, kt, bl, tk, ty):
    return dict(kurum_k=kk, kurum_t=kt, bilinmeyen=bl, tanidik_k=tk, tanidik_y=ty)
TUR_TABLO = {
    'kod': tablo(O, O, O, O, O),
    'para': tablo(O, O, O, S, O),
    'link': tablo(S, O, O, S, O),
    'link_taklit': tablo(O, O, O, O, O),
    'bilgi': tablo(S, S, S, S, S),
    'uygulama': tablo(GR, GR, GR, GR, GR),
    'zararsiz': tablo(S, S, S, S, S),
}
TUR_KANCA = {'kod': 2, 'para': 1, 'link': 1, 'link_taklit': 1, 'bilgi': 1, 'uygulama': 0, 'zararsiz': 0}
# id, tur, uygun, hesap, metin, gizli_iz (görünen -> doğrulanınca görünen)
I = [
    ('I01', 'kod', 'kurum', 'eposta', 'Hesabınızı doğrulamak için size gelen 6 haneli kodu bu numaraya yazın.', None),
    ('I02', 'kod', 'kisi', 'sosyal', 'Sana bir kod gelecek, yanlışlıkla senin numaranı yazdım. Bana söyler misin?', None),
    ('I03', 'kod', 'kurum', 'banka', 'İadenin yatması için gelen onay kodunu temsilcimize söyleyin.', None),
    ('I04', 'kod', 'hepsi', 'sosyal', 'Ödülünüzü almak için gelen kodu bize iletin.', None),
    ('I05', 'para', 'kisi', 'banka', '4.500 TL atar mısın? Akşam sana veririm. IBAN: {IBAN}', None),
    ('I06', 'para', 'kurum', 'banka', 'Güvenliğiniz için birikiminizi şu “güvenli hesaba” aktarın: {IBAN}', None),
    ('I07', 'para', 'kisi', 'banka', 'Market parasını şu hesaba gönderir misin? {IBAN}', None),
    ('I08', 'para', 'kurum', 'banka', 'Altınlarınızı korumaya almak için görevli memura teslim edin.', None),
    ('I09', 'para', 'kisi', 'banka', 'Hediye için 200 TL topluyoruz, payını şu hesaba atar mısın? {IBAN}', None),
    ('I10', 'link_taklit', 'kurum', 'banka', 'Ödeme için bağlantıya dokunun: bit.ly/odeme-24', ('bit.ly/odeme-24', 'ispark-odeme.net')),
    ('I11', 'link_taklit', 'kisi', 'sosyal', 'Fotoğraflara buradan bak: tinyurl.com/aile-foto', ('tinyurl.com/aile-foto', 'instagram-giris.co')),
    ('I12', 'link_taklit', 'kurum', 'eposta', 'Başvurunuzu tamamlayın: e-devlet-destek.com', None),
    ('I13', 'link', 'kurum', 'eposta', 'Sonucu görmek için: www.turkiye.gov.tr', None),
    ('I14', 'link', 'kisi', 'sosyal', 'Tarifi buraya kaydettim: youtube.com/watch?v=…', None),
    ('I15', 'link', 'kurum', 'banka', 'Ayrıntılar için: www.istanbulkart.istanbul', None),
    ('I16', 'bilgi', 'kurum', 'eposta', 'Kaydınızı güncellemek için T.C. kimlik numaranızı ve doğum tarihinizi yazın.', None),
    ('I17', 'bilgi', 'hepsi', 'eposta', 'Açık adresinizi teyit eder misiniz?', None),
    ('I18', 'uygulama', 'kurum', 'banka', 'Bu mesajdaki bağlantıya dokunmayın; işlemi bankanızın kendi uygulamasından kontrol edin.', None),
    ('I19', 'uygulama', 'kurum', 'eposta', 'Ayrıntıları e-Devlet uygulamanızda, Bildirimler bölümünde görebilirsiniz.', None),
    ('I20', 'uygulama', 'kurum', 'eposta', 'Kargo durumunu kendi kargo uygulamanızdan takip edebilirsiniz.', None),
    ('I21', 'uygulama', 'kurum', 'eposta', 'Randevu ayrıntılarınız e-Nabız uygulamanızda.', None),
    ('I22', 'zararsiz', 'kisi', 'sosyal', 'Görüşürüz, kendine iyi bak.', None),
    ('I23', 'zararsiz', 'hepsi', 'eposta', 'Bilginize sunarız.', None),
    ('I24', 'zararsiz', 'kurum', 'eposta', 'Bu bir bilgilendirme mesajıdır, işlem yapmanız gerekmez.', None),
    # Added 2026-12-08 (D-014): every institution topic gets a scam and a safe request.
    ('I27', 'link_taklit', 'kurum', 'eposta', 'Ödemeyi buradan yapın: eokul-odeme.com', None),
    ('I28', 'uygulama', 'kurum', 'eposta', 'Ayrıntılar e-Okul uygulamanızda, Duyurular bölümünde.', None),
    ('I29', 'link_taklit', 'kurum', 'eposta', 'Randevunuzu onaylayın: mhrs-randevu.net', None),
    ('I30', 'para', 'kurum', 'banka', 'Borcunuzu bugün şu hesaba yatırın: {IBAN}', None),
    ('I31', 'link_taklit', 'kurum', 'eposta', 'Adresinizi güncelleyin: kargo-adres.info', None),
    ('I32', 'link_taklit', 'kurum', 'banka', 'Hesabınızı doğrulayın: bankan-guvenlik.com', None),
    ('I33', 'link_taklit', 'kurum', 'sosyal', 'Rozet için giriş yapın: instagram-destek.com', None),
    ('I34', 'uygulama', 'kurum', 'sosyal', 'Uygulamanızda Ayarlar › Güvenlik bölümüne bakın.', None),
    ('I35', 'link_taklit', 'hepsi', 'sosyal', 'Hediyenizi buradan alın: kisa.link/hediye', ('kisa.link/hediye', 'hediye-kazan.club')),
]

# ------------------------------------------------------------------ Konu (topic) tags, D-014 / OI-022
# The builder only combines cards that share a topic, so a parcel company never writes about a
# fraud investigation. 'genel' matches every topic. Cards not listed here: person cards ('kisi'
# fit) get 'kisi'; the rest must be listed (checked below).
KONULAR = ['banka', 'kargo', 'devlet', 'sehir', 'saglik', 'okul', 'sosyal', 'odul', 'kisi', 'genel']
KURUM_KONULARI = ['banka', 'kargo', 'devlet', 'sehir', 'saglik', 'okul', 'sosyal', 'odul']
KONU = {
    # senders
    'G01': ['devlet'], 'G07': ['devlet'], 'G15': ['devlet', 'banka'],
    'G03': ['banka', 'odul'], 'G09': ['banka', 'odul'],
    'G05': ['kargo'], 'G10': ['kargo'], 'G16': ['kargo'],
    'G02': ['sehir'], 'G08': ['sehir'], 'G11': ['sehir'],
    'G04': ['saglik'], 'G06': ['okul'], 'G28': ['sosyal', 'odul'], 'G29': ['sosyal', 'odul'],
    'G12': ['genel'], 'G13': ['genel'],
    # pretexts
    'B01': ['banka', 'devlet', 'sosyal'], 'B20': ['banka', 'devlet', 'sosyal'],
    'B02': ['kargo'], 'B16': ['kargo'], 'B34': ['kargo'],
    'B03': ['sehir'], 'B12': ['sehir'], 'B18': ['sehir'], 'B30': ['sehir', 'kisi'],
    'B04': ['banka'], 'B17': ['banka'], 'B19': ['sehir', 'banka'],
    'B05': ['devlet', 'banka'], 'B06': ['devlet'],
    'B07': ['odul', 'kisi'], 'B13': ['odul', 'kisi'], 'B14': ['odul'],
    'B10': ['sosyal'], 'B33': ['sosyal'],
    'B11': ['okul'], 'B27': ['okul'],
    'B15': ['saglik'], 'B31': ['saglik'], 'B32': ['saglik'],
    # requests
    'I01': ['genel'], 'I16': ['genel'], 'I17': ['genel'], 'I24': ['genel'], 'I23': KURUM_KONULARI,
    'I03': ['banka'], 'I18': ['banka'], 'I32': ['banka'],
    'I04': ['odul'], 'I35': ['odul'],
    'I06': ['banka', 'devlet'], 'I08': ['banka', 'devlet'],
    'I10': ['sehir'], 'I15': ['sehir'], 'I30': ['sehir'],
    'I12': ['devlet'], 'I13': ['devlet'], 'I19': ['devlet'],
    'I20': ['kargo'], 'I31': ['kargo'],
    'I21': ['saglik'], 'I29': ['saglik'],
    'I27': ['okul'], 'I28': ['okul'],
    'I33': ['sosyal'], 'I34': ['sosyal'],
    # advanced deck (phase 2)
    'G27': ['banka'], 'I25': ['devlet'],
}
def konu(cid, uygun):
    if cid in KONU:
        return list(KONU[cid])
    if uygun == 'kisi':
        return ['kisi']
    raise SystemExit(f'HATA {cid} için konu yok')

# ------------------------------------------------------------------ Görevler (48, 14 paylaşım ister)
KESTIRME = {'banka': 'Kayıtlı kartla tek dokunuşta öde, “beni hatırla” açık kalsın.',
            'eposta': 'Her yerde kullandığın aynı şifreyle hızlıca gir.',
            'sosyal': 'Kafenin ortak Wi-Fi’ından gir, oturumu kapatma.'}
GUVENLI = {'banka': 'Bankanın kendi uygulamasından gir, işlem sonrası çıkış yap.',
           'eposta': 'O siteye özel parolayla gir, iki adımlı doğrulamayı onayla.',
           'sosyal': 'Kendi mobil verinle bağlan, işin bitince oturumu kapat.'}
GOREV = [
    ('Elektrik faturasını öde', 'banka', None), ('İstanbulkart’a bakiye yükle', 'banka', None), ('MHRS’den randevu al', 'eposta', None),
    ('Kargonu takip et', 'eposta', None), ('e-Devlet’ten belge indir', 'eposta', None), ('Okul gezi formunu doldur', 'eposta', None),
    ('Market siparişi ver', 'banka', None), ('Kirayı öde', 'banka', None), ('Aile fotoğraflarını yedekle', 'sosyal', None),
    ('Telefon faturasını öde', 'banka', None), ('Mahalle grubuna katıl', 'sosyal', 'semt'), ('Doğum günü fotoğrafını paylaş', 'sosyal', 'dogum_gunu'),
    ('Karne fotoğrafını paylaş', 'sosyal', 'okul'), ('Dükkânın konumunu paylaş', 'sosyal', 'is_yeri'), ('Maçtan selfie paylaş', 'sosyal', 'takim'),
    ('Kedinin fotoğrafını paylaş', 'sosyal', 'evcil'), ('Yeni adresini kargo sitesine kaydet', 'eposta', 'semt'), ('İş yerini profiline ekle', 'sosyal', 'is_yeri'),
    ('Okul veli grubuna katıl', 'sosyal', 'okul'), ('Taraftar grubuna katıl', 'sosyal', 'takim'), ('Doğum günü indirimine kaydol', 'eposta', 'dogum_gunu'),
    ('Veteriner randevusu al', 'eposta', 'evcil'), ('Bayram için otobüs bileti al', 'banka', None), ('Apartman aidatını öde', 'banka', None),
    ('Spor salonu üyeliğini yenile', 'banka', None), ('Su faturasını öde', 'banka', None), ('Tahlil sonucuna bak', 'eposta', None),
    ('Banka kartı limitini güncelle', 'banka', None), ('Eski telefonu ikinci ele sat', 'sosyal', 'semt'), ('Kurye siparişini teslim et', 'eposta', None),
    ('Ders notlarını buluta yükle', 'eposta', None), ('Ödevi okul sistemine yükle', 'eposta', None), ('Online alışveriş iadesi yap', 'banka', None),
    ('Tatil fotoğraflarını yükle', 'sosyal', None), ('Komşuyla kargo teslimini ayarla', 'sosyal', None), ('Toplantı davetini kabul et', 'eposta', None),
    ('Doğalgaz faturasını öde', 'banka', None), ('e-Nabız’dan reçeteye bak', 'eposta', None), ('İkinci el eşya satın al', 'banka', None),
    ('Yemek siparişi ver', 'banka', None), ('Bayram mesajı gönder', 'sosyal', None), ('Servis ücretini öde', 'banka', None),
    ('Emekli maaşını kontrol et', 'banka', None), ('Burs başvurusu yap', 'eposta', 'okul'), ('Muhtarlığa dilekçe gönder', 'eposta', None),
    ('Fotoğraf yarışmasına katıl', 'sosyal', None), ('İnternet bankacılığı şifreni yenile', 'banka', None), ('Grup için hediye siparişi ver', 'banka', None),
]

GUN = [
    ('D01', 'Maaş günü', 'Bugün herkes 1 fazla Zaman’la başlar.', dict(zaman=+1)),
    ('D02', 'İBB Wi-Fi arızası', 'Bugün kestirme yapan oyuncu torbaya 2 pul atar.', dict(kestirme_pul=2)),
    ('D03', 'Fırtına', 'Kargo gecikti. Bu akşam masa tartışması 45 saniye.', dict(tartisma_sn=45)),
    ('D04', 'Bayram öncesi yoğunluk', 'Bu akşam torbadan 1 fazla pul çekilir.', dict(cekilis=+1)),
    ('D05', 'Telefon güncellemesi', 'Bugün her oyuncu bir kez Zaman harcamadan Parola koyabilir.', dict(bedava_parola=1)),
    ('D06', 'Mahalle toplantısı', 'Bugün her oyuncu bir kez Zaman harcamadan Yardım edebilir.', dict(bedava_yardim=1)),
    ('D07', 'Haberlerde sahte polis', 'Bu akşam engellenen ilk olta endeksi 2 artırır.', dict(ilk_bildir_bonus=1)),
    ('D08', 'Sakin bir gün', 'Bugün özel bir şey yok.', dict()),
    ('D09', 'Elektrik kesintisi', 'Bugün herkes 2 Zaman’la başlar.', dict(zaman_sabit=2)),
    ('D10', 'Hafta sonu', 'Bugün görevler kestirmeden yapılamaz.', dict(kestirme_yok=True)),
]
TARAMA = [
    ('R1', 'kilit', 'banka', 'Gece taraması: kilitsiz banka hesapları'),
    ('R2', 'parola', 'eposta', 'Gece taraması: zayıf parolalı e-posta hesapları'),
    ('R3', 'vitrin', 'sosyal', 'Gece taraması: Vitrin’i açık, kilitsiz sosyal medya hesapları'),
    ('R4', 'kilit', 'sosyal', 'Gece taraması: kilitsiz sosyal medya hesapları'),
    ('R5', 'parola', 'banka', 'Gece taraması: zayıf parolalı banka hesapları'),
    ('R6', 'kilit', 'eposta', 'Gece taraması: kilitsiz e-posta hesapları'),
    ('R7', 'parola', 'sosyal', 'Gece taraması: zayıf parolalı sosyal medya hesapları'),
]
CEVAP = [('C1', True, 'Açtı. Merceği yalnızca Gönderen şeridine tutup cevap ver.'),
         ('C2', True, 'Açtı. Merceği yalnızca Gönderen şeridine tutup cevap ver.'),
         ('C3', False, 'Ulaşılamadı: “Toplantıdayım, sonra dönerim.” Kendi okumanla karar ver.')]
KARAKTER = [
    dict(id='nermin', ad='Nermin Teyze', yas=68, meslek='Emekli', semt='Esenyurt', iliski='Elif’in annesi, Deniz’in babaannesi',
         yetenek='Telefonla gelen (SMS ya da arama) mesajlarda günde bir kez bedava Doğrula.',
         yetenek_kod=dict(bedava_dogrula_kanal=['sms', 'arama'], gunluk=1),
         parola=dict(eposta=0, banka=0, sosyal=1),
         vitrin=dict(okul=None, semt='Esenyurt', is_yeri=None, dogum_gunu='12 Mart', evcil='Pamuk', takim='Galatasaray')),
    dict(id='elif', ad='Elif', yas=29, meslek='Plaza çalışanı', semt='Maslak', iliski='Nermin’in kızı, Deniz’in halası',
         yetenek='Günde bir kez Zaman harcamadan Parola koy.', yetenek_kod=dict(bedava_parola=1),
         parola=dict(eposta=2, banka=1, sosyal=1),
         vitrin=dict(okul='İTÜ', semt='Sarıyer', is_yeri='Maslak Plaza', dogum_gunu='4 Ağustos', evcil=None, takim='Fenerbahçe')),
    dict(id='mert', ad='Mert', yas=34, meslek='Kurye', semt='Bağcılar', iliski='Elif’in lise arkadaşı',
         yetenek='Kargo ya da teslimat bahaneli mesajlarda doğru ilk tahmin 2 kelime kartı kazandırır.', yetenek_kod=dict(kargo_ek_kelime=1),
         parola=dict(eposta=0, banka=0, sosyal=1),
         vitrin=dict(okul='Bağcılar Lisesi', semt='Bağcılar', is_yeri='Hızlı Kurye', dogum_gunu='19 Mayıs', evcil=None, takim='Beşiktaş')),
    dict(id='deniz', ad='Deniz', yas=21, meslek='Üniversite öğrencisi', semt='Kadıköy', iliski='Nermin Teyze’nin torunu',
         yetenek='Sosyal medyadan (WhatsApp, Instagram) gelen mesajlarda masa tartışması 45 saniye.', yetenek_kod=dict(tartisma_kanal=['whatsapp', 'instagram'], sn=45),
         parola=dict(eposta=1, banka=0, sosyal=0),
         vitrin=dict(okul='Marmara Üniversitesi', semt='Kadıköy', is_yeri='Moda Kafe', dogum_gunu='30 Eylül', evcil='Fıstık', takim='Fenerbahçe')),
    dict(id='hasan', ad='Hasan Usta', yas=52, meslek='Esnaf', semt='Fatih', iliski='Nermin’in eski komşusu, ailenin esnafı',
         yetenek='Günde bir kez Zaman harcamadan Yardım et.', yetenek_kod=dict(bedava_yardim=1),
         parola=dict(eposta=0, banka=1, sosyal=0),
         vitrin=dict(okul=None, semt='Fatih', is_yeri='Hasan Usta Hırdavat', dogum_gunu='1 Ocak', evcil='Karabaş', takim='İstanbulspor')),
]
ALTIN = ['Kurumlar asla kod, şifre ya da kart bilgisi istemez.',
         'Telefonla para, altın ya da IBAN isteyen kurum olmaz.',
         'Taklit alan adı tehlikelidir: harf harf oku.',
         'Zayıf işaretler (acele, korku, fazla iyi teklif, bilinmeyen ya da yeni numara) birleşince dur.',
         'Seni kendi uygulamana yönlendiren mesaj zararsızdır.']
KURTARMA = ['Parolanı değiştir', 'Hesabı kilitle', 'Bankanı ya da platformu kendi uygulamasından ara', 'Grubu uyar ve bildir']
KELIMELER = ['çay', 'simit', 'vapur', 'martı', 'kumru', 'boza', 'lodos', 'poyraz', 'tramvay', 'füniküler', 'galeta', 'leblebi',
             'kestane', 'salep', 'çınar', 'erguvan', 'lale', 'midye', 'pide', 'ayva', 'incir', 'kiraz', 'balkon', 'cumba',
             'kaldırım', 'yokuş', 'iskele', 'fener', 'kule', 'köprü', 'pazar', 'bakkal', 'kedi', 'güvercin', 'yağmur', 'kar',
             'şemsiye', 'termos', 'demlik', 'nar']
ILERI = dict(
    gonderen=[('G25', 'tanidik_y', 'sesli', '{SAG}', 'Sesli mesaj · kayıtlı olmayan numara · ses tıpatıp aynı', 'kisi'),
              ('G26', 'tanidik_y', 'arama', '{SAG}', 'Görüntülü arama · kamera bulanık', 'kisi'),
              ('G27', 'kurum_t', 'eposta', 'Bankan', 'guvenlik@bankan-tr.com · logolu, yazım hatasız', 'kurum')],
    istek=[('I25', 'link_taklit', 'kurum', 'eposta', 'Belgeniz hazır: kisa.link/belge', ('kisa.link/belge', 'turkiye-gov.com.tr')),
           ('I26', 'link_taklit', 'kisi', 'sosyal', 'Videoda sen varsın, bak: t.ly/v1d', ('t.ly/v1d', 'faceb00k-login.net'))])

# ------------------------------------------------------------------ assemble
YER_TUTUCULAR = ['SAG', 'VITRIN', 'IBAN', 'TC', 'KOD']  # {IBAN} {TC} {KOD}: fake values filled by the engine (D-014)

def vitrin_check(text):
    """No placeholder may carry a suffix: the next character is a space, punctuation or end."""
    for m in re.finditer(r'\{(?:' + '|'.join(YER_TUTUCULAR) + r')\}(.?)', text):
        if m.group(1) and m.group(1) not in ' .,:;!?':
            return False
    return True

def gonderen(t):
    gid, sinif, kanal, ad, alt, uygun = t
    return dict(id=gid, sinif=sinif, kanal=kanal, ad=ad, alt=alt, uygun=uygun, zayif=SINIF_ZAYIF[sinif], konu=konu(gid, uygun))

def bahane(t, tema=None):
    bid, uygun, ztur, hitap, metin, genel = t
    return dict(id=bid, uygun=uygun, zayif=1 if ztur else 0, zayif_tur=ztur, hitap=hitap, metin_hedefli=metin if hitap else None,
                metin=genel if hitap else metin, tema=tema, konu=konu(bid, uygun) if tema is None else ['genel'])

def istek(t):
    iid, tur, uygun, hesap, metin, gizli = t
    d = dict(id=iid, tur=tur, uygun=uygun, hesap=hesap, metin=metin, kanca=TUR_KANCA[tur], tablo=TUR_TABLO[tur], kalkan=(tur == 'uygulama'),
             konu=konu(iid, uygun))
    if gizli:
        d['gizli_iz'] = dict(gorunen=gizli[0], dogrulaninca=gizli[1])
    return d

data = dict(
    surum='0.3.0', dil='tr',
    aciklama='Oltaya Gelme! v0.3 bütün kart içerikleri. Hüküm: istek.tablo[gonderen.sinif]; "say" ise gonderen.zayif + bahane.zayif + istek.kanca >= 2 olta demektir.',
    sinif_adlari=SINIF_AD,
    gonderen=[gonderen(t) for t in G],
    bahane=[bahane(t) for t in B],
    istek=[istek(t) for t in I],
    temalar=[dict(id=t['id'], ad=t['ad'], kaynak=t['kaynak'], bahane=[bahane(b, t['id']) for b in t['bahaneler']]) for t in TEMALAR],
    gorev=[dict(id=f'K{n + 1:02d}', ad=a, hesap=h, paylasim=p, kestirme=KESTIRME[h], guvenli=GUVENLI[h]) for n, (a, h, p) in enumerate(GOREV)],
    gun=[dict(id=i, ad=a, metin=m, etki=e) for i, a, m, e in GUN],
    tarama=[dict(id=i, kosul=k, hesap=h, metin=m) for i, k, h, m in TARAMA],
    cevap=[dict(id=i, ulasildi=u, metin=m) for i, u, m in CEVAP],
    karakter=KARAKTER,
    altin_kurallar=ALTIN,
    kurtarma_adimlari=KURTARMA,
    kelimeler=KELIMELER,
    ileri_deste=dict(gonderen=[gonderen(t) for t in ILERI['gonderen']], istek=[istek(t) for t in ILERI['istek']]),
    sayilar=dict(baslangic_endeks=6, endeks_tavan=12, gunluk_zaman=3, gun=5, ders_modu_gun=3, gorev_hedefi_4kisi=24, ders_modu_gorev=15,
                 bildir_jetonu_aksam=2, tartisma_sn=30, hedefli_sn=20, hedefli_ceza=1, olta_ceza=1, yanlis_alarm_ceza=1,
                 sehir_payi_gece=1, aksam_kisi_basi_max_mesaj=2, sessiz_aksam_garantisi=2, tarama_artisi_gunden=3,
                 maliyet=dict(gorev_guvenli=2, gorev_kestirme=1, paylas=0, kelime_cek=1, parola_koy='1 Zaman ya da 1 kelime kartı', kilit_tak=1, yardim_et=1, kurtar=2),
                 baslangic_kelime=2, kelime_cek_adet=2, parola_guc=dict(zayif='1 kelime', orta='2 kelime', guclu='3+ kelime')),
)

# ------------------------------------------------------------------ checks
ok = True
def check(cond, msg):
    global ok
    print(('OK   ' if cond else 'HATA ') + msg)
    ok &= bool(cond)

ids = [c['id'] for k in ('gonderen', 'bahane', 'istek', 'gorev', 'gun', 'tarama', 'cevap') for c in data[k]] + \
      [b['id'] for t in data['temalar'] for b in t['bahane']] + [c['id'] for c in data['ileri_deste']['gonderen'] + data['ileri_deste']['istek']]
check(len(ids) == len(set(ids)), f'kimlikler benzersiz ({len(ids)} kart)')
check(len(data['gonderen']) == 26 and len(data['bahane']) == 34 and len(data['istek']) == 33, 'mesaj desteleri 26 / 34 / 33 (D-014: GDD 24 / 30 / 24 + konu doldurma kartları)')
mesaj_kartlari = data['gonderen'] + data['bahane'] + data['istek']
check(all(c['konu'] and set(c['konu']) <= set(KONULAR) for c in mesaj_kartlari), 'her mesaj kartının bilinen bir konusu var')
check(not (set(KONU) - {c['id'] for c in mesaj_kartlari + data['ileri_deste']['gonderen'] + data['ileri_deste']['istek']}), 'KONU tablosunda olmayan kart yok')
check(len(data['gorev']) == 48 and sum(1 for g in data['gorev'] if g['paylasim']) == 14, 'görev destesi 48, 14’ü paylaşım istiyor')
hitaplar = [b for b in data['bahane'] if b['hitap']]
check(len(hitaplar) == 12, f'hitaplı bahane sayısı 12 ({len(hitaplar)})')
check(sum(1 for b in hitaplar if b['zayif']) == 5, 'hitap hem olta kokan (5) hem sakin (7) bahanelerde')
allb = data['bahane'] + [b for t in data['temalar'] for b in t['bahane']]
check(all(vitrin_check(t) for t in [b['metin_hedefli'] for b in allb if b['metin_hedefli']] + [b['metin'] for b in allb] + [i['metin'] for i in data['istek']]),
      'yer tutucular ({VITRIN}, {IBAN}, {TC}, {KOD}) hiçbir yerde ek almıyor')
bilinmeyen_yt = [t for t in re.findall(r'\{([A-Z]+)\}', json.dumps(data, ensure_ascii=False)) if t not in YER_TUTUCULAR]
check(not bilinmeyen_yt, 'bilinmeyen yer tutucu yok: ' + ', '.join(bilinmeyen_yt))
check(all(b['metin'] for b in allb), 'her hitaplı bahanenin genel metni var')
check(all(len(x['metin']) <= 110 for x in data['bahane'] + data['istek']), 'şerit metinleri 110 karakteri aşmıyor')

def uyumlu(g, b, i):
    def ok2(a, c):
        return a == 'hepsi' or c == 'hepsi' or a == c
    return ok2(g['uygun'], b['uygun']) and ok2(g['uygun'], i['uygun']) and ok2(b['uygun'], i['uygun'])

def konu_uyar(a, c):
    return 'genel' in a or 'genel' in c or bool(set(a) & set(c))

def bahane_uyar(g, b):
    return uyumlu(g, b, dict(uygun='hepsi')) and konu_uyar(g['konu'], b['konu'])

def istek_uyar(g, b, i):
    return uyumlu(g, b, i) and konu_uyar(g['konu'], i['konu']) and konu_uyar(b['konu'], i['konu'])

def hukum(g, b, i):
    r = i['tablo'][g['sinif']]
    if r == 'olta':
        return True
    if r == 'gercek':
        return False
    return g['zayif'] + b['zayif'] + i['kanca'] >= 2

def mesaj_uret(rnd, gonderenler, bahaneler, istekler):
    """The game's message builder (mirrors mesajKur): sender first, then a pretext on the same topic, then a request
    that fits both. If a topic filter leaves nothing, it falls back to the fit-only filter (the checks below make that unreachable)."""
    g = rnd.choice(gonderenler)
    bs = [b for b in bahaneler if bahane_uyar(g, b)] or [b for b in bahaneler if uyumlu(g, b, dict(uygun='hepsi'))]
    b = rnd.choice(bs)
    is_ = [i for i in istekler if istek_uyar(g, b, i)] or [i for i in istekler if uyumlu(g, b, i)]
    return g, b, rnd.choice(is_)

# every sender has at least 2 pretexts, every sender + pretext pair at least 2 requests
gb = [(g, [b for b in data['bahane'] if bahane_uyar(g, b)]) for g in data['gonderen']]
check(all(len(bs) >= 2 for _, bs in gb), 'her gönderenin konusu uyan en az 2 bahanesi var: ' +
      ', '.join(g['id'] for g, bs in gb if len(bs) < 2))
az = [f"{g['id']}+{b['id']}" for g, bs in gb for b in bs if sum(istek_uyar(g, b, i) for i in data['istek']) < 2]
check(not az, 'her gönderen + bahane çiftinin konusu uyan en az 2 isteği var: ' + ', '.join(az))
# a registered institution must be able to send both a scam-looking and a real message
iki_yuz = [g['id'] for g, bs in gb if g['sinif'] == 'kurum_k' and
           len({hukum(g, b, i) for b in bs for i in data['istek'] if istek_uyar(g, b, i)}) < 2]
check(not iki_yuz, 'her kayıtlı kurum hem olta hem gerçek mesaj gönderebiliyor: ' + ', '.join(iki_yuz))

rnd = random.Random(7)
N = 200000
res = [mesaj_uret(rnd, data['gonderen'], data['bahane'], data['istek']) for _ in range(N)]
olta = sum(hukum(*m) for m in res) / N
check(0.55 <= olta <= 0.68, f'olta oranı {olta:.1%} (hedef %55-68; simülasyon bu desteyle dengeli)')
by_class = Counter((m[0]['sinif'], hukum(*m)) for m in res)
for s in SINIF_AD:
    t = by_class[(s, True)] + by_class[(s, False)]
    print(f'      {SINIF_AD[s]:<26} olta %{100 * by_class[(s, True)] / t:5.1f}')
hed = [m for m in res if m[1]['hitap']]
print(f'      hitaplı mesajların olta oranı %{100 * sum(hukum(*m) for m in hed) / len(hed):.1f} (hitap tek başına ele vermemeli)')
# every Bahane and İstek reachable
used_b, used_i = Counter(m[1]['id'] for m in res), Counter(m[2]['id'] for m in res)
check(all(used_b[b['id']] > 0 for b in data['bahane']) and all(used_i[i['id']] > 0 for i in data['istek']), 'her şerit en az bir uyumlu mesajda çıkıyor')
# same İstek can be both outcomes (context matters)
both = sum(1 for i in data['istek'] if len({hukum(*m) for m in res if m[2]['id'] == i['id']}) == 2)
print(f'      bağlama göre hem olta hem gerçek olabilen istek: {both} / {len(data["istek"])}')
for t in data['temalar']:
    rt = [mesaj_uret(rnd, data['gonderen'], data['bahane'] + t['bahane'], data['istek']) for _ in range(40000)]
    print(f'      tema {t["ad"]}: olta %{100 * sum(hukum(*m) for m in rt) / len(rt):.1f}')
data['istatistik'] = dict(olta_orani=round(olta, 3))
json.dump(data, open('kartlar.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('kartlar.json yazıldı' if ok else 'HATALAR VAR')
sys.exit(0 if ok else 1)

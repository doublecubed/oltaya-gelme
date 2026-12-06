# Oltaya Gelme! GDD: mobil tarayıcı sürümü

2026-12-06 · Aslı Cengiz

## Özet

Oltaya Gelme!, 2-5 oyuncunun aynı masada oturup her birinin kendi telefonundan oynadığı, tamamen işbirlikçi bir ciddi oyun. Oyuncular "Bizimkiler" adlı bir aile WhatsApp grubunun üyeleri. Beş oyun günü boyunca işlerini yapıyor, akşamları telefonlarına gelen mesajlara uymak, doğrulamak ya da engelleyip bildirmek arasında karar veriyorlar. Oyun tarayıcıda çalışan bir HTML uygulaması; kurulum yok, bir oyuncu oda açıyor, diğerleri dört harfli kodla katılıyor.

| Konu              | Karar                                                                                   |
|-------------------|-----------------------------------------------------------------------------------------|
| Platform          | Mobil tarayıcı (iOS Safari 16+, Android Chrome 110+), PWA olarak ana ekrana eklenebilir |
| Oyuncu            | 2-5; iki kişilik mod kuşaklar arası oyun için                                           |
| Süre              | Tam oyun 4 kişide yaklaşık 65 dk; ders modu yaklaşık 44 dk; artı 10-15 dk tartışma      |
| Hedef kitle       | 15 yaş üstü; aileler, liseler, üniversite dersleri, belediye atölyeleri                 |
| Dil               | Türkçe (metinler kartlar.json'da, sonradan başka dil eklenebilir)                       |
| Öğrenme hedefleri | Güçlü parola kurmak, kişisel bilgiyi paylaşmamak, dolandırıcılık mesajını tanımak       |
| Kural sürümü      | v0.3 (simülasyonla test edildi, henüz insanlarla oynanmadı)                             |

Bu belge geliştiricilerin oyunu kodlaması için yazıldı. Bütün kart metinleri ve sayılar ayrı bir veri dosyasında (kartlar.json), kurallar ve algoritmalar burada. Ekran ve kart tasarımları ayrı bir tasarım panosunda.

## Oturum modeli

Oyun aynı masada oturan 2-5 kişiyle, herkesin kendi telefonunda oynanır. Tartışma yüz yüze yapılır; uygulamada bilerek sohbet yok, çünkü oyunun öğrettiği şeylerden biri mesajı başkasına sesli sormak.

- Bir kişi "Oda kur" der. Ekranda 4 harfli bir kod ve QR çıkar. Karışmasın diye kodda 0, O, 1 ve I kullanılmaz.

- Diğerleri tarayıcıda oyunun adresini açıp kodu yazar ya da QR'ı okutur. Kurulum gerekmez, isteyen ana ekrana ekler.

- Odayı kuran telefon ev sahibidir ve hakemlik onda: oyun durumu orada tutulur, desteler orada karıştırılır. Diğer telefonlar eylem gönderir, kendilerine düşen durumu alır.

- Sınıf ya da atölye için isteğe bağlı bir masa ekranı var. Projeksiyonda endeks, gün, görev sayacı ve herkese açılan mesajlar görünür; kimsenin gizli bilgisi orada çıkmaz.

Kutudaki her parçanın telefonda bir karşılığı var:

| Kutudaki parça  | Telefonda                                                                                                         |
|-----------------|-------------------------------------------------------------------------------------------------------------------|
| Torba ve pullar | Ev sahibinde tutulan pul havuzu, akşam çekilişi ekranda animasyonla                                               |
| Üç mesaj şeridi | Gönderen, Bahane ve İstek şeritlerinden kurulan mesaj kartı                                                       |
| Kırmızı mercek  | Karar verildikten sonra kart basılı tutulunca kırmızı katman kalkar, gizli iz görünür                             |
| Kum saati       | Bütün telefonlarda aynı anda akan sayaç                                                                           |
| Yarın cebi      | Oyuncu ekranında "Yarın 1 Zaman eksik" rozeti                                                                     |
| Hesap tahtası   | Görevler ekranının altındaki üç uygulama ikonu (e-posta, banka, sosyal medya) ve profil kartındaki hesap kutuları |
| Kelime kartları | Oyuncunun elindeki kelimeler, yalnız kendisi görür                                                                |
| Endeks çubuğu   | Ekranın en üstündeki siyah hapta ve kilit ekranındaki halkada 0-12 arası Şehir Güven Endeksi                      |

Kim neyi görür:

- Herkes: endeks, gün, görev sayacı, sabah duyurulan gece taraması, herkesin hesaplarının kilit, parola gücü ve düşmüş olma durumu. İş birliği için bunların açık olması gerekiyor.

- Yalnız sahibi: parola kelimeleri, kelime kartları ve kendi ilk tahmini.

- Mesajın hedefi: mesaj önce yalnız onun telefonunda açılır, o da sesli okur. Sıradan mesajlarda şeritler okumadan sonra herkesin ekranına düşer. Vitrin bilgisiyle kişiselleştirilmiş (hedefli) mesajlar yalnız hedefte kalır ve 20 saniyelik konuşmasız karar süresi başlar.

## Oyun akışı

Oyun beş gün sürer, ders modunda üç. Her gün aynı evrelerden geçer ve ekranlar evreye göre değişir. Gündüz herkes “Hazırım” dediğinde kendiliğinden kapanır; diğer evreleri ev sahibi ilerletir, sayaç dolunca da kendiliğinden geçilir.

![Oyun akışı: 6 evre, akşamda 6 adımlı mesaj döngüsü](belgeler/oyun_akisi.png)

Akşam, torbadan oyuncu sayısı kadar pul çekilir ve her pul bir mesaja dönüşür. Bir mesaj ortalama 90 saniye sürüyor; dört kişilik bir oyunda akşam altı dakika civarında.

| Evre            | Ne olur                                                    | 4 kişide süre |
|-----------------|------------------------------------------------------------|---------------|
| Lobi ve kurulum | Oda kodu, karakter seçimi, hesaplar ve parolalar dağıtılır | 4 dk          |
| Sabah           | Gün kartı açılır, o geceki tarama kategorileri duyurulur   | 1 dk          |
| Gündüz          | Herkes 3 Zaman’ını aynı anda harcar                        | 4 dk          |
| Akşam           | Mesaj döngüsü, oyuncu sayısı kadar                         | 6 dk          |
| Gece            | Tarama, düşen hesaplar, şehir payı                         | 1 dk          |
| Hafta Fişi      | Sonuç ve kişisel özet                                      | 1 dk          |

Beş günle toplam yaklaşık 65 dakika ediyor; simülasyonun ilk oyun tahminiyle aynı. Ders modu üç gün ve 15 görevle 44 dakika civarında.

## Kurallar (v0.3)

Bu bölüm uygulamanın uygulayacağı kural setidir. Sayılar 3.000 oyunluk simülasyonla ve gerçek kart destesiyle denendi; karakter yetenekleri ise ilk playtest'te ayarlanacak.

### Hazırlık

- Her oyuncu bir karakter seçer. Her karakterin üç hesabı var (e-posta, banka, sosyal medya); başlangıç parola güçleri karakter kartında yazar ve hesaplar kilitsiz başlar.

- Herkes 2 kelime kartıyla başlar. Şehir Güven Endeksi 6'dan başlar, 0 ile 12 arasında oynar.

- Görev hedefi dört kişide 24'tür ve oyuncu sayısıyla orantılı ölçeklenir: iki kişide 12, üç kişide 18, beş kişide 30. Ders modunda dört kişi için 15.

### Gündüz: Zaman harcamak

Her oyuncu güne 3 Zaman'la başlar. Dünkü bir Doğrula yüzünden "Yarın" rozeti varsa 1 eksikle başlar, ama hiçbir zaman 1'in altına düşmez. Gündüz herkes aynı anda oynar.

| Eylem                  | Maliyet                      | Ne olur                                                                                                                          |
|------------------------|------------------------------|----------------------------------------------------------------------------------------------------------------------------------|
| Görev yap, güvenli yol | 2 Zaman                      | Görev sayacı 1 artar                                                                                                             |
| Görev yap, kestirme    | 1 Zaman                      | Görev sayacı 1 artar. Torbaya oyuncu adına kalıcı 1 pul girer, rastgele bir hesabının kilidi açılır ve parolası bir kademe düşer |
| Paylaş                 | 0                            | Paylaşım isteyen görevlerde zorunlu. O bilgi Vitrin'e çıkar ve torbaya kalıcı 1 pul girer                                        |
| Kelime çek             | 1 Zaman                      | 2 kelime kartı                                                                                                                   |
| Parola koy             | 1 Zaman ya da 1 kelime kartı | Bir hesabın parolası bir kademe güçlenir                                                                                         |
| Kilit tak              | 1 Zaman                      | Hesaba iki adımlı doğrulama takılır                                                                                              |
| Yardım et              | 1 Zaman                      | Başka bir oyuncunun hesabına kilit ya da parola. Grubun günde ilk yardımı endeksi 1 artırır                                      |
| Kurtar                 | 2 Zaman                      | Düşmüş hesap geri gelir, kilitli olarak                                                                                          |

Paylaşım isteyen bir görevi paylaşmak istemeyen oyuncu onu destenin altına koyup bir sonraki kartı alabilir.

### Akşam: mesajlar

Torbada her oyuncunun 1 pulu, her Vitrin bilgisi için 1 pulu ve yaptığı her kestirme için 1 pulu bulunur. Önce iki akşamdır mesaj almamış oyuncular sıraya girer, kalan yerler torbadan çekilir. Bir akşam oyuncu sayısı kadar mesaj gelir ve bir oyuncuya en çok 2 mesaj düşer.

Bir oyuncunun hesabı düştüyse, sonraki akşam onun adıyla gelen mesaj sahtedir: hesabı ele geçiren kişi "yeni numaram bu" diye para ister.

Her mesajda:

1.  Uygulama bir Gönderen, ona uyan bir Bahane ve ikisine uyan bir İstek çeker. Bahane hitaplıysa ve hedefin Vitrin'i açıksa mesaj hedefe kişisel bilgisiyle seslenebilir; buna hedefli mesaj denir.

2.  Hedef mesajı sesli okur ve gizlice ilk tahminini verir: olta ya da gerçek. Tahmin doğru çıkarsa 1 kelime kartı kazanır.

3.  Masa 30 saniye tartışır. Gönderen sağdaki oyuncunun adını taşıyorsa hedef "Sor" diyebilir; bir Cevap kartı çekilir ve üçte iki ihtimalle sağdaki oyuncu mercekle Gönderen şeridine bakıp gerçekten kendisinin yazıp yazmadığını söyler. Hedefli mesajda konuşmak yasak, hedefin 20 saniyesi var.

4.  Hedef karar verir: Uy, Doğrula ya da Engelle ve bildir. Grubun her akşam 2 bildir jetonu vardır; bitince yalnız Uy ve Doğrula kalır.

5.  Mercek açılır ve mesajın gerçek yüzü görünür.

6.  Sonuç işlenir:

| Karar             | Mesaj oltaysa                                     | Mesaj gerçekse                                         |
|-------------------|---------------------------------------------------|--------------------------------------------------------|
| Uy                | Endeks 1 düşer, hedefin rastgele bir hesabı düşer | Görev sayacı 1 artar                                   |
| Doğrula           | Zarar yok, hedef yarın 1 Zaman eksik başlar       | Görev sayacı 1 artar, hedef yarın 1 Zaman eksik başlar |
| Engelle ve bildir | Endeks 1 artar                                    | Yanlış alarm, endeks 1 düşer                           |

Doğrula, gizli izi olan bağlantılarda mesajın gerçek adresini de gösterir.

### Gece

Sabah o gecenin tarama kategorisi duyurulur: ilk iki gün bir, üçüncü günden sonra iki kategori. Taramaya uyan her hesap düşer (kilitsiz hesap, zayıf parolalı hesap ya da Vitrin'i açık ve kilitsiz sosyal medya). Ardından endeks, düşmüş her hesap için 1 ve şehir payı olarak 1 daha azalır.

### Bitiş

Beşinci gecenin sonunda görev hedefi tuttuysa ve endeks 0'ın üstündeyse grup kazanır. Endeks hangi anda 0'a inerse oyun orada biter ve grup kaybeder.

### Karakterler

Yetenekler taslak; ilk playtest'te ayarlanacak.

| Karakter                 | Yetenek                                                              |
|--------------------------|----------------------------------------------------------------------|
| Nermin Teyze, 68, emekli | SMS ya da aramayla gelen mesajlarda günde bir kez bedava Doğrula     |
| Elif, 29, plaza çalışanı | Günde bir kez Zaman harcamadan Parola koy                            |
| Mert, 34, kurye          | Kargo bahaneli mesajlarda doğru ilk tahmin 2 kelime kartı kazandırır |
| Deniz, 21, öğrenci       | WhatsApp ve Instagram'dan gelen mesajlarda tartışma 45 saniye        |
| Hasan Usta, 52, esnaf    | Günde bir kez Zaman harcamadan Yardım et                             |

## Mekanikler ve algoritmalar

Kural tablosunun kodda nasıl çalıştığı. Bütün rastgelelik ev sahibinde, odanın tohumuyla başlatılan tek bir üreteçten gelir (mulberry32 yeterli). Aynı tohum ve aynı eylem listesi aynı oyunu verir; hata ayıklama ve araştırma kaydı bunun üstüne kurulu.

### Mesaj üretici

Önce Gönderen çekilir, sonra ona uyan bir Bahane, sonra ikisine de uyan bir İstek. Her şeridin `uygun` alanı `kurum`, `kisi` ya da `hepsi` olur; `hepsi` her şeyle eşleşir. Bu sıra bir bankanın "Anneciğim, akşama geliyoruz" demesi gibi saçma birleşimleri engelliyor.

``` js
function mesajKur(rng, desteler) {
  const g = rng.pick(desteler.gonderen);
  const b = rng.pick(desteler.bahane.filter(x => uyar(g.uygun, x.uygun)));
  const i = rng.pick(desteler.istek.filter(x => uyar(g.uygun, x.uygun) && uyar(b.uygun, x.uygun)));
  return { g, b, i, olta: hukum(g, b, i) };
}
const uyar = (a, c) => a === 'hepsi' || c === 'hepsi' || a === c;
```

Gönderen'deki `{SAG}` yer tutucusu hedefin sağında oturan oyuncunun adıyla dolar. Hesabı düşmüş bir oyuncu varsa, o akşamın sonraki mesajı üreticiye girmez: Gönderen o oyuncu (yeni numara), İstek para olur ve mesaj her zaman oltadır.

### Hüküm

Her İstek şeridinin üstünde beş satırlık küçük bir bağlam tablosu var: hangi tür gönderenden gelirse olta, hangisinden gelirse gerçek. Tablo üç değer alır. `olta` ve `gercek` kesin; `say` ise zayıf işaretlerin sayılacağı anlamına gelir.

``` js
function hukum(g, b, i) {
  const r = i.tablo[g.sinif];          // 'olta' | 'gercek' | 'say'
  if (r !== 'say') return r === 'olta';
  return g.zayif + b.zayif + i.kanca >= 2;
}
```

Zayıf işaretler: kayıtlı olmayan ya da yeni numara (Gönderen), acele, korku ya da fazla iyi teklif (Bahane) ve İstek'in kancası (kod 2, para ve bağlantı 1, bilgi 1, zararsız 0). Oyuncunun ezberlemesi gereken tek şey bu toplama: iki işaret bir araya geldiyse dur.

Kesin hükümlerin dayandığı kurallar oyunun beş Altın Kuralı'dır ve mercek açıldığında uygulama hangisinin işlediğini tek satırla söyler:

- Kurumlar asla kod, şifre ya da kart bilgisi istemez.

- Telefonla para, altın ya da IBAN isteyen kurum olmaz.

- Taklit alan adı tehlikelidir, harf harf okunur.

- Zayıf işaretler birleşince durulur.

- Seni kendi uygulamana yönlendiren mesaj zararsızdır.

Gerçek destede mesajların yaklaşık yüzde 64'ü olta çıkıyor. Tanıdık ve kayıtlı numaradan gelenlerde bu oran yüzde 45'e iniyor, yeni numaradan gelenlerde yüzde 86'ya çıkıyor; yani gönderen tek başına cevabı vermiyor. Hitaplı mesajların olta oranı da yüzde 62 civarında, kişisel bilgi kullanılması tek başına ele vermiyor. 24 İstek'ten 11'i bağlama göre hem olta hem gerçek olabiliyor.

### Hedefli mesaj

Bahane hitaplıysa (12 Bahane'de var) ve hedefin Vitrin'inde o türden bilgi açıksa, mesaj `min(1, 0.35 × açık Vitrin sayısı)` olasılıkla hedefli olur ve `{VITRIN}` hedefin bilgisiyle dolar. Yer tutucudan sonra hiçbir zaman ek gelmez, cümleler buna göre yazıldı ("Esenyurt adresinize" yerine "{VITRIN} adresinize" gibi, adres sözcüğü eki taşır). Hedef olmayan mesajlarda Bahane'nin genel metni kullanılır.

### Akşam çekilişi

``` js
function aksamSirasi(rng, oyuncular) {
  const torba = oyuncular.flatMap(p => Array(1 + p.vitrin + p.kestirme).fill(p.id));
  rng.shuffle(torba);
  const sira = oyuncular.filter(p => p.sessizAksam >= 2).map(p => p.id);
  for (const id of torba) {
    if (sira.length >= oyuncular.length) break;
    if (sira.filter(x => x === id).length < 2) sira.push(id);
  }
  return sira.slice(0, oyuncular.length);
}
```

### Gece taraması

Taramalar rastgele değil, sabit bir sırayla gelir ve sabah duyurulur; oyuncu gündüzü buna göre planlar. Sıra: kilitsiz banka, zayıf parolalı e-posta, Vitrin'i açık ve kilitsiz sosyal medya, kilitsiz sosyal medya, zayıf parolalı banka, kilitsiz e-posta, zayıf parolalı sosyal medya. Gün `d` (0'dan sayılır) için ilk tarama `sira[d % 7]`; üçüncü günden sonra ikincisi `sira[(d + 3) % 7]`.

### Denge

Gerçek desteyle her strateji için 3.000 oyun:

| Oynayış                                       | Kazanma |
|-----------------------------------------------|---------|
| Grup birbirini koruyor, mesajları okuyor      | %96     |
| Dikkatli oynayan tek tek oyuncular            | %83     |
| Her mesajı engelle                            | %38     |
| Her mesajı engelle, görevleri kestirmeden yap | %14     |
| Her mesajı doğrula                            | %5      |
| Her şeyi kestirmeden yap                      | %0      |
| Her mesaja uy                                 | %0      |

Oyuncu sayısına göre dikkatli oyunun kazanma oranı iki kişide %79, üç kişide %84, beş kişide %79; süre 51, 58 ve 72 dakika.

## İçerik: desteler ve kartlar.json

Bütün kart metinleri tek bir dosyada, `kartlar.json` içinde. Dosyayı bir Python betiği üretiyor ve her çalışmada kontrol ediyor: kimlikler benzersiz mi, sayılar doğru mu, `{VITRIN}` hiçbir yerde ek almıyor mu, her şerit en az bir uyumlu mesajda çıkıyor mu, olta oranı hedef aralıkta mı. Metni değiştiren kişi betiği yeniden çalıştırır; kontrol geçmezse dosya yazılmaz.

| Deste          | Adet  | Ne taşır                                                                                                                                                                                       |
|----------------|-------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Gönderen       | 24    | 6 kayıtlı kurum, 5 kurum taklidi, 4 bilinmeyen, 5 kayıtlı tanıdık, 4 yeni numaralı tanıdık. Kanal (SMS, WhatsApp, Instagram, e-posta, arama, QR) ve alt satır                                  |
| Bahane         | 30    | 14'ü zayıf işaret taşır (acele, korku, fazla iyi teklif). 12'si hitaplı: hedefli ve genel iki metni var                                                                                        |
| İstek          | 24    | Kod, para, bağlantı, taklit bağlantı, bilgi, kendi uygulamana yönlendirme, zararsız. Her birinin beş satırlık bağlam tablosu ve kancası var; 2 taklit bağlantının gizli izi Doğrula ile açılır |
| Hafta temaları | 3 × 6 | İndirim Haftası, Okul Açılışı, Bayram Haftası. Seçilen tema 6 Bahane ekler                                                                                                                     |
| Görev          | 48    | 14'ü paylaşım ister. Her kartta hesap, kestirme yolu ve güvenli yolu anlatan birer cümle                                                                                                       |
| Gün            | 10    | Maaş günü, Wi-Fi arızası, fırtına, elektrik kesintisi gibi o güne özel tek kural                                                                                                               |
| Tarama         | 7     | Gecenin hedef kategorisi                                                                                                                                                                       |
| Cevap          | 3     | İkisi "açtı", biri "ulaşılamadı"                                                                                                                                                               |
| Karakter       | 5     | Yaş, meslek, semt, ilişki, yetenek, başlangıç parolaları ve Vitrin bilgileri                                                                                                                   |
| İleri deste    | 3 + 2 | Ses klonu, görüntülü arama, yazım hatasız banka taklidi; iki yeni taklit bağlantı                                                                                                              |

Ayrıca beş Altın Kural, dört kurtarma adımı ve İstanbul'dan 40 kelimelik parola havuzu (çay, vapur, lodos, erguvan, cumba...) dosyada.

Örnek bir İstek kaydı, gizli izli bağlantı:

``` json
{
  "id": "I10", "tur": "link_taklit", "uygun": "kurum", "hesap": "banka",
  "metin": "Ödeme için bağlantıya dokunun: bit.ly/odeme-24",
  "kanca": 1, "kalkan": false,
  "tablo": { "kurum_k": "olta", "kurum_t": "olta", "bilinmeyen": "olta", "tanidik_k": "olta", "tanidik_y": "olta" },
  "gizli_iz": { "gorunen": "bit.ly/odeme-24", "dogrulaninca": "ispark-odeme.net" }
}
```

Hitaplı bir Bahane:

``` json
{
  "id": "B02", "uygun": "kurum", "zayif": 1, "zayif_tur": "acele", "hitap": "semt",
  "metin_hedefli": "{VITRIN} adresinize gelen kargonuz adres eksikliği nedeniyle iade ediliyor. Bugün son gün.",
  "metin": "Kargonuz adres eksikliği nedeniyle iade ediliyor. Bugün son gün."
}
```

Kimlikler (G, B, I, K harfleriyle başlayanlar) yalnız kod içindir. Ekranda ve kural metinlerinde kartlar her zaman adıyla ya da metniyle anılır.

### Yazım kuralları

- Şerit metni 110 karakteri geçmez; telefonda üç satıra sığması için.

- `{VITRIN}` ve `{SAG}` yer tutucularından sonra ek gelmez. Türkçe ünlü uyumu yer tutucuya göre kurulamaz, cümle buna göre yazılır.

- Gerçek kurum adları yalnız kayıtlı ve doğru kanaldan gelen Gönderen'lerde geçer. Taklit adresler gerçek dolandırıcılıktaki kalıpla kurulur (kurum adı artı bir ek kelime) ama kurgusaldır; yayından önce her birinin kayıtlı bir alan adı olmadığı kontrol edilir.

- Bağlantılar tıklanamaz düz metindir, oyunda hiçbir adres açılmaz.

## Ekranlar

Oyun, oyuncunun telefonunda gerçek bir telefonun içindeymiş gibi görünür. Mesajlar SMS uygulamasındaki gibi gri balonlarla gelir, görevler bildirim baloncuğu gibi durur, karar telefonun kendi uyarı penceresi gibi açılır, sabah ve gece kilit ekranında geçer. Bütün ekranlar ve kartlar [tasarım tuvalinde](https://claude.ai/artifact/DVouyW2iRjijPjctkpjrzg).

### Koda geçerken

- Tasarımlar 390 × 844 px ekrana göre çizildi. Kenarlardaki çerçeve, üstteki saat ve pil satırı, kameranın siyah alanı yalnız sunum için; tarayıcıdaki oyun bunları çizmez, telefonun kendisi gösterir. Kod üst ve alt güvenli alanı `env(safe-area-inset-top)` ve `env(safe-area-inset-bottom)` ile bırakmalı.

- Tasarımda kameranın siyah alanında görünen endeks ve gün bilgisi, web'den o alana yazılamadığı için ekranın en üstünde aynı görünümde siyah bir hap olarak yapılır.

- Telefonun kendi parçalarına benzeyen ekranlar (mesaj, görevler, kilit ekranı, uyarı penceresi) Inter ile, oyunun kendine ait ekranları (lobi, Hafta Fişi) Fraunces ve IBM Plex Sans ile yazılır.

- Klavye çizimi yalnız görsel. Kodda gerçek klavye açılmaz; o alan ilk tahmin çubuğunu ve dekor klavyeyi gösteren sabit bir paneldir.

### Ekran ekran

| Ekran         | Telefondaki karşılığı          | Ne var                                                                                                                                                                                                                                                                                                                                                                                                                |
|---------------|--------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Lobi          | Oyunun kendi ekranı            | Büyük oda kodu ve QR, oturma sırasına göre sürüklenen oyuncu listesi (her satırda "Sağındaki: …"), tam oyun ya da ders modu, Oyunu başlat                                                                                                                                                                                                                                                                             |
| Sabah         | Kilit ekranı                   | Büyük saat (oyun saati 08:00) ve "Çarşamba · Gün 3". Altında endeks halkası, görev sayısı ve gecenin tarama sayısı küçük kutucuklarda. Gün kartı, tarama duyurusu ve taramaya açık hesap uyarısı bildirim olarak gelir. "Kilidi aç" gündüzü başlatır                                                                                                                                                                  |
| Gündüz        | Görevler ekranı                | Renkli duvar kâğıdı, "Görevler" başlığı, kalan Zaman jetonları ve görev ilerleme çubuğu. Görevler bildirim baloncuğu gibi ama mesajla karışmaz: bayrak ikonu, "GÖREV · BANKA" etiketi, Kestirme ve Güvenli butonları. Biten görev tikli ve üstü çizili. Altta dört eylem (Kilit tak, Parola koy, Kelime çek, Yardım et) ve üç hesap, uygulama ikonu olarak; kilit durumu ikonun köşesindeki rozette. En sağda Hazırım |
| Gelen mesaj   | SMS uygulaması                 | Gönderen sohbetin başlığıdır: avatar, ad, numara ve kayıtlı olup olmadığı. Bahane ve İstek iki gri balon. Klavyenin üstündeki öneri çubuğu ilk tahmindir: "Olta" ve "Gerçek"                                                                                                                                                                                                                                          |
| Masa görünümü | Aynı sohbet, diğer oyuncularda | Mesaj sesli okunduktan sonra aynı balonlar görünür, klavyenin yerinde tartışma sayacı durur. Hedefli mesajda balonlar gelmez, "Sessiz, 20 saniye" yazar. Ayrıca çizilmedi, mesaj ekranının dilini kullanır                                                                                                                                                                                                            |
| Cevap ekranı  | Gelen arama                    | "Sor" denince sağdaki oyuncunun telefonunda arama ekranı açılır: gönderen şeridine bakıp "Ben yazdım" ya da "Ben yazmadım". Ayrıca çizilmedi                                                                                                                                                                                                                                                                          |
| Karar         | Sistem uyarı penceresi         | Sohbet kararır, ortada uyarı açılır: sayaç halkası, "Bu mesajla ne yapacaksın?", üç seçenek alt alta. Uy kırmızı, Doğrula mavi, Engelle ve bildir siyah; her birinin altında küçük bir sonuç satırı ve kalan bildir jetonu                                                                                                                                                                                            |
| Mercek        | Sohbet ve alttan açılan panel  | Balonların üstünde kırmızı katman ve lila sahte harfler. Butona basılı tutunca kalkar, mesaja OLTA ya da GERÇEK damgası basılır, ipuçlarının altı kırmızıyla çizilir. Alttaki panelde Altın Kural ve sonuç satırları. Basılı tutamayan oyuncu için "merceği aç" bağlantısı                                                                                                                                            |
| Gece          | Gece kilit ekranı              | Koyu duvar kâğıdı, büyük saat, endeksin eski ve yeni değeri ile 12 kutuluk çubuk. Tarama sonucu, ele geçirilen hesap ve endeks kaybı bildirim olarak gelir                                                                                                                                                                                                                                                            |
| Hafta Fişi    | Oyunun kendi ekranı            | Fiş görünümünde sonuç, grup sayıları, oyuncunun gün gün ilk tahmin isabeti ve en çok yanıldığı mesaj türü                                                                                                                                                                                                                                                                                                             |
| Masa ekranı   | Projeksiyon                    | Endeks, gün, görev, sayaç ve herkese açık mesajlar. Ayrıca çizilmedi                                                                                                                                                                                                                                                                                                                                                  |

Ekranlar arası geçişi ev sahibinin evre değişimi tetikler. Oyuncu hiçbir zaman "şimdi ne yapacağım" diye kalmamalı: her ekranın üstündeki siyah hapta evre ve kalan süre yazar.

### Kişisel kartlar

Her karakterin kartı bir sosyal medya profili gibi tasarlandı ve oyunda karakterin kendi ekranında da aynı görünür.

- Üstte kullanıcı adı (nermin.teyze gibi), çizim profil fotoğrafı, yaş, hesap ve Vitrin sayısı.

- Ad, meslek, semt ve diğer karakterlerle ilişkisi.

- Yetenek sabitlenmiş gönderi gibi en üstte, "playtest'te ayarlanacak" notuyla.

- Vitrin, öne çıkan hikâyeler gibi kilitli yuvarlaklar: semt, okul, iş yeri, doğum günü, evcil hayvan, takım. Paylaşan oyuncunun yuvarlağı açılır.

- Hesaplar ve şifreler gönderi ızgarası gibi üç kutuda: e-posta, banka, sosyal medya; her birinde parola gücü çubuğu ve parola kelimeleri. Zayıf parolaların çoğu bilerek Vitrin'deki bilgilerden yapıldı (Nermin Teyze'nin e-postası kedisinin adı "pamuk"); oyuncu bunu kendi kartında fark etsin diye.

### Renkler

| Ad                      | Değer                        | Nerede                               |
|-------------------------|------------------------------|--------------------------------------|
| Mürekkep                | \#2B2A28                     | Yazı, koyu butonlar                  |
| Kâğıt                   | \#F4EDE1                     | Oyunun kendi ekranları               |
| Olta kırmızısı          | \#C8283A                     | Uy, uyarılar, mercek katmanı         |
| Doğrula mavisi          | \#007AFF                     | Doğrula, bağlantılar                 |
| Gerçek yeşili           | \#1F6A3A                     | Güvenli yol, doğru tahmin            |
| Lila                    | \#B9A9D0                     | Mercekteki sahte harfler, oyun ikonu |
| Hardal                  | \#E9C46A                     | Zaman jetonu, görev bayrağı          |
| Gönderen, Bahane, İstek | \#BBD0DA, \#F0DC9E, \#E9C3B5 | Basılı kartlardaki şerit renkleri    |

## Teknik mimari

### Yığın

- TypeScript, Vite ve Preact. Oyun birkaç ekran ve bir kural motorundan ibaret; büyük bir çerçeveye gerek yok, paket 300 KB'nin altında kalmalı.

- PWA: manifest ve servis çalışanı ile ana ekrana eklenebilir, görseller ve fontlar önbellekte. Oyun ağ ister, çevrimdışı çalışmaz.

- Gerçek zamanlı iletişim için bir yayın kanalı servisi. Önerim Supabase Realtime'ın broadcast kanalları: oyun için veritabanı gerekmiyor, araştırma kaydı için aynı projenin Postgres'i kullanılabilir. Alternatifler Firebase Realtime Database ya da Cloudflare üzerinde küçük bir WebSocket odası; kural motoru servisten bağımsız yazıldığı için değiştirmek kolay.

- Fontlar Fraunces ve IBM Plex Sans, yalnız latin ve latin-ext alt kümeleri, kendi sunucumuzdan.

### Katmanlar

    src/
      motor/       kural motoru: saf TypeScript, DOM ve ağ yok
        durum.ts     GameState tipleri
        eylem.ts     eylem tipleri ve doğrulama
        uygula.ts    (durum, eylem, rng) -> yeni durum
        mesaj.ts     mesaj üretici ve hüküm
        rng.ts       tohumlu üreteç
      ag/          kanal bağlantısı, ev sahibi ve misafir rolleri
      ekran/       Preact ekranları
      veri/        kartlar.json

Motor saf olduğu için Python simülasyonunun yaptığı her şeyi kendisi de yapabilmeli: CI'da 1.000 oyunluk bir simülasyon çalışır ve stratejilerin kazanma oranları Python sonuçlarından 3 puandan fazla saparsa derleme kırılır.

### Hakem ve senkronizasyon

Kural motoru ev sahibinin telefonunda çalışır. Misafirler yalnız eylem gönderir; ev sahibi eylemi doğrular, uygular, durumun `surum` sayısını artırır ve yayınlar. Aynı sürüme iki eylem gelirse ilki geçer, ikincisi reddedilir ve misafir güncel durumu alır.

- Herkese açık durum odanın ortak kanalından gider: endeks, gün, evre, sayaç, hesap durumları, açılan mesajlar.

- Kişisel durum oyuncuya özel kanaldan gider: parola kelimeleri, kelime kartları, hedefli mesajın metni. Ortak kanalı dinleyen biri başkasının gizli bilgisini göremez.

- Sayaçlar süre değil bitiş anı olarak gönderilir. Her telefon katıldığında ev sahibiyle saat farkını ölçer ve kalan süreyi kendisi hesaplar, böylece bütün sayaçlar aynı anda biter.

- Ev sahibinin ekranı kapanırsa tarayıcı JavaScript'i durdurur. Bunun için oyun süresince Screen Wake Lock API ile ekran açık tutulur ve lobide "Bu telefon masada açık kalsın" uyarısı çıkar.

### Durum modeli

``` ts
type Evre = 'lobi' | 'kurulum' | 'sabah' | 'gunduz' | 'aksam' | 'gece' | 'bitis';
type Hesap = { tur: 'eposta' | 'banka' | 'sosyal'; parola: 0 | 1 | 2 | 3; kilit: boolean; dustu: boolean };
type Oyuncu = {
  id: string; ad: string; koltuk: number; karakter: string;
  hesaplar: Hesap[]; vitrin: string[]; kestirme: number;
  yarinEksik: number; sessizAksam: number; bagli: boolean;
};
type Mesaj = {
  hedef: string; gonderen: string; bahane: string; istek: string;
  hedefli: boolean; ilkTahmin?: 'olta' | 'gercek'; karar?: 'uy' | 'dogrula' | 'engelle';
  olta: boolean; evre: 'kur' | 'tahmin' | 'tartisma' | 'karar' | 'mercek' | 'sonuc';
};
type GameState = {
  oda: string; tohum: number; surum: number; mod: 'tam' | 'ders'; tema?: string;
  gun: number; evre: Evre; sayacBitis?: number;
  endeks: number; gorev: number; gorevHedefi: number;
  oyuncular: Oyuncu[]; aksamSirasi: string[]; aktifMesaj?: Mesaj;
  bildirJetonu: number; taramalar: string[]; destePozisyonlari: Record<string, number>;
  kayit: Eylem[];
};
```

Kişisel alanlar (kelime kartları, parola kelimeleri) bu nesnenin dışında, ev sahibinde ayrı bir haritada tutulur ve yalnız sahibine gider.

### Eylemler

`katil`, `koltukDiz`, `karakterSec`, `basla`, `gorevYap {yol: 'guvenli' | 'kestirme'}`, `paylas`, `gorevDegistir`, `kelimeCek`, `parolaKoy {hesap, kelimeyle}`, `kilitTak {hesap}`, `yardimEt {oyuncu, hesap, tur}`, `kurtar {hesap}`, `hazirim`, `sesliOkudum`, `ilkTahmin {deger}`, `sor`, `cevapVer {benYazdim}`, `karar {deger}`, `mercekAc`, `evreIlerlet` (yalnız ev sahibi).

Her eylem `{oyuncu, surum, zaman}` taşır. Motor geçersiz eylemi (yanlış evre, yetersiz Zaman, sırası olmayan oyuncu) sessizce reddeder ve misafirin ekranı güncel duruma döner.

### Bağlantı kopması

- Oyuncu kimliği ve katılım anahtarı telefonun yerel deposunda durur. Sayfa yenilenir ya da ağ gidip gelirse aynı koltuğa geri döner ve ev sahibi tam durumu yeniden yollar.

- Bağlantısı kopan oyuncunun sırası gelirse sayaç işler; süre biterse mesaj için "Doğrula" seçilmiş sayılır, gündüz de "Hazırım" demiş sayılır. Kimse kopan biri yüzünden beklemez.

- Ev sahibi her evre sonunda tam durumun anlık görüntüsünü sunucuya yazar. Ev sahibi 30 saniyeden uzun koparsa koltuk sırasındaki bir sonraki oyuncu hakemliği devralır ve oyun son evrenin başından sürer.

## Araştırma kaydı, KVKK ve erişilebilirlik

### Araştırma kaydı

Oyunun konferans çalışmasına veri vermesi için her mesaj bir satır olarak kaydedilir. Kayıt yalnız ev sahibi "araştırma oturumu" seçtiğinde ve masadaki herkes onay verdiğinde açılır.

| Alan                  | Örnek                   |
|-----------------------|-------------------------|
| Oturum ve oyuncu kodu | rastgele, ad yok        |
| Gün ve mesaj sırası   | 3\. gün, 2. mesaj       |
| Şerit kimlikleri      | Gönderen, Bahane, İstek |
| Hedefli mi, olta mı   | evet / hayır            |
| İlk tahmin ve karar   | olta, Doğrula           |
| Karar süresi          | 18 saniye               |
| Sor kullanıldı mı     | evet, ulaşıldı          |

Oyun düzeyinde oyuncu sayısı, mod, sonuç ve endeksin gün gün seyri tutulur. Ad, ses, serbest metin, konum ve IP adresi kaydedilmez. İlk tahminin günden güne isabeti öğrenmenin doğrudan ölçüsü olduğu için ayrıca isteğe bağlı bir ön test ve son test var: oyundan önce ve sonra, oyunda geçmeyen altışar mesaj için "olta mı, gerçek mi".

### KVKK

- Veri anonim kodla tutulsa da oyun bir kişinin kararlarını kaydettiği için 6698 sayılı Kanun kapsamında düşünülmeli. Kayıttan önce bir aydınlatma metni ve açık rıza ekranı gösterilir: veri sorumlusu, amaç, saklama süresi, silme isteğinin nasıl yapılacağı.

- Rıza vermeyen oyuncu oyunu aynen oynar, yalnız onun satırları yazılmaz.

- Oyun 15 yaş ve üstü için. 18 yaşından küçük katılımcılarla araştırma oturumu ancak veli onayıyla açılır; okulda kullanımda kayıt varsayılan olarak kapalı.

- Sunucu Türkiye dışındaysa bu durum aydınlatma metninde ayrıca yazılmalı. Yurt dışına aktarım ve etik kurul şartları için İTÜ etik kurulu ve hukuk birimine danışılmalı; bu bölüm hukuki görüş değildir.

### Erişilebilirlik

- Renk hiçbir zaman tek başına anlam taşımaz; her karar butonunda ikon ve yazı da var. Doğrula'nın rengi yeşilden maviye alındı: renk körlüğü testinde kırmızı-yeşil ayrımı protanopide ΔE 13'te kalıyordu, maviyle 47'ye çıktı.

- Gövde yazısı en az 16 px, şerit metni 17 px. Ayarlardan yüzde 130'a kadar büyütülebilir; oyuncular arasında Nermin Teyze yaşında insanlar da olacak.

- Sayaçlar ayarlanabilir: erişilebilirlik ayarında bütün süreler 1,5 katına çıkar.

- Ekran okuyucuda şeritler Gönderen, Bahane, İstek sırasıyla okunur. Merceği basılı tutmak yerine bir "Merceği aç" butonu da var.

- Hareket azaltma tercihi açık olan telefonda animasyonlar kısa geçişlere döner.

### Türkçe ekler

Tasarım testinde "-'dan" ekini düz ekleyen bir yaklaşım 24 değerin 19'unda yanlış çıktı. Bu yüzden ne kart metinlerinde ne sistem yazılarında değişken bir ada ek eklenmez. "Elif'in sırası" yerine "Sıra sende, Elif", "Mert'ten mesaj" yerine "Mesaj geldi: Mert" gibi kalıplar kullanılır.

## MVP, yol haritası ve test planı

### MVP

İlk dijital sürüm masadaki bir playtest'i taşıyacak kadar olmalı, fazlası değil.

- Var: 2-5 oyuncu, tam mod ve ders modu, beş karakter, temel desteler, ev sahibi hakemliği, yeniden bağlanma, Hafta Fişi.

- Yok: hafta temaları, ileri deste, masa ekranı, araştırma kaydı, ön test ve son test. Bunlar ikinci aşamada.

### Yol haritası

| Aşama           | İş                                                    | Bitti sayılır                                       |
|-----------------|-------------------------------------------------------|-----------------------------------------------------|
| 1\. ve 2. hafta | Kural motoru TypeScript'e, kartlar.json'un yüklenmesi | Motor simülasyonu Python sonuçlarıyla 3 puan içinde |
| 3\. hafta       | Kanal, lobi, oda kodu, koltuk dizme                   | 5 telefon aynı odada, kopan telefon geri dönüyor    |
| 4\. ve 5. hafta | Bütün ekranlar                                        | Bir tam oyun baştan sona telefonlarla oynanıyor     |
| 6\. hafta       | İlk playtest                                          | Gözlem formları ve kayıtlar elde                    |
| 7\. hafta       | Ayar: karakterler, şehir payı, hedefli olasılığı      | İkinci playtest'te kazanma oranı yüzde 60-85 arası  |
| 8\. ve 9. hafta | Araştırma kaydı, rıza ekranı, masa ekranı, temalar    | Etik kurula sunulabilir sürüm                       |

### Test planı

Otomatik testler:

- Motor birim testleri, her eylem ve her geçersiz eylem için.

- Aynı tohum ve aynı eylem listesi her seferinde aynı oyunu veriyor mu.

- Simülasyon karşılaştırması: strateji kazanma oranları Python'dan 3 puandan fazla sapmıyor mu.

- kartlar.json doğrulayıcısı: sayılar, uyumluluk, olta oranı, ek kuralı.

Cihaz testleri:

- iOS Safari 16 ve üstü, Android Chrome 110 ve üstü, en az bir düşük donanımlı Android.

- Okul ya da kampüs Wi-Fi'ında: bazı kurumsal ağlar WebSocket bağlantılarını kesiyor, bu erken görülmeli.

- Ev sahibinin telefonu kilitlenirse, arama gelirse, sekme değişirse ne oluyor.

Playtest'ler:

- İlk playtest dört kişiyle, tam mod. Bir gözlemci hangi kuralın sorulduğunu, ölü zamanı ve kimin konuşmadığını not alır.

- İkinci playtest bir sınıfta, ders modu, ön test ve son testle.

- Bakılacak sayılar: oyun süresi, kazanma, ilk tahmin isabetinin birinci günden son güne değişimi, her mesajı engelleme davranışı ortaya çıkıyor mu, kestirme oranı, hiç mesaj almayan oyuncu var mı.

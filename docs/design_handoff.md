# Oltaya Gelme! geliştirici paketi

Oltaya Gelme!, siber güvenlik öğreten işbirlikçi bir ciddi oyun. 2-5 kişi aynı masada oturuyor, herkes kendi telefonundan tarayıcıyla oynuyor. Beş oyun günü boyunca oyuncular görev yapıyor, akşamları telefonlarına gelen mesajlara uyuyor, doğruluyor ya da engelleyip bildiriyor. Bazı mesajlar olta (dolandırıcılık), bazıları gerçek. Grup ya birlikte kazanıyor ya birlikte kaybediyor.

Bu pakette oyunu kodlamak için gereken her şey var: kurallar, algoritmalar, bütün kart metinleri, çalışan bir referans kural motoru ve ekran tasarımları.

## İçindekiler

```
GDD.md                      Oyunun tasarım belgesi. Önce bunu oku.
belgeler/
  GDD_Oltaya_Gelme.pdf      Aynı belgenin PDF hali
  oyun_akisi.png            Evre akışı diyagramı
veri/
  kartlar.json              Bütün kart metinleri ve oyun sabitleri (169 kart)
  build_cards.py            kartlar.json'u üreten ve kontrol eden betik
referans/
  sim.py                    Kuralların çalışan Python hali (simülasyon)
tasarim/
  ekranlar/                 Ekran ve kart tasarımları, 2x PNG
  kaynak/                   Tasarım tuvalinin kaynak dosyaları
  tasarim_tokenlari.json    Renkler, yazı tipleri, ölçüler
```

## Nereden başlamalı

1. `GDD.md` dosyasında şu bölümler işini doğrudan ilgilendiriyor: Oturum modeli, Kurallar (v0.3), Mekanikler ve algoritmalar, Ekranlar, Teknik mimari. Mesaj üretici, hüküm fonksiyonu ve akşam çekilişi orada kod olarak da yazılı.
2. `referans/sim.py` kuralların bugün çalışan tek uygulaması. Oyunun TypeScript kural motorunu buna bakarak yazarsan iki tarafın sonuçlarını karşılaştırabilirsin. GDD'deki hedef şu: aynı stratejilerle 1.000 oyunda kazanma oranları Python'dakinden 3 puandan fazla sapmasın. Çalıştırmak için `cd referans && python3 sim.py`; sonuçları `sonuclar.json` dosyasına yazar. Simülasyon oyuncuların kararlarını olasılıkla taklit ediyor ve ekran mantığı içermiyor. Zaman ekonomisi, torba, gece taraması, endeks hesabı ve mesaj hükmü ise oyundaki kurallarla aynı; GDD ile çeliştiği bir yer görürsen GDD geçerli.
3. `veri/kartlar.json` oyunun bütün içeriği. Kart metnini değiştirmek gerekirse `build_cards.py` içinden değiştirip `python3 build_cards.py` çalıştırmak yeterli; betik sayıları, olta oranını ve Türkçe ek kuralını kontrol ediyor, kontrol geçmezse dosyayı yazmıyor.
4. `tasarim/ekranlar` içindeki PNG'ler görsel referans. Renk ve ölçüleri `tasarim_tokenlari.json` dosyasından al.

## kartlar.json kısaca

| Alan | Ne var |
|---|---|
| `gonderen` | 24 gönderen. `sinif` (kurum_k, kurum_t, bilinmeyen, tanidik_k, tanidik_y), `kanal`, `ad`, `alt`, `uygun`, `zayif` |
| `bahane` | 30 bahane. `zayif` (0/1), `hitap` (Vitrin türü ya da null), `metin_hedefli` ve `metin` |
| `istek` | 24 istek. `tur`, `kanca`, `tablo` (gönderen sınıfına göre olta / gercek / say), varsa `gizli_iz` |
| `temalar` | 3 hafta teması, her biri 6 ek bahane |
| `gorev` | 48 görev. `hesap`, `paylasim` (Vitrin türü ya da null), `kestirme`, `guvenli` |
| `gun`, `tarama`, `cevap` | Gün kartları, gece taramaları, cevap kartları |
| `karakter` | 5 karakter: yetenek, başlangıç parolaları, Vitrin bilgileri |
| `sayilar` | Bütün oyun sabitleri: başlangıç endeksi, Zaman, maliyetler, süreler |
| `ileri_deste` | İleri seviye için ek gönderen ve istekler |

Mesajın olta olup olmadığı şöyle hesaplanıyor:

```js
const r = istek.tablo[gonderen.sinif];   // 'olta' | 'gercek' | 'say'
const olta = r === 'say' ? gonderen.zayif + bahane.zayif + istek.kanca >= 2 : r === 'olta';
```

`{SAG}` yer tutucusu hedefin sağında oturan oyuncunun adıyla, `{VITRIN}` hedefin Vitrin bilgisiyle doluyor. İkisinin arkasına hiçbir zaman ek gelmiyor; arayüz metinlerinde de bir ada ek eklenmemeli ("Elif'in sırası" değil, "Sıra sende, Elif").

## Tasarım hakkında

- Ekranlar 390 × 844 px'e göre çizildi ve gerçek bir telefonun içindeymiş gibi görünüyor: mesaj SMS uygulaması gibi, görevler bildirim baloncuğu gibi, karar sistem uyarı penceresi gibi, sabah ve gece kilit ekranı.
- PNG'lerdeki telefon çerçevesi, saat ve pil satırı, kamera alanı yalnız sunum için. Bunlar kodda çizilmeyecek; telefonun kendisi gösteriyor. Üst ve alt güvenli alanı `env(safe-area-inset-*)` ile bırak.
- Kamera alanındaki "Endeks 7 · Gün 3" bilgisi web'den oraya yazılamadığı için ekranın en üstünde aynı görünümde siyah bir hap olarak yapılacak.
- Mesaj ekranındaki klavye dekor. Gerçek klavye açılmayacak; o alan ilk tahmin çubuğunu ("Olta" / "Gerçek") ve klavye görselini taşıyan sabit bir panel.
- Mercek ekranında kırmızı katman basılı tutunca kalkıyor (`06a` kapalı, `06b` açık hali). Basılı tutamayanlar için bir de "merceği aç" bağlantısı var.
- `kaynak/` içindeki dosyalar tasarım aracının kendi biçiminde (`<x-dc>`, `{{ }}` gibi şablon sözdizimi var). Doğrudan tarayıcıda açmak için değil; CSS değerlerini, boşlukları ve SVG ikonları kopyalamak için duruyorlar.
- Henüz çizilmeyen ekranlar: diğer oyuncuların masa görünümü, "Sor" denince açılan cevap ekranı (gelen arama gibi tasarlanacak) ve projeksiyon için masa ekranı. GDD'de ne içereceklerini yazdım; mevcut ekranların dilini kullanacaklar.

## Teknik kararlar (GDD'nin Teknik mimari bölümünde ayrıntılı)

- TypeScript, Vite, Preact; PWA. Paket 300 KB'nin altında.
- Kural motoru saf TypeScript, DOM'a ve ağa dokunmuyor: `(durum, eylem, rng) -> yeni durum`.
- Hakem odayı kuran telefon. Misafirler yalnız eylem gönderiyor, ev sahibi doğrulayıp yayınlıyor.
- Bütün rastgelelik odanın tohumuyla başlatılan tek bir üreteçten (mulberry32). Aynı tohum ve aynı eylemler aynı oyunu veriyor.
- Gerçek zamanlı iletişim için öneri Supabase Realtime broadcast; Firebase ya da küçük bir WebSocket odası da olur. Motor servisten bağımsız yazıldığı için değiştirmek kolay.
- Gizli bilgi (parola kelimeleri, kelime kartları, hedefli mesaj metni) oyuncuya özel kanaldan gidiyor, ortak kanaldan değil.
- Ev sahibinin ekranı kapanmasın diye Screen Wake Lock API.

## Henüz kesinleşmeyenler

- Karakter yetenekleri taslak, ilk playtest'te ayarlanacak.
- Gerçek zamanlı servis seçimi geliştiriciye bırakıldı.
- Araştırma kaydı ve KVKK rıza ekranı MVP'de yok, ikinci aşamada.
- Kartlardaki taklit alan adları kurgusal. Yayından önce her birinin gerçekte kayıtlı olmadığı kontrol edilecek.

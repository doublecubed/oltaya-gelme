

| Madde | Nasıldı? (Mevcut Durum) | Nasıl Olmalı? (İstenen Değişiklik) |
| :---- | :---- | :---- |
| **1\. Görseller ve İkonlar** | Karakterlerde ve vitrinde fotoğraf veya ikon bulunmuyor. | Hem karakterlere hem de vitrin alanına uygun fotoğraflar ve ikonlar eklenmeli. |
| **2\. Hassas Veri Üretimi** | IBAN, T.C. kimlik no veya doğrulama kodları sabit ya da gerçekçi formatta duruyor olabilir. | Sistem bu verileri (varsa/isteniyorsa) rastgele üretmeli (random generate); ancak üretilen değerler kesinlikle gerçek bir hesabı veya kodu yansıtmamalı (sahte/geçersiz algoritmalı olmalı). |
| **3\. İsim \- Mesaj Uyumu** | Gönderici isimleri ile mesaj içerikleri arasında bir tutarlılık kontrolü yok. | Mesaj içerikleri ve gönderici isimleri birbiriyle uyumlu olmalı. (Opsiyonel Ek Mekanik: İsim ve mesaj uyumsuzsa bu durum oyuncunun "olta/dolandırıcılık" yakalaması için bir ipucu/mekanik olarak kurgulanabilir.) |
| **4\. İlk Tahmin Sonrası Ekran** | İlk tahminden sonra gelen geçiş/sonuç ekranı her zaman kırmızı renkte açılıyor. | Renk yerine ekrana büyük bir **mercek** görseli gelmeli ve üzerinde **"Öğrenmek için tıkla"** yazmalı. Oyuncu bu merceğe tıkladığında oyun akışı devam etmeli. |
| **5\. Renk Kodlaması** | Kırmızı ve yeşil renkler arayüzde rastgele kullanılıyor, anlam karmaşası yaratıyor. | Renkler sabit bir anlama oturmalı (**Kırmızı \= Olta**, **Yeşil \= Gerçek**). Butonlar buna göre sabitlenmeli: **Uy:** Yeşil, **Doğrula:** Gri, **Engelle ve Bildir:** Kırmızı olmalı. |
| **6\. Mesaj Okuma ve Paylaşım Görünümü** | İlk mesaj geldiğinde tahmin yapılmadan okunabiliyor ve başkasına gelen mesajlar herkese açıldığında bizim kendi ekranımızmış gibi görünüyor (kafa karıştırıcı). | İlk mesaj geldiğinde tahmin yapılana kadar okunamamalı (zaten tahmin sonrası herkese açılıyor). Ayrıca başkasına gelen mesaj herkese açıldığında kendi mesaj ekranımız gibi görünmemeli; karşı taraf **ekran yayını açmış veya ekran görüntüsü (SS) atmış gibi** farklı bir çerçeve/tasarımla sunulmalı. |
| **7\. İlk Tahmin Arayüzü** | Tahmin seçenekleri klavyede önerilen kelimeler (predictive text) gibi çıkıyor, bu da kafa karıştırıyor. | Tahmin seçenekleri klavye önerisi olarak değil; mesajın hemen altında **buton** olarak veya ekranda **pop-up** şeklinde çıkmalı. |
| **8\. Mesaj Arayüzü Buton Hizalaması** | Mesaj arayüzündeki **"Boşluk"** ve **"Gönder"** butonları küçük kaldığı ve içlerindeki yazılar büyük olduğu için metinler ortalanmış görünmüyor, sağa/sola kayıyor. | Bu iki butonun boyutları artırılmalı veya yazı puntoları butonlara sığacak şekilde küçültülerek metinler butonların tam ortasına (merkeze) hizalanmalı. |

**ALDIĞIMIZ NOTLAR DRAFT**  
Merhhava onur   
Sucuklar onur

PROBLEMATİK  
1- Karakterlere ve vitrine fotolar/iconlar koyalım.  
2- İban, TC (isterse/varsa) ve kodları random generate koyalım ama gerçek bir kodu yansıtmamalı.   
3- Mesajlar ve isimler birbiriyle uyumlu olsun. (Ek: uyumlu değilse olta çıkabilir gibi bir mekanik ekleyebiliriz)  
4- İlk tahminden sonra gelen ekran hep kırmızı, bu değişmeli: Ekrana kocaman bir mercek gelsin ve üstünde “Öğrenmek için tıkla” yazsın. Ona tıkladığımızda devam etsin.  
5- Kırmızı ve yeşil renkler rastgele kullanılıyor. Kırmızı hep oltada, yeşil hep gerçekte kalsın. Bunun için:  
uy yeşil  
doğrula gri  
engelle ve bildir kırmızı olsun  
6- İlk mesaj geldiğinde tahmin edene kadar okumasın, zaten tahmin ettikten sonra herkesin ekranında gözüküyor. \-\> Başkasına gelen mesaj herkese açıldığında da kendi ekranımız gibi okumayalım. Bize yayın açmış veya ss atmış gibi bir şekilde görelim, bu hali kafa karıştırıcı.  
7- İlk tahmin ekranında buton olarak mesajın altında veya pop-up olarak çıkabilir. Klavyede önerilen olarak çıkmasın, bu da kafa karıştırıcı.

Mesaj arayüzünde boşluk ve gönder yazıları ortalanmış gözükmüyor. Bu iki buton küçük yazılar büyük olduğu için kayıyor. 
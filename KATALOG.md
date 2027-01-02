# Carmezat araç kataloğu — veri şeması 1

Türkiye pazarına özel otomobil kataloğu, `index.html` içindeki
`CM_CATALOGUE_DATA_START` / `CM_CATALOGUE_DATA_END` işaretleri arasında tutulur.
Bir kayıt **tek bir model yılına** ve mevcut seçim akışındaki tek bir kombinasyona
karşılık gelir. Otomatik yıl aralığı çoğaltma artık kullanılmaz.

## Kapsam (02.01.2027)

- 1807 farklı seçilebilir kombinasyon; 40 marka, 188 marka/model çifti.
- Otomobil marka menüsü 99 marka etiketi içerir; bunların yalnızca 40 tanesinde seçilebilir model-yıl kaydı vardır.
- 201 eski pilot kayıt işlevsel alanları değişmeden korunuyor. `legacy` olarak
  işaretlendiler: her satırın model yılı ve teknik bilgisi yeniden doğrulanmamıştır.
  Önceki verinin geçmişi: commit 99c05477d5f20e9065cea93f7c1e4916208ebefd.
- 1606 kaynakla doğrulanan kayıt: 362 Fiat marka odaklı yeni kayıt (parti 02–03) ve önceki 1244 kayıt. Önceki 1244: 43 Fiat marka odaklı yeni kayıt ve önceki 1201 kayıt. Önceki 1201: önceki 790 doğrulanmış kayıt, 343 yeni kombinasyon ve 68 aynı teknik değerli yeniden doğrulanan pilot kayıt. Önceki 790: 550 doğrulanmış kayıt, 211 yeni popüler model kombinasyonu ve 29 aynı teknik değerli yeniden doğrulanan pilot kayıt. Önceki 550: 451 doğrulanmış kayıt, 97 yeni kombinasyon ve 2 yeniden doğrulanan Chery pilot kaydı. Önceki 451: önceki 329 doğrulanmış kombinasyon, 121 yeni kombinasyon ve 1 yeniden doğrulanan BMW pilot kaydı. Önceki 329, 244 doğrulanmış kombinasyon ve 85 yeni 2024 model yılı eklemesidir. Önceki 244, 142 doğrulanmış kombinasyon ve 102 üçüncü grup kaydıdır.
  Önceki 142 kayıt: önceki 67 kayıt (37 ilk doğrulama ve 30 VW eklemesi) ile yeni 75 doğrulama; eski 37 kayıt ( 2024 Megane Sedan (7), 2025 Golf (5), 2024 C-HR (3), 2025 Polo (4), 2025 T-Cross (4), 2025 T-Roc (3), 2024 Corolla Cross (5), 2024 Yaris Cross (4), 2024 Yaris (2)) ve 30 Volkswagen 2025 model yılı kaydı (Taigo 6, Tiguan 5, Tayron 6, Passat 7, Golf GTI 1, Golf R 1, Touareg 2, ID.4 1, ID.7 1).
  Son 75 doğrulama: Fiat Egea / Egea Cross (29), Renault (30) ve Hyundai (16). Bunların 66'sı yeni, 9'u eski Fiat satırlarının teknik alanlarına dokunulmadan doğrulanmasıdır.
  Her kayıtta Türkiye'ye ait model yılı fiyat listesi ve teknik doküman adresleri
  bulunur. `verified` işareti yapı denetimini ve editörün kaynak kontrolünü ifade
  eder; otomatik dış doğruluk garantisi değildir.
- Halen kapsamlı Türkiye kataloğu değildir. Eksik kombinasyonlar türetilmez.
  DSG ve EDC gibi otomatik sürüş sağlayan şanzımanlar mevcut UI uyumu için
  Otomatik kategorisine dahildir. eTSI mild hybrid, Hibrit olarak sınıflandırılır.
- Kasa türü aynı seçim zincirinde çakışırsa otomatik birleştirme yapılmaz:
  kasa seçimi eklenmeden o kombinasyonların ayrıştırılması mümkün değildir.

## Yetkili veri aktarımı

Node.js (18+) ile, depo kökünde:

```bash
node scripts/catalogue.mjs audit
node --test scripts/catalogue.test.mjs
node scripts/catalogue.mjs export ./carmezat-katalog-yedek.json
node scripts/catalogue.mjs import ./yeni-veriler.json
node scripts/catalogue.mjs import ./yeni-veriler.json --write
node --test scripts/catalogue.test.mjs
```

İçe aktarma varsayılan olarak yalnızca denetim yapar; `--write` açıkça verilirse
yeni benzersiz kayıtları ekler. Var olan kombinasyonun teknik değerlerinde
çakışma varsa hiçbir kayıt yazılmaz. Yanlış tarih, boş alan, bilinmeyen marka,
eksik kaynak ve geçersiz teknik değerler reddedilir. Dışa aktarım mevcut dosyayı
ezmez. Eski kayıtlardaki düzeltmeler kaynak kontrolüyle, ayrı bir değişiklik
olarak yapılmalıdır (kasıtlı olarak otomatik üzerine yazma yapılmaz).

JSON üst düzeyi: `{"schemaVersion":1,"market":"TR","vehicles":[...]}`.
Kayıt alanları: brand, year, model, fuel, engine, trans, pack, cc, hp, body,
drive, sourceStatus, sources. year dört haneli model yılı (metin); cc tam sayı
veya elektriklide null; hp tam sayı; sources https kaynak URL listesi.

Kaynak adresi varlığı veri lisansı yerine geçmez. Yeni kayıtlar yalnızca
Türkiye pazarında tam eşleşmesi doğrulanmış ve Carmezat'ın kullanım/yayın hakkı
olan verilerden oluşturulmalıdır. Araç seçimi sırasında HTML istemciye
gönderildiği için lisanslı toplu verinin ham dosyası, sözleşme veya özel erişim
anahtarları buraya konmamalıdır. Tam katalog için kalıcı sunucu veritabanı,
sunucu tarafında filtreleme ve lisansın izin verdiği yedekleme/taşınabilirlik
tasarlanacak; bu dosya biçimi taşıma için başlangıç noktasıdır.

01.01.2027 ekleme: Volkswagen için 11.03.2025 model yılı fiyat listesi ve üretici teknik katalogları; Toyota için 01.02.2025 yayın tarihli 2024 model yılı fiyat listesi ve Toyota teknik dokümanları kullanıldı. Ücretli servis/otomatik tahmin yok. T-Cross 85 kW güç değeri, 2025 fiyat listesindeki 116 PS adıyla saklandı.

02.01.2027 ekleme: 24.07.2025 tarihli Doğuş Oto 2025 model yılı listesinde kalan 30 kombinasyon, üretici teknik belgeleri ve model sayfalarıyla karşılaştırılarak eklendi. Golf GTI ve Golf R fiyat listesindeki ayrı model adlarıyla saklandı; Tayron'un 7 koltuklu opsiyonu paket adında parantezle ayrıldı. Passat 2025 kasa tipi Station Wagon; ID.7 üreticinin Türkiye etiketine göre Sedan. Elektrikli modellerde motor hacmi null; motor adında kW, PS ve net batarya kapasitesi yer alır. Polo, T-Cross ve T-Roc kayıtlarının 11.03.2025 tarihli artık açılmayan kaynak bağlantıları, aynı kombinasyonları doğrulayan 24.07.2025 tarihli listeyle değiştirildi. Diğer pilot kayıtlar henüz yeniden doğrulanmadı.

02.01.2027 ikinci ekleme: Fiat Nisan 2025 satış listesinde açıkça belirtilen 2024/2025 Egea sedan ve Cross (20 yeni, 9 doğrulanan eski); Renault 05.03.2025 ve Temmuz 2025 MAİS listeleri, teknik broşürler ve Aralık 2025 emisyon tablosu (30 yeni); Hyundai 01.12.2026 yetkili bayi listesi, üretici broşürleri ve emisyon etiketleri (16 yeni). Renault Megane Sedan 2025 1.3 TCe için üreticinin Aralık 2025 emisyon tablosundaki 1333 cc kullanıldı; 2024 kaydı kendi dönem belgesindeki 1332 cc olarak korunur. Fiat GSR ve Traction+ ile Hyundai GSR2C & E-Call ibareleri bu listelerdeki standart özellikleri gösterdiğinden ayrı donanım satırı türetilmedi. Opsiyon paketleri, tüm tarihi varyantlar ve diğer eski pilot kayıtlar henüz eksiksiz doğrulanmadı. 2025 Clio eski Joy/Icon satırları doğrulanmış olarak işaretlenmedi; eski ilan uyumu için ayrı doğrulama aşamasına bırakıldı.

02.01.2027 üçüncü ekleme: 05.08.2025 Yüce Auto Škoda 2025 model yılı listesi (40), 24.07.2025 Doğuş Oto SEAT 2025 (7) ve CUPRA 2025/2024 (11) listeleri, 04.11.2025 Çetaş Dacia 2025 listesi (4), Jeep 2026 Türkiye broşürleri ve yetkili bayi listesi (5), Borusan Otomotiv Land Rover 2026 model yılı listeleri (27), Baytur Subaru 2023/2025/2026 listesi (6) ve MAİS Alpine A290 2026 listesi (2) teknik belgelerle karşılaştırılarak eklendi. Jeep ve Land Rover otomobil marka menüsüne eklendi. Model adı ve donanım birlikte sunulmadığında CUPRA Born için 'Standart' kullanıldı. Octavia ve Superb liftback kasaları mevcut Türkiye sedan kategorisinde, Combi modelleri Station Wagon; Sandero Stepway eski HB sınıflandırmasıyla uyumlu, Jogger MPV; Enyaq Coupé SUV olarak sınıflandırıldı. Defender 110/130, Range Rover standart ve LWB şasi ayrı model adlarıdır. Land Rover dizel ve benzinli MHEV ile PHEV kombinasyonları mevcut Hibrit yakıt sınıfına yazıldı; motor adında dizel/benzin ayrımı korunur. Range Rover SWB/LWB D350 hacmi için TR fiyat listesinde 2997/2996 cc olarak verilen değerler aynen tutuldu; ruhsat bilgisi gerektiğinde ayrıca teyit edilmelidir. Subaru e-BOXER gücü içten yanmalı motor için yayınlanan 136 PS, elektriklinin güçleri toplanmadı. Solterra için net batarya kapasitesi kesinleştirilmediğinden motor etiketinde yalnızca kW/PS bulunur. Sayılar ilgili kaynaklarda listelenen kombinasyonları temsil eder, bütün geçmiş model yıllarını ve opsiyonları temsil etmez.

02.01.2027 dördüncü ekleme: 09.01.2025 Yüce Auto 2024 model yılı (37 Škoda), 04.01.2025 Doğuş Oto 2024 model yılı (8 SEAT) ve 11.03.2025 Doğuş Oto 2024 model yılı (40 Volkswagen) listelerindeki kombinasyonlar ayrı kayıt olarak eklendi. 2024 listesinde olmayan Škoda Elroq/Enyaq, Kodiaq RS, Superb PHEV ve VW Tayron için 2024 kaydı üretilmedi. MY24 Octavia 115 PS Premium, Kamiq 150 PS Elite, Superb 150 PS Elite, Ibiza FR 40. Yıl Özel Seri, Arona FR Plus ve Leon 150 PS FR yalnızca ilgili model yılına ait listedeki karşılıklarıyla saklandı. Teknik bilgiler aynı motor, gövde ve şanzıman üretici dokümanlarıyla çapraz kontrol edildi. Eski Passat sedan pilot kayıtları (2024) yeniden doğrulanmadığından doğrulanmış sayılmadı.

02.01.2027 beşinci ekleme: Mercedes-Benz Türkiye 2026 model yılı fiyat listeleri ve model teknik dokümanları (46), Köprülü Oto BMW 2025 model yılı listesi ve BMW Türkiye teknik dokümanları (25 yeni, 1 eski kayıt doğrulandı), Porsche Türkiye 2027 elektrikli araç modeli listesi (33), Lexus Türkiye 01.12.2026 tarihli 2026 model yılı listesi ve üretici teknik belgeleri (10), KGM Türkiye 2025/2026 model yılı fiyat listesi ve teknik katalogları (7) kullanıldı. KGM marka menüsüne eklendi; SsangYong tarihsel adlandırması ayrıca ele alınacak. Porsche güç etiketinde üreticinin belirttiği Launch Control gücü ayrıca işaretlenir; sürekli/ruhsat gücü değildir. 2027 Porsche elektrikli model serileri fiyat listesindeki kasa/versiyon adlarıyla ayrıştırıldı. Benzin/dizel MHEV Mercedes modelleri Hibrit olarak, motor etiketinde içten yanmalı motor türü ve fiyat listesindeki beygir değeriyle kaydedildi. BMW hibrit güçleri üretici tarafından belirtilen kombine maksimum değerlerdir; Lexus NX için güncel Türkiye teknik sayfasında açıkça verilen 190 HP içten yanmalı motor gücü, motor etiketinde açıkça belirtilmiştir; kombine güç ile karıştırılmamalıdır. Donanım adı bulunmayan satırlar Standart olarak gösterilir. BMW 520i, X3 ve X5 satırlarındaki kaynak tutarsızlıkları nedeniyle bunlara yeni kayıt eklenmedi. Audi ve Chery için model yılı ve teknik eşleşme doğrulaması tamamlanmadığından bu grupta ekleme yapılmadı. Lexus fiyat sayfası dinamik olarak yenilendiğinden belirtilen 1 Aralık 2026 tarihli indekslenmiş listeye dayanılmıştır. Tüm eski yıllar, opsiyonlar ve diğer markalar hâlâ tamamlanmış değildir.

02.01.2027 altıncı ekleme: Chery Türkiye 01.10.2024 fiyat listesi ve 2026 Tiggo 7 / Tiggo 8 resmi liste ve kampanya sayfaları (9 yeni, 2 eski Tiggo 7 Pro Max kaydı yeniden doğrulandı); MAİS 02.08.2023 listesi (23 Renault); Ford Gürbaşlar 2024/2025 listeleri ve Ford teknik föyleri (31); Audi Türkiye yıl bazlı 2025/2026 fiyat listeleri ve Audi MediaCenter teknik belgeleri (17); Opel 25.12.2025 ve 06.03.2026 listeleri ile üretici teknik belgeleri (17). Chery Tiggo 7 4x2 ve 4x4 motor etiketiyle ayrıldı, Pro Max ayrı model olarak tutuldu. Renault 2023 Joy Comfort Megane Sedan manuel, 2024 kaynaklı Joy Comfort otomatik kayıtlarından ayrı model yılına bağlıdır. Ford Kuga 2024/25 teknik föylerinde bildirilen 1497 cc kullanıldı, Focus kasa türleri ayrı model adı olarak saklandı; fiyat listelerindeki Yeni / Stil / X ibareleri korunur. Audi MHEV modelleri Hibrit sınıfına alındı ve motor gücü elektrik desteği hariç, PHEV için sistem gücü olarak etiketlendi. Fiyat listelerinde dahil paketler donanım etiketinde birleştirildi; A3 Advanced ve S line fiyat listesindeki temel donanım adlarıdır. 2026 Audi fiyat sayfaları dinamik yenilenmektedir; indekslenmiş, model yılı açık versiyon listesi referans alınmıştır. Belirsiz Audi benzinli ve elektrikli kombinasyonları, Opel Astra dizel hacim tutarsızlığı ve yılı belirsiz Frontera elektrikli satırları bu grupta eklenmedi. Opel hibrit motorunda sistem gücü, parantezde içten yanmalı güç kullanılır. Her marka/model yılı henüz kapsamlı değildir.


## 02.01.2027 — popüler ikinci el modellerine öncelik

Öncelik, [Carvalyo 2026 ikinci el otomobil raporunun](https://www.carvalyo.com/haberler/carvalyo-2026-ikinci-el-otomobil-raporu)
örneklemindeki satış payına göre belirlendi; bu çalışma ülke çapında resmi tescil sayımı değildir.

| Sıra | Model | Bu partide kaynak kontrolü | Yeni satır |
|---:|---|---:|---:|
| 1 | Fiat Egea | 26 | 2 |
| 2 | Renault Clio | 15 | 15 |
| 3 | Renault Megane Sedan | 14 | 14 |
| 4 | Toyota Corolla | 40 | 40 |
| 5 | Volkswagen Passat | 10 | 10 |
| 6 | Honda Civic | 30 | 30 |
| 7 | Fiat Egea Cross | 33 | 33 |
| 8 | Hyundai i20 | 8 | 8 |
| 9 | Ford Focus (Sedan, Hatchback, Station Wagon) | 47 | 42 |
| 10 | Peugeot 3008 | 17 | 17 |
| | Toplam | 240 | 211 |

Kayıtların her birine model yılına ait fiyat listesi ve teknik belge adresleri eklendi
(`batch-populer-modeller.json`). Geçmiş üretici listeleri bulunmadığında dönemin
üretici listesini aktaran açık otomotiv yayınları ve model-yılı tablosu kullanıldı.
Aynı anahtar ve teknik değerlerle eşleşen 29 Fiat/Ford pilot kaydı doğrulandı.
Belirsiz veya eksik yıllar tahmin edilmedi; 2022 Corolla 122 HP ve 2023 sonrası
140 HP hibritler ayrıldı. Opel, diğer yaygın modeller ve eski model yılları
sonraki çalışma sırasına bırakıldı. Civic ve Peugeot 3008 ilk kez eklendi.
Bazı eski pilot kayıtlar, doğrulanmış kayıtlarla aynı modelde alternatif eski
etiket olarak görünmeye devam eder; ilan uyumluluğu için bu etiketler otomatik
silinmedi. Katalog hâlâ tüm model yıllarını ve tüm donanımları kapsamıyor.

02.01.2027 sekizinci ekleme: 423 kaynakla incelenen kombinasyon (343 yeni, 68 eski pilot kaydın aynı teknik alanları yeniden doğrulandı, 12 zaten doğrulanmış seçim); Fiat Egea 2016–2020/2022, Renault Clio IV 2018–19, Clio V 2020–21, Megane Sedan 2018–21, Toyota Corolla 2018–21, Volkswagen Passat 2018–21, Honda Civic 2019–21, Hyundai i20 2020–23, Ford Focus (sedan/HB/SW) 2020–21 ve Peugeot 3008 2018–21/2025. Kullanılan fiyat listeleri model yılını açıkça belirten dönem kaynakları, üretici/bayi teknik belgeleri ve dönem tarihli otomotiv yayınlarıdır; kaynaklar her JSON kaydında bulunur. Corolla 2018 M/M yarı otomatik, Clio EDC/X-Tronic, Peugeot EAT ve Ford otomatik şanzımanlar mevcut Otomatik etiketinde tutulur. Clio 2020 1.3 TCe üretici teknik dokümanındaki 1332 cc; Megane 2018/19 1.2 TCe üretici teknik dokümanındaki 1198 cc; 2023 i20 makyajlı 1.2 MPI 84 HP ayrı motor olarak kaydedilmiştir. Honda ve Renault ECO fabrika çıkış benzin/LPG, i20 48V MHEV Hibrit, 3008 2025 145/195 HP kombine sistem gücü olarak kaydedilmiştir. Kaynakların adı farklıysa eski pilot seçimleri otomatik silinmez veya üzerine yazılmaz. Bu ekleme tüm tarihsel seçeneklerin doğrulandığı anlamına gelmez. 2015 ve daha eski model yılları, bazı ara yılların üretim geçişleri ve opsiyonlar, eski pilot kayıtların tamamı, Egea Cross 2021 öncesi (model henüz yoktu) dışında kalan eksik kombinasyonlar ayrıca değerlendirilmelidir. 

## 02.01.2027 — Fiat marka odaklı çalışma, parti 01

43 yeni benzersiz kombinasyon (`batch-fiat-01.json`): Linea 2012 (6), 2013 (12), 2014 (8), 2015 (7), 2016 (3), 2017 (3); Punto 2017 (1), Panda 2017 (3). Kaynaklar model dönemi fiyat listeleri, Fiat Türkiye kullanım kılavuzu, yetkili bayi fiyat listeleri ve teknik broşürlerdir. 2013 Classic donanım adları (Actual Plus, Active Plus), aynı sedan kasa kategorisinde farklı paket adları olarak korunur. Panda Dualogic mevcut Otomatik sınıfında, Cross 4x4 ve HB olarak saklanır. 2014 güvenlik opsiyonları, 2017 Stil/Premium opsiyonları ayrı temel donanım kaydı yapılmadı; bunlar için sonraki doğrulama aşaması gerekir. Bu parti tüm model yıllarının veya Fiat'ın tamamlandığı anlamına gelmez. 26 mevcut otomatik katalog testi başarılı; 201 eski genel katalog kaydı değişmeden korunur. Toplam Fiat kayıtları 245, kaynakla doğrulanmış olarak işaretlenen 219, eski pilot 26.

## 02.01.2027 — Fiat marka odaklı çalışma, parti 02–03

362 yeni benzersiz kombinasyon, `catalogue/batch-fiat-02.json` ve `catalogue/batch-fiat-03.json` kaynak kayıtları. Parti 02 (250): Linea 86, Albea 96, Palio 45, Punto 11, Panda 4, Bravo 8. Parti 03 (112): 500 14, 500C 6, 500L 48, 500L Living 6, 500L Wagon 4, 500X 21, Panda 3, Punto 5, 124 Spider 2, 500e üç gövde varyantı 3.

Fiat toplamı: 607 kayıt, 581 kaynakla doğrulanmış olarak işaretlenen, 26 eski pilot. Model-yılı fiyat arşivleri, dönemin Türkiye satış duyuruları, üretici teknik broşürleri/kılavuzları birlikte kullanıldı. Model yılı açık olmayan ve çelişkili varyantlar eklenmedi; örneğin Palio'nun bazı arşivlerde 74 HP görünen 1.2 16V kayıtları, Fiat kılavuzundaki 80 HP değeriyle uyuşmadığından bekletildi. Albea 1.2 SL ve Linea 2011 Via iddiaları ayrıca araştırılmalı. Dualogic/TCT/DCT vitesler kullanım biçimi bakımından mevcut Otomatik kategorisinde tutulur. Sole varyantları paket adında ayırt edilir. 500L/Living/Wagon MPV, 500X SUV, 124 Spider Cabrio ve arkadan itiş olarak sınıflandırıldı; 500e HB, 3+1 ve Cabrio ayrı model etiketleridir. 500e 42 kWh üreticinin pazarlama batarya kapasitesidir; ayrı net kapasite bilgisi değildir. 2024 Topolino L6 sınıfı için mevcut gövde şemasının doğru temsil seçeneği ayrıca değerlendirilecek. 
28 katalog testi başarılı (iki yeni Fiat özel testi dahil). Bunlar doğru kayıt bağlarının ve şema uyumunun teknik testleridir; tarihsel katalog kapsamının eksiksiz olduğunu kanıtlamaz.

Açık kapsam: Linea 2014 GSR/opsiyon adları ve bazı yılların eksik varyantları; Palio 1998–2003/1.2/Weekend; Albea SL; Punto/Panda/Bravo/500 ailesinin diğer yılları; 124 Spider diğer yıllar; Brava, 126 Bis, Coupe, Idea, Marea, Mirafiori, Regata, Siena, Stilo, Tempra, Tipo, Topolino, Ulysse, Uno. Ayrıca önceki 26 Fiat pilot kaydı tamamen yeniden denetlenmeli. Fiat'ın tamamı henüz bitmiş değildir.

## 02.01.2027 — Fiat marka odaklı çalışma, parti 04

244 yeni kayıt: Bravo 107, Palio 42, Albea 17, Tipo 17, Uno 11, Marea 10, Tempra 10, Tempra SW 9, Brava 6, Stilo 5, Siena 4, Idea 2, Palio Weekend 2, 126 Bis 1, Coupe 1. Kaynak adresleri `catalogue/batch-fiat-04.json` içindedir.

Fiat toplamı 851 (825 kaynakla doğrulanmış olarak işaretlenen, 26 eski pilot); tüm katalog 2.051 (1.850 doğrulanmış, 201 eski pilot). 1998 Tofaş Tipo ve Tempra Türkçe kullanım kılavuzlarında belirtilen SAE/DIN güç değerleri motor adlarında ölçüm normuyla açıkça gösterilir; modern net motor gücüyle doğrudan karşılaştırılmamalıdır. Sedan ve station wagon model adları ayrı tutuldu. Palio/Albea 1.2 8V 60 HP ile 1.2 16V 80 HP ve Speedgear ayrımı Fiat kullanım kılavuzu/OSD yıllığı ve model-yılı listeleriyle kontrol edildi. Bravo ikinci nesil Türkiye S1/S2 teknik broşürlerindeki donanım-motor matrisleri kullanıldı; S2 Easy MultiAir ve Pop T-Jet gibi broşürde yer almayan iddialar eklenmedi, Euro5 ibareleri aynı motor/paket/vites seçimini çoğaltmadı. Brava 2001 manuel ve otomatik motorlarının hacimleri kılavuzdan ayrı tutuldu. 126 Bis'in belgelenmiş 1991 versiyonunda ayrı paket adı bulunmadığından Standart kullanıldı. Kasko arşivleri yalnızca model-yılı/paket eşleşmesi için yardımcı kaynak olarak kullanıldı; teknik değerler dönem belgelerinden karşılaştırıldı. İlanlardaki sonradan eklenen LPG fabrika motoru olarak kaydedilmedi.

30 otomatik katalog testi başarılı. Henüz tamamlanmayan kapsam: Mirafiori, Regata, Topolino, Ulysse ve diğer Fiat modellerinde eksik yılların/paketlerin araştırılması; 26 eski pilot kaydı; Punto/Panda ve 500 ailesi ara yılları, 124 Spider, Egea'nın diğer gövde/yıl kombinasyonları. Belgesiz veya çelişkili satırlar üretilmedi. Bu parti tüm Fiat kataloğunun eksiksiz olduğu anlamına gelmez.

## 02.01.2027 — Fiat marka odaklı çalışma, parti 05

143 yeni kaynaklı kombinasyon: Egea Sedan 6, Egea Cross 4, Egea Hatchback 43, Egea Station Wagon 20, Egea Cross Wagon 12, Topolino 7, 600 4, Grande Panda 4, 500e 1, Ulysse 11, Panda 10, 500 4, 500C 2, 500L 2, 500X 4, Fastback 4, Grizzly 4, Regata 1. Model yılına ait dönem fiyat listeleri ve uygun teknik üretici dokümanları birlikte kullanıldı. Kaynaklar `catalogue/batch-fiat-05.json` dosyasında kayıt bazında tutulur. 2026 Egea Sedan manuel/otomatik 1.6 dizel ve Cross otomatik 1.6 dizel; 2026 Fastback/Grizzly 100 HP manuel benzin ve 145 HP otomatik MHEV, Icon/La Prima kombinasyonları. 2024–2026 Topolino, 2024–2025 600, 2025–2026 Grande Panda, 2023–2026 modern Ulysse ve 2026 500e Giorgio Armani kayıtları dahil edildi. Liste tarihiyle araç model yılı karıştırılmadı. 600 1.2 136 HP ile daha sonraki 145 HP satış ibaresi aynı motorun farklı pazarlama/ölçüm adı olabileceğinden ayrı bir kombinasyona dönüştürülmedi. Ulysse 2.0 motoru dönem teknik tablosundaki 177 HP ve 180 HP satış ifadesi birlikte belirtilerek kaydedildi; 2026 yeni 2.2 motor ayrı tutuldu. Topolino'nun rijit veya açık gövde donanımları aynı L6e mikro araç sınıfında ve ayrı paket olarak gösterilir; elektrikli araçlarda motor hacmi yoktur. Grande Panda HB, Fastback SUV (coupe biçimli) ve Grizzly SUV, Ulysse MPV olarak sınıflandırıldı. Egea'nın Cross Wagon gövdesi Station Wagon olarak kaydedildi; ayrı model adları kasa-varyant bağını korur. Regata için 1987 Resmî Gazete ve dönem teknik kaynaklarıyla eşleştirilen 1.6 100 S sedan işlendi; kaynak ayrılığı olan diğer eski motorlar bekletildi.

Fiat toplamı 994 (968 kaynakla doğrulanmış olarak işaretlenen, 26 eski pilot), tüm katalog 2.194 (1.993 doğrulanmış, 201 eski pilot). 34 otomatik katalog testi başarılı; aynı parti tekrar içe aktarılınca 143 tekrar tespit edildi, sıfır yeni kayıt eklendi.

**Açık kapsam:** Mirafiori (anılan yerel 1982 CL kaydının motor varyantı kesinleşmedi), Regata diğer motor/trim/yıllar, eski Ulysse, 126 Bis/124 Spider/Coupe/Idea/Stilo/Brava vb. ara yılları, Punto-Panda-500 ailesi ara yılları, Egea Hatchback ve Station Wagon 2016/2018/2019 ve diğer eksik yıl/paket kombinasyonları, eski 26 pilot kaydı. 2026 yeni modellerin motor hacmi bilinen EB2 Gen3 ailesiyle eşleştirildi; ülkeye özel teknik tablo erişildiğinde ayrıca kontrol edilecek. Bu aşamada yalnızca belgelenen seçilebilir kombinasyonlar eklendi; tarih aralıkları otomatik doldurulmadı. Bu sayılar kapsamın eksiksiz olduğunu ifade etmez.

## 02.01.2027 — Fiat marka odaklı çalışma, parti 06

Kullanıcı Mirafiori ve Regata için yeni araştırma istemiyor; mevcut Regata kaydı silinmedi. Egea Sedan, Hatchback, Station Wagon, Cross ve Cross Wagon için 99 yeni benzersiz kombinasyon (`catalogue/batch-fiat-06.json`); 23 eski pilot kaydın aynı teknik değerleri kaynakla doğrulandı (`catalogue/audit-fiat-06.json`). 2015 sedanın 6, 2016 sedanın 12, HB'nin 13 ve SW'nin 7 kombinasyonu dönem kaynaklarıyla eşleşiyor. 2016 sedan Lounge/Comfort, HB ve SW Urban Plus/Lounge Plus ayrımı korunuyor. 2018/19 HB ve SW yıl bazlı kaynaklar ve 2019 sedan Urban Plus ve Lounge Plus dönem fiyat tablolarıyla karşılaştırıldı. 2023 Limited ve 2024 motor/paket eksikleri iki model yılını ayrı sütunlarda gösteren Ocak 2024 fiyat listesi ve teknik katalogla denetlendi. 2019 1.6 E-Torq Urban Plus ve 2020 iki Urban eski etiketinin tam model yılı/üretici donanım adları belirsiz olduğu için doğrulandı sayılmadı. Eski 2018 Comfort/Lounge kayıtları dönem kaynakları arasında farklılık gösterdiği için mevcut kayıtlar korunmuştur. Fiat 1.093 kombinasyon (1.090 kaynakla doğrulanmış, 3 eski pilot); tüm katalog 2.293 (2.115 kaynakla doğrulanmış, 178 eski pilot). 36 otomatik katalog testi başarılı. Fiat kapsamının tamamı henüz eksiksiz değildir; Punto, Panda, 500 ailesi ve diğer eski araçlarda ara yıllar ve varyantlar araştırılmalıdır.

## 02.01.2027 — Fiat marka odaklı çalışma, parti 07

168 yeni kombinasyon (`catalogue/batch-fiat-07.json`): 500 10, Grande Punto 38, Punto Evo 37, Punto 26, 500C 7, 500L 14, 500L Living 3, 500X 21, Panda 9, 124 Spider 2, Egea Station Wagon 1. Grande Punto ve Punto Evo model etiketleri ayrı kullanıldı; üç/beş kapı ayrı gövde sınıfına dönüştürülmedi, aynı seçim bir kez kaydedildi. Dönem Türkiye fiyat listeleri, üretici kılavuzu, model-yılı arşivleri ve gerektiğinde araç seçeneğinin varlığını destekleyen Türkiye ikinci el kayıtları karşılaştırıldı. Arşivdeki hatalı 105 HP Evo otomatik etiketinin yerine 2010/2011 manuel 105 HP kombinasyonu, üretici teknik tablosu ve dönem testiyle eşleştirildi; 2012 Evo 105 HP şanzımanı beklemede. Grande Punto 2008 model arşivindeki dizel motorun yakıt etiketi teknik kılavuza göre Dizel olarak kaydedildi. 2013/2014 Punto model yılları 2014 Şubat iki sütunlu fiyat listesiyle ayrıştırıldı. Yeni 500/500C, 500L/Living, 500X ve Panda için 2016, 2018 ve 2019 dönem listeleri ve uygun teknik kataloglar kullanıldı; 2018 ve 2019 fiyat listelerinin model-yılı ayrımı esas alındı. 2021 500L iki manuel benzinli ve 2023 500/500C hibrit yeni kayıtları eklendi. 2018 Egea SW 1.6 E-Torq Mirror da ayrıca doğrulanarak eklendi. Fiat toplamı 1.261 (1.258 doğrulanmış olarak işaretlenen, 3 eski pilot); tüm katalog 2.461 (2.283 doğrulanmış, 178 eski pilot). 38 otomatik test başarılı. Ticari sınıf, eski Punto nesilleri, 500/Panda erken yılları, bazı 2014/2019 varyantları ve diğer eksik Fiat tarihsel model yılı/trim kombinasyonları bu çalışmada eksiksiz değildir. Mirafiori ve Regata yeni araştırma kapsamı dışındadır.

## 02.01.2027 — Açık lisanslı kaynak taraması

[Araba Vakti — Türkiye sıfır araç fiyatları](https://github.com/arabavakti/turkiye-sifir-arac-fiyatlari) verileri [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) lisanslıdır; ticari kullanımda kaynak ve lisans bağlantısı ile yapılan değişikliklerin belirtilmesi gerekir. Arşivin incelenen 10, 14, 21 ve 28 Aralık 2026 tarihli CSV dosyasında 260 Fiat fiyat satırı vardır; 160 satır güncel otomobil kataloğunun kapsamı dışındaki ticari araçlara aittir (Ulysse mevcut model olduğu için kapsamda tutuldu). Kalan 100 fiyat satırı 25 farklı model/yıl/motor/yakıt/şanzıman/paket kombinasyonuna karşılık gelir. 25/25 mevcut katalogda tekil olarak eşleşti; yeni kombinasyon yoktur. Model adı Egea Sedan → Egea, DCT ve elektrikli tek vites → Otomatik olarak eşleştirildi. Kesin motor hacmi boşsa kaynak motor etiketindeki litre ve güç karşılaştırıldı; kaynakta çekiş alanı boş olduğundan ve gövde sınıflandırmaları farklı olabildiğinden bu alanlar doğrulanmış veya değiştirilmiş sayılmadı. Kaynak yalnızca mevcut sıfır araçları içerdiğinden tarihsel Fiat kapsamının eksiksiz olduğunu göstermez.

Tekrar kullanılabilir salt-okunur karşılaştırma: `node scripts/audit-arabavakti.mjs <indirilen-CSV> Fiat`. Araç kayıtlarını değiştirmez; uyuşmayan, belirsiz veya eksik alanlı satırları ayırır. Diğer marka adlarıyla da çalıştırılabilir; marka özelindeki ad eşlemeleri ayrıca tamamlanmalıdır. Yeni araç satırı eklenmedi; mevcut tasarım ve 1.261 Fiat kombinasyonu korundu. Mevcut 38 katalog testi başarılı. Tam tarihsel Türkiye paket kataloğunun ücretsiz ticari yeniden kullanım izni henüz bulunamadı.

## 02.01.2027 — Fiat parti 08, eksik model ve ara model yılı

32 yeni kombinasyon (`catalogue/batch-fiat-08.json`): Freemont 8, Sedici 2, 500L 9, 500L Living 6, Panda 4, 500 1, 500C 1, Linea 1. Yeni model adları Freemont ve Sedici. 2014 model yılına ait dönem fiyat listesi ve teknik bilgiler, tekil ikinci el ilan örnekleri (öncelikle Sahibinden, gerektiğinde Arabam) ile tamamlandı; ilan metinleri, fiyatları ve toplu site katalogları aktarılmadı. Dualogic için mevcut Carmezat adlandırması (Otomatik) korundu. Sedici'nin 2007/2008 Dynamic 4x4 manuel benzinli seçenekleri eklendi; ilanlardaki sonradan LPG dönüşümü ayrı fabrika yakıtı olarak kaydedilmedi. 2008 4x2 ve 2007 otomatik ilanlarında şanzıman/çekiş verileri çelişkili olduğundan beklemede. Freemont 2012–2015: yıllara özel Urban (manuel önden çekiş), Lounge/Cross (otomatik AWD); 2016 model yılı kesinleştirilmedi. 500/500C 2014 için yalnızca açık şanzıman eşleşmesi olan Lounge otomatik eklendi; Living'de paket isimleri kaynakta açıkça geçen Opening Edition varyantlarıyla ayrıldı, koltuk sayısı belirtilmeyen kombinasyonlara sayı eklenmedi. Diğer eksik tarihsel ve nadir Fiat modelleri, ayrıca ticari sınıf, tamamlanmış değildir. Mirafiori ve Regata üzerinde yeni çalışma yapılmadı. Fiat toplamı 1.293 (1.290 kaynaklı, 3 eski pilot), tüm katalog 2.493 (2.315 kaynaklı, 178 eski pilot). 39 otomatik test geçti; katalog veri bloğu dışındaki HTML birebir aynı.

## 02.01.2027 — Fiat parti 09, yakın model yılları

4 yeni kombinasyon (`catalogue/batch-fiat-09.json`): 2021 500X Cross Plus 1.3 FireFly 150 HP DCT (tekil Arabam ilanındaki 2021 model yılı ve teknik bilgilerle eşleşti); 2025 model yılı 500e Giorgio Armani, 500e 3+1 La Prima ve 500e Cabrio La Prima (dönem fiyat listesi, Sahibinden'daki 2025 Giorgio Armani örneği ve Arabam fiyat arşivi). 2025 La Prima, ilgili fiyat listesinde geçen adla kaydedildi. 2021 500X için DCT mevcut Carmezat adlandırmasına uygun Otomatik olarak işlendi. Fiat toplamı 1.297 kayıt (1.294 kaynaklı, 3 eski pilot), tüm katalog 2.497 kayıt (2.319 kaynaklı, 178 eski pilot). 39 test başarılı. Fiat'ın tüm tarihsel kombinasyonlarını kapsadığı iddia edilmemektedir.

## 02.01.2027 — Fiat parti 10, tarihsel model yılı eksikleri

20 yeni kombinasyon (`catalogue/batch-fiat-10.json`): Panda 10, Marea 3, Punto 2, Stilo 2, Idea 2, Palio 1. Yıl ve paket ilişkileri münferit Türkiye ikinci el ilanları, Türkiye dönem haberleri ve teknik belgelerle desteklendi; ilan metinleri, fiyatları ve toplu site katalogları aktarılmadı. Panda 2004–2006 Dynamic manuel/otomatik, 2007 Dynamic otomatik, 2005 Climbing 4x4 manuel ve 2011 Active/Dynamic manuel eklendi. Dualogic mevcut adlandırmaya uygun Otomatik olarak kaydedildi. Stilo 2003 Active Station Wagon ile 2006 1.4 Active eklendi. Palio 1999 1.4 i.e. için ilanlarda bulunan 1368 cc/77 HP yerine dönem motor verisi 1372 cc/71 HP; Stilo 1.4 için 1370 yerine 1368 cc; Punto 1.3 Multijet için 1251 yerine 1248 cc kullanıldı. Marea 1998 ELX, 2001 HLX ve Idea 2005/2006 seçenekleri eklendi. Üretim dönemi model yılı sayılarak aradaki bütün yıllar otomatik doldurulmadı. Marea 2000–2002 1.6 motor hacmi ayrımı ve eski Punto otomatik şanzıman varyantları gibi çelişkili seçenekler açık kaldı. Fiat toplamı 1.317 (1.314 kaynaklı, 3 eski pilot), tüm katalog 2.517 (2.339 kaynaklı, 178 eski pilot). 40 otomatik test başarılı; katalog veri bloğu dışındaki HTML birebir aynı. Mirafiori ve Regata yeni araştırma kapsamı dışındadır. Fiat tarihsel kapsamı halen eksiksiz değildir.

## 02.01.2027 — 16 öncelikli marka, Fiat parti 11 ve Renault parti 01

Kullanıcı önceliği (sıralı): Fiat, Renault, Volkswagen, Mercedes-Benz, BMW, Honda, Hyundai, Audi, Ford, Toyota, Opel, Citroen, Peugeot, Seat, Skoda, Volvo. Türkiye binek araç kataloğu ve mevcut marka/model adlandırmaları korunacaktır. Mirafiori ve Regata yeni Fiat araştırmasına dahil edilmez; eski kayıtlar silinmez. Açık, ticari kullanımı uygun kaynaklar ve dönem fiyat listeleri/teknik belgeleri esas alınır; Sahibinden, Arabam, VavaCars, Satarız gibi sitelerde erişilebilen tekil ilan/araç bilgileri destekleyici referans olarak kullanılır. Toplu üçüncü taraf katalog kopyalanmaz; ilan fiyatı, kişi bilgisi, fotoğrafı ve açıklaması kaydedilmez. Tarihsel model yılları doğrulanmadan üretim aralığı doldurulmaz; belirsiz kombinasyonlar beklemede tutulur.

Fiat parti 11 (`catalogue/batch-fiat-11.json`): 27 kombinasyon; 500 21, 500C 6. 2009 dizel Türkiye lansmanı, 2010 model yılı listesindeki açık manuel/Dualogic seçenekleri, 2011–2013 münferit ilan örnekleri ve dönem teknik belgeleri kullanıldı. 2009–2013 arası tüm olası seçeneklerin var olduğu varsayılmadı. Özellikle 2013 500C 1.4 Lounge otomatik ilanı, dönem fiyat listesi ve motor teknik belgesiyle eşleştirildi. Fiat toplamı 1.344 (1.341 kaynaklı, 3 eski pilot).

Renault parti 01 (`catalogue/batch-renault-01.json`): 284 kombinasyon; Clio 68, Clio Sport Tourer 29, Captur 49, Symbol 28, Fluence 12, Megane Hatchback 39, Megane Sport Tourer 3, Megane Sedan 20, Kadjar 22, Talisman 14. Model yıllarını ayrı sütunlarda gösteren Mayıs 2014, Şubat 2016 ve Ocak 2017 dönem fiyat listeleri; Renault Türkiye teknik belgeleri; münferit Arabam ve Sahibinden örnekleri kullanıldı. 2016 model yılına ait makyaj öncesi ve sonrası araçlar birlikte yer alabilir; aynı kombinasyon tek kayıtta birleştirildi. EDC ve CVT Otomatik, Symbol Easy-R Yarı otomatik olarak temsil edildi. Megane Sedan 1.2 TCe motor hacmi 1198, HB 1197 cc olarak ilgili teknik belgelerdeki değer korundu. 2016–2017 Talisman 1.5 dCi EDC 110 HP için model yılına özgü teknik kayıtlar da bulundu. Opsiyon paketleri, ana donanım versiyonu olduğuna dair yeterli kanıt olmadan ayrı trim oluşturulmadı. Renault toplamı 464 (448 kaynaklı, 16 eski pilot); ülke tarihsel kapsamı tamamlanmadı.

Toplam 311 yeni kayıt, tüm katalog 2.828 kombinasyon (2.650 kaynaklı, 178 eski pilot), 221 marka-model çifti. 43 otomatik test başarılı; katalog veri bloğu dışındaki HTML değişmedi.

Öncelikli markaların mevcut kapsamı (`catalogue/priority-catalogue-audit.json`, yenilemek için `node scripts/audit-priority-catalogue.mjs`):

| Marka | Model | Kombinasyon | Kaynaklı | Eski pilot |
|---|---:|---:|---:|---:|
| Fiat | 44 | 1344 | 1341 | 3 |
| Renault | 16 | 464 | 448 | 16 |
| Volkswagen | 13 | 155 | 135 | 20 |
| Mercedes-Benz | 25 | 47 | 46 | 1 |
| BMW | 14 | 49 | 26 | 23 |
| Honda | 2 | 79 | 53 | 26 |
| Hyundai | 6 | 68 | 64 | 4 |
| Audi | 9 | 39 | 17 | 22 |
| Ford | 5 | 126 | 126 | 0 |
| Toyota | 5 | 120 | 112 | 8 |
| Opel | 5 | 21 | 17 | 4 |
| Citroen | 1 | 4 | 0 | 4 |
| Peugeot | 2 | 63 | 57 | 6 |
| Seat | 4 | 18 | 15 | 3 |
| Skoda | 12 | 80 | 77 | 3 |
| Volvo | 1 | 1 | 0 | 1 |

Bu tablo yalnızca sisteme girilmiş kayıtları sayar, eksiksiz kapsam yüzdesi değildir. Denetim modeli olmayan araçları kendi başına tespit etmez; model için kayıtlı iki yıl arasındaki boşluklar da yalnızca araştırma adaylarıdır. Bir sonraki araştırma: Fiat tarihsel açıkları, Renault Fluence 2009–2014, Symbol önceki/sonraki dönemler, Megane I–III ve diğer kasa/motor seçenekleri. Daha sonra Volkswagen ve listedeki diğer markalar. Ticari kategorilerin ayrı veri yapısı/kapsamı bu partide değiştirilmedi.


## 02.01.2027 — Fiat parti 12 ve Renault parti 02

Fiat parti 12 (`catalogue/batch-fiat-12.json`): 12 yeni kombinasyon; 500 1, 500C 1, Panda 7, Palio Weekend 3. Türkiye model yılına ait münferit ilanlar, dönem teknik belgeleri ve araç arşivleri birlikte değerlendirildi. Palio Weekend istasyon vagon olarak, 500C Cabrio olarak tutuldu. Panda 2008/2010 1.1 54 HP manuel, 2008–2010 1.2 60 HP Dynamic otomatik, 2012 Active/Pop 69 HP manuel ayrımı korundu. 2024 500C Dolcevita 70 HP hibrit eklendi. Mirafiori/Regata için yeni kayıt yok.

Renault parti 02 (`catalogue/batch-renault-02.json`): 286 yeni kombinasyon; Fluence 91, Megane Hatchback 65, Megane Sport Tourer 21, Megane Coupe 10, Megane Cabriolet 2, Captur 27, Clio Sport Tourer 2, Kadjar 14, Koleos 2, Talisman 3, Symbol 25, Latitude 10, Scenic 10, Grand Scenic 4. Dönem fiyat listelerindeki ayrı model yılı sütunları, Renault teknik katalogları ve münferit araç kayıtları kullanıldı. Fluence BVA 105 HP ile CVT 115 HP, eski 85/105 HP ve sonraki 90/110 HP dizeller ayrıldı; çelişkili BVA 110 HP ifadesi yeni ayrı varyant yapılmadı. Captur 2020 1.3 TCe 130/155 için 2020 teknik kataloğundaki 1333 cc; sonraki mikro hibrit 140/155 için 1332 cc ve Hibrit sınıflandırması kullanıldı. Üretici belgelerindeki donanım/şanzıman ilişkileri esas alındı; yıl aralıkları otomatik çoğaltılmadı. Tarihsel Türkiye kapsamı ve mevcut eski pilot kayıtları için denetim sürüyor.

Toplam 298 yeni kayıt; tüm katalog 3.126 kombinasyon (2.948 kaynaklı, 178 eski pilot) ve 226 marka-model çifti. 46 otomatik test başarılı; katalog veri bloğu dışındaki HTML birebir aynı.

| Marka | Model | Kombinasyon | Kaynaklı | Eski pilot |
|---|---:|---:|---:|---:|
| Fiat | 44 | 1356 | 1353 | 3 |
| Renault | 21 | 750 | 734 | 16 |
| Volkswagen | 13 | 155 | 135 | 20 |
| Mercedes-Benz | 25 | 47 | 46 | 1 |
| BMW | 14 | 49 | 26 | 23 |
| Honda | 2 | 79 | 53 | 26 |
| Hyundai | 6 | 68 | 64 | 4 |
| Audi | 9 | 39 | 17 | 22 |
| Ford | 5 | 126 | 126 | 0 |
| Toyota | 5 | 120 | 112 | 8 |
| Opel | 5 | 21 | 17 | 4 |
| Citroen | 1 | 4 | 0 | 4 |
| Peugeot | 2 | 63 | 57 | 6 |
| Seat | 4 | 18 | 15 | 3 |
| Skoda | 12 | 80 | 77 | 3 |
| Volvo | 1 | 1 | 0 | 1 |

Bu tablo yalnızca mevcut kayıtları gösterir, tamamlanma yüzdesi değildir. Sıradaki araştırma: Fiat eski model ve aralıklı model yılı seçenekleri; Renault Clio I–III, Megane I–II, Symbol 2008–2010, Taliant 2021–2022, Koleos, Latitude, Scenic, Laguna, Modus, elektrikli modeller ve diğer eksik kombinasyonlar. Fiat ve Renault'nun kapsamı kesinleşmeden Volkswagen'e geçilmedi. Ticari araç kategorileri bu aşamada değiştirilmedi.


## 02.01.2027 — Fiat parti 13 ve Renault parti 03 (Sahibinden odaklı)

Kullanıcı yeni araştırmanın sadece Sahibinden üzerinden yürütülmesini istedi. Canlı kategori sayfası tarayıcıda oturum açılmasını gerektirdi; arama motorunda indekslenmiş Temmuz 2026 tarihli münferit ilan bilgileri ve kullanıcının 02.01.2027 tarihli ekran kaydı referans alındı. İlanlar bağımsız üretici doğrulaması değildir. Mevcut katalogdaki aynı motor/kasa teknik bilgileri (hp, cc, çekiş) yeniden kullanıldı; ilan başlıkları, açıklamaları, görselleri, kişi bilgileri veya kategori ağacının toplu kopyası alınmadı.

Fiat parti 13: Grande Punto 1.4 Fire 77 HP otomatik, 2008 ve 2011 Active (indekslenmiş kategori içindeki münferit ilanlar); 2007 Dynamic (kullanıcının ekran kaydındaki araç ilanı, yaklaşık 00:26; kaynak URL kategori girişidir). 2011 kaydı Sahibinden'deki Grande sınıflandırmasını izler; ayrıca üretici nesil doğrulaması yapılmadı. Mirafiori/Regata için yeni kayıt yok. Fire S&S kategori adı görüldü ancak model yılı/şanzıman ilişkisi net olmadığı için henüz eklenmedi.

Renault parti 03: Megane Hatchback 2012 1.5 dCi 110 HP Expression otomatik (indekslenmiş bayi ilanı; motor teknik değeri aynı yıl/kasa/şanzımandaki mevcut kayıttan alındı). 2012 Clio 1.2 Touch, 2012 Clio 1.5 dCi Icon, 2020 Symbol 0.9 TCe Joy, 2005 Clio 1.5 dCi Dynamique ve 2012 Punto Evo 1.3 Multijet otomatik adaylarında eksik teknik/yıl/şanzıman ayrıntıları nedeniyle yeni kombinasyon oluşturulmadı. Giriş engeli yüzünden katalog kapsamı eksiksiz incelenemedi.

Dört yeni kombinasyon. Toplam 3.130 kayıt (2.952 kaynaklı, 178 eski pilot); 40 marka, 226 marka-model çifti. Fiat 44 model / 1.359 kayıt, Renault 21 model / 751 kayıt. 47 otomatik test başarılı; katalog veri bloğu dışındaki HTML birebir aynı. Fiat ve Renault kapsamı tamamlanmış kabul edilmedi; Volkswagen henüz başlamadı.


## 02.01.2027 — Fiat parti 14 ve Renault parti 04

Kullanıcının öncelik verdiği Sahibinden, Arabam.com, VavaCars, Otonet ve Satarız üzerinde toplu katalog yeniden kullanımına izin veren açık ticari lisans tespit edilemedi. Sahibinden, Arabam.com, Otonet ve Satarız koşullarında otomatik/toplu veri aktarımı veya yeniden yayımlama kısıtları bulundu. Bu partide bu platformlardan toplu veri çıkarılmadı. VehiclesDB (CC BY 4.0 — marka/model) ve Fransa ADEME Car Labelling (Licence Ouverte 2.0) gibi açık kaynaklar incelendi; Türkiye'nin model yılı/paket kapsamını tek başına karşılamadığından yabancı ülke donanımları aktarılmadı. Araç modeli, yıl, motor, vites, yakıt, güç, hacim, çekiş, kasa ve paket gibi münferit olgusal teknik bilgiler Türkiye için yayımlanan üretici teknik belgeleri, yetkili satıcı fiyat listeleri ve dönem otomobil haberlerinden derlendi. Kaynak bağlantıları parti dosyalarındaki her kayıtta yer alır; orijinal metin, görsel veya site katalog ağacı kopyalanmadı.

- Fiat parti 14: 2011 model 500C Pop/Lounge (1.2 manuel ve Dualogic, 1.4 manuel, 1.3 Multijet 95 manuel) ve 500 HB 1.3 Multijet 75 manuel Pop/Sport/Lounge. Dönem Türkiye fiyat listesi model yılı ve paketi; lansman haberleri ve teknik belgeler motor/vites bilgisini destekliyor. 500 HB benzinli diğer paketlerin 2011 şanzıman ilişkisi yeterince kesinleşmediği için bu partide eklenmedi. Mirafiori ve Regata eklenmedi.
- Renault parti 04: 2021/2022 Taliant; 2026 yeni Clio; 2025/2026 R5 E-Tech, Captur, Megane E-Tech, Austral ve Rafale; 2026 Duster, Boreal ve Scenic E-Tech. 2026 Duster ve Boreal motorlarında 4x4 hibrit, 1.8 full hibrit, 145 HP benzin ve mevcut donanım seçenekleri birbirinden ayrı kaydedildi. Teknik kaynaklar kayıtların bağlantılarında yer alır. Model yılları pazara özgü fiyat/duyuru belgeleriyle ilişkilendirildi; diğer yıllar otomatik çoğaltılmadı.

50 yeni kombinasyon (Fiat 11, Renault 39). Katalog 3.180 kombinasyon (3.002 kaynaklı, 178 eski pilot); 40 marka, 230 marka-model çifti. Fiat 44 model/1.370 kombinasyon, Renault 25 model/790 kombinasyon. 50 otomatik test başarılı, önceki 3.130 kayıt ve katalog veri bloğu dışındaki HTML birebir aynı. Kaynaklı kayıt sayısı katalogdaki teknik kaynak bağlantılarını ifade eder; bütün tarihsel Türkiye pazar kapsamının tamamlandığı anlamına gelmez. Fiat ve Renault kapsamı henüz tamamlandı olarak işaretlenmedi.


## 02.01.2027 — Fiat parti 15, OtoSOR ek kaynak denemesi

[OtoSOR araç satış formu](https://www.otosor.com.tr/aracimi-satmak-istiyorum) herkese açık araç bilgisi adımında 2010–2025 model yılı, marka, model, kasa, vites, yakıt ve seri alanlarını birbirine bağlar. [Üyelik sözleşmesi](https://www.otosor.com.tr/kvkk/uyelik-sozlesmesi) incelendi; veri tabanının ticari toplu yeniden kullanımına açık bir lisans saptanmadı. Form yalnızca önceki partideki belirli 2011 Fiat 500 hatchback otomatik benzinli varyantların münferit kontrolü için kullanıldı; herhangi bir başvuru gönderilmedi ve katalog topluca çıkarılmadı. Türkiye 2011 fiyat listesi ve dönem üretici teknik belgesiyle desteklenen, daha önce eksik olan beş seçeneği kendi mevcut normalleştirilmiş teknik şemamızda ekledik. Cult için dönem Türkiye fiyat listesinde destek yok; eklenmedi. Formda 2010 öncesi ve 2025 sonrası bulunmadığından tüm tarihsel kapsamı temsil etmez.

5 yeni kombinasyon: Fiat 44 model/1.375 kombinasyon, Renault değişmedi (25 model/790 kombinasyon). Toplam 3.185 (3.007 kaynaklı, 178 eski pilot); 51 test başarılı. Tasarım değişmedi.


## 02.01.2027 — Kullanıcının ekran kaydındaki kaynak listesi ve Renault parti 05

Kullanıcı tarafından paylaşılan 17 saniyelik ekran kaydından okunan 12 araştırma bağlantısı (reklam izleme parametreleri çıkarılmıştır):

| Platform | Bağlantı |
|---|---|
| Tanoto2 | https://www.tanoto2.com.tr/ |
| Otobid | https://www.otobid.com/ |
| Carvak | https://carvak.com/tr/arac-degerle/arabani-sat-yil |
| Otoplus | https://www.otoplus.com/ |
| Ego Cars | https://www.egocars.com.tr/ |
| Otokoç 2. El | https://www.otokocikinciel.com/aracimi-satmak-istiyorum |
| VavaCars | https://tr.vava.cars/ |
| Borusan Next | https://borusannext.com/teklif-al |
| Trinkoto | https://www.trinkoto.com/ |
| Autocom | https://autocom.com.tr/araciniza-fiyat-alin |
| 2plan Banko | https://2plan.com.tr/banko/arac-degerleme-araba-sat |
| Otofiyatla | https://www.otofiyatla.com/arac-degerle |

Bunlar araştırma adaylarıdır; tüm katalogları incelenmiş veya ticari yeniden kullanım izni alınmış anlamına gelmez. Carvak, Ego Cars, Autocom ve Trinkoto koşullarında içerik/katalog yeniden kullanımına yönelik kısıtlar tespit edildi. 2plan Banko formunun arayüzü 2006–2026 yıl seçeneklerini gösterdi; formda marka/model/kasa/vites/yakıt/versiyon/donanım bağlı seçim adımları var. Katalog toplu çıkarılmadı ve değerleme/başvuru gönderilmedi. 2010 Renault Symbol dizel için münferit kombinasyonlar 2010 tarihli Türkiye fiyat listesi ve OSD yıllığındaki Oyak Renault teknik bilgileriyle desteklendi; 65 HP Authentique, Expression ve Expression Plus; 85 HP Expression ve Expression Plus eklendi. 80 HP ile 85 HP ayrı ilan/model adları konusunda dönem belgeleri tutarsız olabildiğinden 80 HP ve diğer yeterince desteklenmemiş versiyonlar bu partide eklenmedi. Fiyat listesindeki güç pazarlama adıdır.

5 yeni kombinasyon. Renault 25 model/795 kombinasyon; Fiat değişmedi (44 model/1.375 kombinasyon). Toplam 3.190 kombinasyon (3.012 kaynaklı, 178 eski pilot). 52 otomatik test başarılı. Önceki kayıtlar ve veri bloğu dışındaki HTML aynı. Fiat/Renault tarihsel kapsamı hâlâ tamamlanmış kabul edilmedi.


## 02.01.2027 — Fiat parti 16 ve Renault parti 06

OtoSOR araç değerleme formunda 2011 Fiat 500 HB manuel benzin için münferit eksikler incelendi; form gönderilmedi. Dönem Türkiye fiyat listeleri ve teknik belgeleriyle birlikte 1.2 Pop/Sport, 1.4 Pop/Sport/Lounge ve 1.2 Gucci eklendi. 2009 Fiat 500 beş benzinli manuel versiyon, Panda Active 1.1, 2012 500C Gucci otomatik (arabam.com ilanı ve dönem tanıtımı) ile 13 yeni seçenek. Mirafiori ve Regata eklenmedi.

Renault: 2012 Clio IV (10, EDC 2013 öncesine taşınmadı), 2018 Clio Sport Tourer (6), 2024 Megane E-Tech (2), 2020–2022 Koleos (3), 2020 Kadjar (1), 2021 Talisman (1), 2020–2021 Zoe (2), 2009/2010 Symbol (13) ve 2010 Megane Hatchback (15). 53 yeni seçenek. Otoplus'taki münferit teknik kayıtlar, dönem fiyat listeleri, bayi PDF'leri ve üretici teknik belgeleri ile desteklendi; Egea SW 1.3 ve 500L Wagon'a ilişkin bazı Otoplus çekiş alanlarının tutarsızlığı nedeniyle bu adaylar eklenmedi. Fiat 600 Aralık 2026 fiyat listesi 2025 model yılı belirttiğinden 2026 model yılı varsayılmadı. Kataloglar toplu kopyalanmadı; kaynaklar her yeni seçenekte kayıtlıdır. Model yılının satış yılıyla aynı olması varsayılmadı.

Fiat 44 model / 1.388 kombinasyon; Renault 25 model / 848 kombinasyon. Toplam 3.256 kombinasyon (3.078 kaynaklı, 178 eski pilot), 40 marka / 230 model. 54 otomatik test başarılı. Mevcut kayıtlar ve katalog veri bloğu dışındaki HTML aynı. Bu parti tarihsel kapsamın tamamen tamamlandığı iddiası değildir; kalan eksikler, ithal özel seriler ve model yılı ilişkileri için çalışma sürmelidir.
